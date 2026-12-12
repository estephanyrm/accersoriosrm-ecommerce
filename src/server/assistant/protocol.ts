import { z } from 'zod';

/** Límites de la conversación que acepta el servidor */
export const ASSISTANT_LIMITS = { messages: 20, chars: 800 } as const;

export const assistantRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) }))
    .min(1)
    .max(ASSISTANT_LIMITS.messages),
});

export type AssistantChatMessage = z.infer<typeof assistantRequestSchema>['messages'][number];

/** Eventos que el servidor envía al chat, uno por línea (NDJSON) */
export type AssistantEvent =
  | { type: 'text'; text: string }
  | { type: 'break' }
  | { type: 'products'; products: { slug: string; name: string; price: number; image: string | null; inStock: boolean }[] }
  | { type: 'error'; message: string }
  | { type: 'done' };
