'use client';

import { ArrowUp, MessageCircle, RotateCcw, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { WHATSAPP_URL } from '@/constants/links';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AssistantEvent } from '@/server/assistant/protocol';

type Product = Extract<AssistantEvent, { type: 'products' }>['products'][number];
type Message = { role: 'user' | 'assistant'; content: string; products?: Product[]; failed?: boolean };

const STORAGE_KEY = 'rm-asistente';
const MAX_CHARS = 800;
const GREETING =
  'Hola, soy la asesora virtual de Accesorios RM. Te ayudo a elegir piezas, con tallas, cuidados, envíos y pagos. ¿Qué estás buscando?';
const SUGGESTIONS = ['Ideas para regalar', '¿Cuánto cuesta el envío a mi ciudad?', '¿Cómo cuido mis piezas?', '¿Qué medios de pago tienen?'];

const whatsappHref = (text = 'Hola, vengo del chat de la tienda en línea.') =>
  WHATSAPP_URL ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : '/legal/cambios-y-devoluciones';

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Texto del asistente con enlaces internos y de WhatsApp; cualquier otro enlace queda como texto */
function RichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    parts.push(text.slice(last, match.index));
    if (href === 'whatsapp') {
      parts.push(
        <a key={match.index} href={whatsappHref()} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2">
          {label}
        </a>,
      );
    } else if (href.startsWith('/') && !href.startsWith('//')) {
      parts.push(
        <Link key={match.index} href={href} onClick={onNavigate} className="font-medium text-rm-ink underline decoration-rm-gold underline-offset-2">
          {label}
        </Link>,
      );
    } else {
      parts.push(label);
    }
    last = match.index + whole.length;
  }
  parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </>
  );
}

