import Anthropic from '@anthropic-ai/sdk';
import { env, integrations } from '@/server/env';
import { rateLimit } from '@/server/rate-limit';
import { buildSystemPrompt } from '@/server/assistant/prompt';
import { ASSISTANT_LIMITS, assistantRequestSchema, type AssistantEvent } from '@/server/assistant/protocol';
import { ASSISTANT_TOOLS, runAssistantTool } from '@/server/assistant/tools';

export const maxDuration = 60;

const MODEL = 'claude-opus-5-5';
/** Rondas de herramientas por respuesta, para acotar costo y tiempo */
const MAX_STEPS = 4;

const FALLBACK_TEXT =
  'En este momento no puedo ayudarte con eso por aquí. [Escríbenos por WhatsApp](whatsapp) y te atendemos con gusto.';

const json = (status: number, message: string) => Response.json({ error: message }, { status });

/** Chat del asistente: recibe la conversación y responde por streaming en NDJSON */
export async function POST(request: Request) {
  if (!integrations.assistant) return json(503, 'El asistente no está disponible.');

  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json(403, 'Origen no permitido.');

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!rateLimit(`assistant:${ip}`, 15, 10 * 60_000) || !rateLimit(`assistant-day:${ip}`, 80, 24 * 60 * 60_000))
    return json(429, 'Has enviado muchos mensajes seguidos. Espera unos minutos o escríbenos por WhatsApp.');

  const parsed = assistantRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(400, 'Mensaje inválido.');

  // La conversación empieza con la clienta; el saludo del chat no se envía
  const history = parsed.data.messages;
  const firstUser = history.findIndex(m => m.role === 'user');
  const last = history.at(-1);
  if (firstUser === -1 || last?.role !== 'user') return json(400, 'Mensaje inválido.');
  if (last.content.length > ASSISTANT_LIMITS.chars) return json(400, 'El mensaje es muy largo.');

  const messages: Anthropic.Beta.BetaMessageParam[] = history
    .slice(firstUser)
    .map(m => ({ role: m.role, content: m.content }));

  const system = await buildSystemPrompt();
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 45_000 });
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AssistantEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));

      try {
        let jsonRetries = 0;
        for (let step = 0; step < MAX_STEPS; step++) {
          if (step > 0) send({ type: 'break' });

          const stream = client.beta.messages.stream(
            {
              model: MODEL,
              max_tokens: 4096,
              betas: ['server-side-fallback-2026-07-01'],
              fallbacks: 'default',
              output_config: { effort: 'low' },
              cache_control: { type: 'ephemeral' },
              system,
              tools: ASSISTANT_TOOLS,
              messages,
            },
            { signal: request.signal },
          );
          stream.on('text', text => send({ type: 'text', text }));

          let message: Anthropic.Beta.BetaMessage;
          try {
            message = await stream.finalMessage();
          } catch (error) {
            // Entrada de herramienta con JSON incompleto: se repite la ronda una vez
            if (error instanceof Anthropic.APIError || jsonRetries >= 1) throw error;
            jsonRetries++;
            step--;
            continue;
          }

          if (message.stop_reason === 'refusal') {
            send({ type: 'text', text: FALLBACK_TEXT });
            break;
          }
          if (message.stop_reason !== 'tool_use') break;

          messages.push({ role: 'assistant', content: message.content });
          const calls = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use');
          const outputs = await Promise.all(calls.map(call => runAssistantTool(call.name, call.input)));

          const products = outputs.flatMap(o => o.products ?? []);
          if (products.length) send({ type: 'products', products });

          messages.push({
            role: 'user',
            content: calls.map((call, i) => ({
              type: 'tool_result' as const,
              tool_use_id: call.id,
              content: outputs[i].content,
              is_error: outputs[i].isError ?? false,
            })),
          });
        }
        send({ type: 'done' });
      } catch (error) {
        if (!(error instanceof Anthropic.APIUserAbortError)) {
          if (error instanceof Anthropic.RateLimitError) console.warn('Asistente: límite de la API de Claude');
          else if (error instanceof Anthropic.AuthenticationError) console.error('Asistente: ANTHROPIC_API_KEY inválida');
          else if (error instanceof Anthropic.APIError) console.error(`Asistente: error ${error.status}`, error.message);
          else console.error('Asistente:', error);
          send({ type: 'error', message: FALLBACK_TEXT });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
