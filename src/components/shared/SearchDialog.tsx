'use client';

import { Loader2, Search, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatCOP } from '@/lib/format';

type Result = { slug: string; name: string; price: number; hasPriceRange: boolean; category: string; image: string | null };

export const SearchDialog = ({ triggerClassName }: { triggerClassName?: string }) => {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const trimmed = query.trim();

  // Búsqueda en tiempo real con espera corta para no saturar el servidor
  useEffect(() => {
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (res.ok) {
          setResults(await res.json());
          setActive(-1);
        }
      } catch {
        /* búsqueda cancelada */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const visibleResults = trimmed.length < 2 ? [] : results;

  const close = () => {
    setOpen(false);
    setQuery('');
    setResults([]);
  };

  const submit = () => {
    if (active >= 0 && visibleResults[active]) {
      router.push(`/producto/${visibleResults[active].slug}`);
    } else if (trimmed) {
      router.push(`/buscar?q=${encodeURIComponent(trimmed)}`);
    }
    close();
  };

  return (
    <Dialog open={open} onOpenChange={o => (o ? setOpen(true) : close())}>
      <DialogTrigger className={triggerClassName} aria-label="Buscar">
        <Search className="size-5" />
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-4 translate-y-0 gap-0 overflow-hidden bg-rm-cream p-0 sm:top-20 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Buscar productos</DialogTitle>
        <form
          role="search"
          onSubmit={e => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-3 border-b px-4"
        >
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive(i => Math.min(i + 1, visibleResults.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive(i => Math.max(i - 1, -1));
              }
            }}
            placeholder="Busca anillos, pulseras, acero…"
            aria-label="Buscar productos"
            role="combobox"
            aria-expanded={visibleResults.length > 0}
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            autoComplete="off"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          <button type="button" onClick={close} aria-label="Cerrar búsqueda" className="rounded-full p-1 hover:bg-rm-sand">
            <X className="size-4" />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto">
          {visibleResults.length > 0 ? (
            <ul id={listId} role="listbox" className="p-2">
              {visibleResults.map((r, i) => (
                <li key={r.slug} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/producto/${r.slug}`}
                    onClick={close}
                    onMouseEnter={() => setActive(i)}
                    className={`flex items-center gap-4 rounded-md p-2 transition-colors ${i === active ? 'bg-rm-sand' : ''}`}
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                      {r.image && <Image src={r.image} alt="" fill sizes="56px" className="object-cover" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-heading">{r.name}</span>
                      <span className="text-xs text-muted-foreground">{r.category}</span>
                    </span>
                    <span className="text-sm font-semibold">
                      {r.hasPriceRange && <span className="font-normal text-muted-foreground">Desde </span>}
                      {formatCOP(r.price)}
                    </span>
                  </Link>
                </li>
              ))}
              <li className="border-t p-2 pt-3 text-center">
                <button type="button" onClick={submit} className="text-sm font-medium text-rm-gold hover:underline">
                  Ver todos los resultados de “{trimmed}”
                </button>
              </li>
            </ul>
          ) : (
            trimmed.length >= 2 &&
            !loading && <p className="p-8 text-center text-sm text-muted-foreground">No encontramos coincidencias.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