/** Tarjetas solo de las piezas que el asistente enlazó en su respuesta */
const linkedProducts = (message: Message) => {
  if (!message.products?.length) return [];
  const slugs = [...message.content.matchAll(LINK)].map(m => m[2].replace(/^\/producto\//, ''));
  const unique = new Map(message.products.map(p => [p.slug, p]));
  return [...new Set(slugs)].flatMap(slug => unique.get(slug) ?? []).slice(0, 3);
};

export const AssistantWidget = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Conversación guardada solo durante la sesión del navegador
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage solo existe en el navegador
      if (saved) setMessages(JSON.parse(saved) as Message[]);
    } catch {}
  }, []);
  useEffect(() => {
    if (!busy) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
  }, [messages, busy]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    // En celular el chat ocupa toda la pantalla: la página de atrás no se desplaza
    const root = document.documentElement;
    const lock = window.matchMedia('(max-width: 639px)').matches;
    if (lock) root.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (lock) root.style.overflow = '';
    };
  }, [open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const patchLast = (fn: (m: Message) => Message) =>
    setMessages(prev => [...prev.slice(0, -1), fn(prev[prev.length - 1])]);

  async function send(text: string) {
    const content = text.trim().slice(0, MAX_CHARS);
    if (!content || busy) return;
    const history: Message[] = [...messages.filter(m => !m.failed), { role: 'user', content }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-20).map(({ role, content }) => ({ role, content })) }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? 'No pude responder.');
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as AssistantEvent;
          if (event.type === 'text') patchLast(m => ({ ...m, content: m.content + event.text }));
          else if (event.type === 'break') patchLast(m => (m.content && !m.content.endsWith('\n') ? { ...m, content: `${m.content}\n\n` } : m));
          else if (event.type === 'products') patchLast(m => ({ ...m, products: [...(m.products ?? []), ...event.products] }));
          else if (event.type === 'error')
            patchLast(m => ({ ...m, content: m.content ? `${m.content}\n\n${event.message}` : event.message, failed: !m.content }));
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error && error.message ? error.message : 'No pude responder.';
      patchLast(m => ({ ...m, content: `${message} Si quieres, [escríbenos por WhatsApp](whatsapp).`, failed: true }));
    } finally {
      patchLast(m => ({ ...m, content: m.content.trim() }));
      setBusy(false);
    }
  }

  function reset() {
    abortRef.current?.abort();
    setBusy(false);
    setMessages([]);
    sessionStorage.removeItem(STORAGE_KEY);
    inputRef.current?.focus();
  }

  const lastIsEmpty = busy && messages.at(-1)?.content === '';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="asistente-rm"
        aria-label={open ? 'Cerrar el chat' : 'Abrir el chat con la asesora'}
        className={cn(
          'fixed right-4 bottom-4 z-40 grid size-14 place-items-center rounded-full bg-rm-navy text-rm-cream shadow-[0_12px_32px_-8px_rgb(20_25_35/0.55)] ring-1 ring-rm-gold/40 transition-transform duration-300 ease-elegant hover:scale-105 active:scale-95 motion-reduce:transition-none sm:right-6 sm:bottom-6',
          open && 'max-sm:hidden',
        )}
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" strokeWidth={1.6} />}
        {!open && <span className="absolute top-0.5 right-0.5 size-3 rounded-full bg-rm-gold ring-2 ring-rm-navy" aria-hidden />}
      </button>

      {open && (
        <section
          id="asistente-rm"
          role="dialog"
          aria-label="Chat con la asesora de Accesorios RM"
          className="fixed inset-0 z-40 flex origin-bottom-right animate-in flex-col overflow-hidden bg-rm-cream duration-300 ease-elegant fade-in zoom-in-95 slide-in-from-bottom-4 motion-reduce:animate-none sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(620px,calc(100dvh-8rem))] sm:w-[390px] sm:rounded-2xl sm:shadow-[0_24px_60px_-16px_rgb(20_25_35/0.45)] sm:ring-1 sm:ring-rm-ink/10"
        >
          <header className="flex items-center gap-3 bg-rm-navy px-4 py-3 text-rm-cream">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-rm-gold font-heading text-sm text-rm-ink">RM</div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg leading-tight">Asesora RM</p>
              <p className="truncate text-xs text-rm-cream/70">Con IA · puede equivocarse</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={reset} className="rounded-full p-2 text-rm-cream/80 hover:bg-white/10 hover:text-rm-cream" aria-label="Empezar una conversación nueva" title="Conversación nueva">
                <RotateCcw className="size-4" />
              </button>
            )}
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noreferrer"
              className="rounded-full p-2 text-rm-cream/80 hover:bg-white/10 hover:text-rm-cream"
              aria-label="Hablar con una persona por WhatsApp"
              title="Hablar con una persona"
            >
              <FaWhatsapp className="size-4" />
            </a>
            <button type="button" onClick={close} className="rounded-full p-2 text-rm-cream/80 hover:bg-white/10 hover:text-rm-cream" aria-label="Cerrar el chat">
              <X className="size-5" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            <Bubble role="assistant">{GREETING}</Bubble>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-rm-gold/50 bg-white/60 px-3 py-1.5 text-left text-sm text-rm-ink transition-colors hover:border-rm-gold hover:bg-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <Bubble key={i} role="user">
                  {m.content}
                </Bubble>
              ) : m.content ? (
                <div key={i} className="space-y-2">
                  <Bubble role="assistant">
                    <RichText text={m.content} onNavigate={() => setOpen(false)} />
                  </Bubble>
                  {!busy || i < messages.length - 1 ? <ProductStrip products={linkedProducts(m)} onNavigate={() => setOpen(false)} /> : null}
                </div>
              ) : null,
            )}
            {lastIsEmpty && <Typing />}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-rm-ink/10 bg-white/70 p-3"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-rm-ink/15 bg-white px-3 py-2 focus-within:border-rm-gold">
              <label htmlFor="asistente-mensaje" className="sr-only">
                Escribe tu pregunta
              </label>
              <textarea
                id="asistente-mensaje"
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value.slice(0, MAX_CHARS))}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Escribe tu pregunta…"
                className="max-h-28 min-h-6 flex-1 resize-none bg-transparent text-base leading-6 outline-none [field-sizing:content] placeholder:text-rm-ink/45 sm:text-sm"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-rm-navy text-rm-cream transition-opacity disabled:opacity-35"
                aria-label="Enviar"
              >
                <ArrowUp className="size-4" />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
};

const Bubble = ({ role, children }: { role: Message['role']; children: ReactNode }) => (
  <div className={cn('flex', role === 'user' ? 'justify-end' : 'justify-start')}>
    <p
      className={cn(
        'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line',
        role === 'user' ? 'rounded-br-md bg-rm-navy text-rm-cream' : 'rounded-bl-md bg-white text-rm-ink shadow-sm ring-1 ring-rm-ink/5',
      )}
    >
      {children}
    </p>
  </div>
);

const ProductStrip = ({ products, onNavigate }: { products: Product[]; onNavigate: () => void }) =>
  products.length ? (
    <ul className="grid gap-2">
      {products.map(p => (
        <li key={p.slug}>
          <Link
            href={`/producto/${p.slug}`}
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-xl bg-white p-2 pr-3 ring-1 ring-rm-ink/5 transition-shadow hover:shadow-md"
          >
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-rm-sand">
              {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-rm-ink">{p.name}</p>
              <p className="text-sm text-rm-ink/70">{p.inStock ? formatCOP(p.price) : 'Agotado'}</p>
            </div>
            <span className="text-xs font-medium tracking-wide text-rm-gold uppercase">Ver</span>
          </Link>
        </li>
      ))}
    </ul>
  ) : null;

const Typing = () => (
  <div className="flex justify-start" role="status">
    <span className="sr-only">La asesora está escribiendo</span>
    <span className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3.5 shadow-sm ring-1 ring-rm-ink/5" aria-hidden>
      {[0, 150, 300].map(d => (
        <span key={d} className="size-1.5 animate-bounce rounded-full bg-rm-gold motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  </div>
);
