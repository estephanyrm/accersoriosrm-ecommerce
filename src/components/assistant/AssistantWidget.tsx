'use client';

import { ArrowUp, MessageCircle, RotateCcw, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { WHATSAPP_URL } from '@/constants/links';
import {
  FALLBACK,
  GIFT_CHIPS,
  GREETING,
  MAIN_CHIPS,
  TOPICS,
  matchQuestion,
  type Chip,
  type Topic,
} from '@/lib/assistant-faq';
import { DEPARTMENTS, DEPARTMENT_NAMES } from '@/lib/colombia';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';

type Product = { slug: string; name: string; price: number; image: string | null; inStock: boolean };
type Message = {
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  chips?: Chip[];
  shippingForm?: boolean;
};
type ShippingQuote = { price: number; estimatedDays: string; freeFrom: number | null; isFree: boolean } | null;

const STORAGE_KEY = 'rm-ayuda';
const MAX_CHARS = 300;

const whatsappHref = (text = 'Hola, vengo del chat de la tienda en línea.') =>
  WHATSAPP_URL ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : '/legal/cambios-y-devoluciones';

async function ask<T>(params: Record<string, string | number | undefined>): Promise<T> {
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])),
  );
  const res = await fetch(`/api/asistente?${query}`);
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Texto con enlaces internos y de WhatsApp */
function RichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    parts.push(text.slice(last, match.index));
    parts.push(
      href === 'whatsapp' ? (
        <a key={match.index} href={whatsappHref()} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 underline underline-offset-2">
          {label}
        </a>
      ) : (
        <Link key={match.index} href={href} onClick={onNavigate} className="font-medium text-rm-ink underline decoration-rm-gold underline-offset-2">
          {label}
        </Link>
      ),
    );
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

const topicMessage = (topic: Topic): Message => ({
  role: 'assistant',
  content: topic.answer,
  chips: topic.chips,
  shippingForm: topic.shippingForm,
});

/** Asistente de la tienda sin IA: temas frecuentes, búsqueda de piezas, ideas para regalar y cotización de envío */
export const AssistantWidget = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const covering = useCoversPrimaryAction(triggerRef);

  // Conversación guardada solo durante la sesión del navegador
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage solo existe en el navegador
      if (saved) setMessages(JSON.parse(saved) as Message[]);
    } catch {}
  }, []);
  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  }, [messages]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, busy, open]);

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

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const add = (...items: Message[]) => setMessages(prev => [...prev, ...items]);

  /** Muestra el indicador de escritura mientras se consulta la tienda */
  async function withTyping(run: () => Promise<Message[]>) {
    setBusy(true);
    try {
      add(...(await run()));
    } catch {
      add({ role: 'assistant', content: 'No pude consultar la tienda en este momento. Intenta de nuevo o [escríbenos por WhatsApp](whatsapp).' });
    } finally {
      setBusy(false);
    }
  }

  async function sendText(raw: string) {
    const text = raw.trim().slice(0, MAX_CHARS);
    if (!text || busy) return;
    setInput('');
    add({ role: 'user', content: text });

    const reply = matchQuestion(text);
    if (reply.kind === 'greeting') return add({ role: 'assistant', content: GREETING, chips: MAIN_CHIPS });
    if (reply.kind === 'thanks') return add({ role: 'assistant', content: '¡Con gusto! Si necesitas algo más, aquí estoy.' });

    await withTyping(async () => {
      if (reply.kind === 'topic') return [topicMessage(reply.topic)];
      const { products } = await ask<{ products: Product[] }>({ accion: 'buscar', q: text });
      if (products.length)
        return [
          {
            role: 'assistant',
            content: `Encontré estas piezas que te pueden gustar. También puedes [ver todos los resultados](/buscar?q=${encodeURIComponent(text)}).`,
            products,
          },
        ];
      return [{ role: 'assistant', content: FALLBACK, chips: MAIN_CHIPS }];
    });
  }

  async function pickChip(chip: Chip) {
    if (busy) return;
    add({ role: 'user', content: chip.label });
    const { action } = chip;
    if (action.type === 'topic') return add(topicMessage(TOPICS.find(t => t.id === action.id)!));

    await withTyping(async () => {
      const { products } = await ask<{ products: Product[]; total: number }>({ accion: 'regalo', min: action.min, max: action.max });
      const shop = `/tienda?${new URLSearchParams(
        Object.entries({ min: action.min, max: action.max, stock: 1 }).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])),
      )}`;
      const others = GIFT_CHIPS.filter(c => c.label !== chip.label);
      return products.length
        ? [{ role: 'assistant', content: `Estas son algunas piezas ${action.label} que tenemos disponibles. [Ver todas](${shop}).`, products, chips: others }]
        : [{ role: 'assistant', content: `Ahora no tengo piezas disponibles ${action.label}. Prueba otro rango o mira [toda la tienda](/tienda).`, chips: others }];
    });
  }

  async function quote(department: string, city: string) {
    if (busy) return;
    add({ role: 'user', content: `Envío a ${city}, ${department}` });
    await withTyping(async () => {
      const { quote } = await ask<{ quote: ShippingQuote }>({ accion: 'envio', departamento: department, ciudad: city });
      if (!quote) return [{ role: 'assistant', content: 'No tengo una tarifa para ese destino. [Escríbenos por WhatsApp](whatsapp) y te cotizamos.' }];
      const free = quote.freeFrom != null ? ` Si tu compra es de ${formatCOP(quote.freeFrom)} o más, el envío es gratis.` : '';
      return [{ role: 'assistant', content: `El envío a ${city} cuesta ${formatCOP(quote.price)} y tarda ${quote.estimatedDays}.${free}` }];
    });
  }

  function reset() {
    setMessages([]);
    sessionStorage.removeItem(STORAGE_KEY);
    inputRef.current?.focus();
  }

  const lastIndex = messages.length - 1;
  const showStartChips = messages.length === 0;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="asistente-rm"
        aria-label={open ? 'Cerrar el chat' : 'Abrir el chat de ayuda'}
        className={cn(
          'fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 grid size-[52px] place-items-center rounded-full bg-rm-navy text-rm-cream shadow-[0_12px_32px_-8px_rgb(20_25_35/0.55)] ring-1 ring-rm-gold/40 transition-[transform,opacity] duration-300 ease-elegant hover:scale-105 active:scale-95 motion-reduce:transition-none sm:right-6 sm:bottom-6 sm:size-14',
          open && 'max-sm:hidden',
          covering && !open && 'pointer-events-none translate-y-3 opacity-0',
        )}
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" strokeWidth={1.6} />}
      </button>

      {open && (
        <section
          id="asistente-rm"
          role="dialog"
          aria-label="Chat de ayuda de Accesorios RM"
          className="fixed inset-0 z-40 flex origin-bottom-right animate-in flex-col overflow-hidden bg-rm-cream duration-300 ease-elegant fade-in zoom-in-95 slide-in-from-bottom-4 motion-reduce:animate-none sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(620px,calc(100dvh-8rem))] sm:w-[390px] sm:rounded-2xl sm:shadow-[0_24px_60px_-16px_rgb(20_25_35/0.45)] sm:ring-1 sm:ring-rm-ink/10"
        >
          <header className="flex items-center gap-3 bg-rm-navy px-4 py-3 text-rm-cream">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-rm-gold font-heading text-sm text-rm-ink">RM</div>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg leading-tight">Ayuda RM</p>
              <p className="truncate text-xs text-rm-cream/70">Respuestas al instante</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={reset} className="rounded-full p-2 text-rm-cream/80 hover:bg-white/10 hover:text-rm-cream" aria-label="Empezar de nuevo" title="Empezar de nuevo">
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
            {showStartChips && <Chips chips={MAIN_CHIPS} onPick={pickChip} disabled={busy} />}
            {messages.map((m, i) => (
              <div key={i} className="space-y-2">
                <Bubble role={m.role}>{m.role === 'assistant' ? <RichText text={m.content} onNavigate={() => setOpen(false)} /> : m.content}</Bubble>
                {m.products && <ProductStrip products={m.products} onNavigate={() => setOpen(false)} />}
                {i === lastIndex && m.shippingForm && <ShippingForm onSubmit={quote} disabled={busy} />}
                {i === lastIndex && m.chips && <Chips chips={m.chips} onPick={pickChip} disabled={busy} />}
              </div>
            ))}
            {busy && <Typing />}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              sendText(input);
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
                    sendText(input);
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

const Chips = ({ chips, onPick, disabled }: { chips: Chip[]; onPick: (chip: Chip) => void; disabled: boolean }) => (
  <div className="flex flex-wrap gap-2 pt-1">
    {chips.map(chip => (
      <button
        key={chip.label}
        type="button"
        disabled={disabled}
        onClick={() => onPick(chip)}
        className="rounded-full border border-rm-gold/50 bg-white/60 px-3 py-1.5 text-left text-sm text-rm-ink transition-colors hover:border-rm-gold hover:bg-white disabled:opacity-50"
      >
        {chip.label}
      </button>
    ))}
  </div>
);

const ShippingForm = ({ onSubmit, disabled }: { onSubmit: (department: string, city: string) => void; disabled: boolean }) => {
  const [department, setDepartment] = useState('Risaralda');
  const [city, setCity] = useState('');
  const cities = DEPARTMENTS[department] ?? [];
  const field = 'w-full rounded-lg border border-rm-ink/15 bg-white px-3 py-2 text-base outline-none focus:border-rm-gold sm:text-sm';

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (city.trim().length >= 2) onSubmit(department, city.trim());
      }}
      className="grid gap-2 rounded-xl bg-white/70 p-3 ring-1 ring-rm-ink/5"
    >
      <label className="grid gap-1 text-xs font-medium text-rm-ink/70">
        Departamento
        <select value={department} onChange={e => setDepartment(e.target.value)} className={field}>
          {DEPARTMENT_NAMES.map(d => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-medium text-rm-ink/70">
        Ciudad o municipio
        <input value={city} onChange={e => setCity(e.target.value)} list="asistente-ciudades" maxLength={60} placeholder={cities[0] ?? 'Tu ciudad'} className={field} />
        <datalist id="asistente-ciudades">
          {cities.map(c => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <button
        type="submit"
        disabled={disabled || city.trim().length < 2}
        className="rounded-full bg-rm-navy px-4 py-2 text-sm font-medium text-rm-cream transition-opacity disabled:opacity-40"
      >
        Calcular envío
      </button>
    </form>
  );
};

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
    <span className="sr-only">Buscando…</span>
    <span className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3.5 shadow-sm ring-1 ring-rm-ink/5" aria-hidden>
      {[0, 150, 300].map(d => (
        <span key={d} className="size-1.5 animate-bounce rounded-full bg-rm-gold motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  </div>
);

/**
 * En celular y tablet el botón del chat se aparta (se desvanece) mientras está encima de un botón
 * principal de la página ("Compra ahora", "Añadir a la bolsa", pagar…), marcado con data-primary-cta.
 * En escritorio no hace nada.
 */
function useCoversPrimaryAction(trigger: React.RefObject<HTMLElement | null>) {
  const [covering, setCovering] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = trigger.current;
      if (!el || !mq.matches) return setCovering(false);
      const t = el.getBoundingClientRect();
      const pad = 8;
      const hit = [...document.querySelectorAll<HTMLElement>('[data-primary-cta]')].some(cta => {
        const r = cta.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        return r.left < t.right + pad && r.right > t.left - pad && r.top < t.bottom + pad && r.bottom > t.top - pad;
      });
      setCovering(hit);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mq.addEventListener('change', schedule);
    // El contenido cambia al navegar entre páginas sin recargar
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mq.removeEventListener('change', schedule);
      mo.disconnect();
    };
  }, [trigger]);
  return covering;
}
