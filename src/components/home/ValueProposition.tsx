import { ArchVideo, RevealGroup } from './ValuePropositionClient';

const values = [
  { title: 'Hechas a mano', text: 'Muchas de nuestras piezas se tejen y se arman una a una en Pereira.' },
  { title: 'Baño de oro 18k y 24k', text: 'Un brillo cálido que dura mucho después de estrenarla.' },
  { title: 'Acero inoxidable', text: 'No se oxidan ni manchan la piel. Aptas para pieles sensibles.' },
  { title: 'Resistentes al agua', text: 'Úsalas en la ducha, el gimnasio o la playa sin quitártelas.' },
];

/** Grano fino sobre la franja: ruido SVG mezclado en overlay */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Elemento que aparece una vez al hacer scroll (lo activa RevealGroup) */
const reveal =
  'translate-y-[18px] opacity-0 transition-[opacity,transform] duration-900 ease-[cubic-bezier(.2,.8,.2,1)] data-shown:translate-y-0 data-shown:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none';

/**
 * Por qué RM: arco con video de las joyas en el día a día, título y cuatro puntos numerados.
 * El único movimiento continuo es el video; lo demás aparece una sola vez al hacer scroll.
 */
export const ValueProposition = () => (
  <section aria-labelledby="propuesta" className="bg-[#f3ebdf] pt-16 pb-[34px]">
    <div className="relative isolate bg-[#151a24] text-[#fbf5ea]">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(55%_120%_at_12%_50%,#1b2130_0%,rgba(27,33,48,0)_70%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 opacity-[0.14] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />

      <RevealGroup className="mx-auto grid max-w-[1200px] grid-cols-[190px_minmax(250px,0.85fr)_minmax(0,1.6fr)] items-center gap-11 px-[6vw] py-16 max-[980px]:grid-cols-[170px_1fr] max-[600px]:grid-cols-1 max-[600px]:gap-5 max-[600px]:px-5 max-[600px]:pb-12">
        {/* 1. Arco con video: arranca en el borde superior de la franja; el marco dorado asoma sobre la banda crema */}
        <div data-reveal className={`${reveal} relative -mt-[62px] h-[262px] w-[190px] self-start max-[980px]:h-[234px] max-[980px]:w-[170px] max-[600px]:-mt-14 max-[600px]:mb-4 max-[600px]:aspect-[190/262] max-[600px]:h-auto max-[600px]:w-[min(64vw,240px)] max-[600px]:justify-self-center`}>
          <span
            aria-hidden
            className="absolute inset-0 translate-x-[10px] -translate-y-[10px] max-[600px]:translate-x-2 max-[600px]:-translate-y-2 rounded-[999px_999px_4px_4px] border border-[#c8995c]/75"
          />
          <div className="relative h-full overflow-hidden rounded-[999px_999px_4px_4px] bg-[#1b2130] shadow-[0_24px_40px_-18px_rgba(0,0,0,0.65)]">
            <ArchVideo
              src="/video/dia-a-dia.mp4"
              poster="/video/dia-a-dia-poster.webp"
              label="Joyas de Accesorios RM usadas en el día a día"
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#151a24]/85 to-transparent" />
            <p className="absolute inset-x-0 bottom-4 text-center text-[10px] font-medium tracking-[0.24em] text-[#f3ebdf] uppercase">
              En el día a día
            </p>
          </div>
        </div>

        {/* 2. Título */}
        <div data-reveal className={reveal} style={{ transitionDelay: '90ms' }}>
          <p className="flex items-center gap-3 font-sans text-[11px] font-medium tracking-[0.3em] text-[#c8995c] uppercase">
            <span aria-hidden className="h-px w-[34px] bg-[#c8995c]" />
            Por qué RM
          </p>
          <h2 id="propuesta" className="mt-4 font-heading text-[clamp(32px,3.5vw,46px)] leading-[1.1] font-normal text-[#fbf5ea]">
            Piezas para usar <em className="text-[#c8995c]">todos los días</em>
          </h2>
        </div>

        {/* 3. Puntos numerados */}
        <ol className="grid grid-cols-2 gap-x-11 gap-y-[30px] max-[980px]:col-span-2 max-[600px]:col-span-1 max-[600px]:grid-cols-1 max-[600px]:gap-y-5">
          {values.map((v, i) => (
            <li
              key={v.title}
              data-reveal
              className={`${reveal} group relative pt-5`}
              style={{ transitionDelay: `${180 + i * 90}ms` }}
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-[rgba(239,230,214,0.16)]" />
              <span
                aria-hidden
                className="absolute top-0 left-0 h-px w-[38px] bg-[#c8995c] transition-[width] duration-800 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:w-full motion-reduce:transition-none [@media(hover:none)]:w-full"
              />
              <h3 className="flex items-baseline gap-3 font-heading text-[21px] leading-snug font-normal text-[#fbf5ea]">
                <span className="text-[18px] text-[#c8995c] italic">{String(i + 1).padStart(2, '0')}</span>
                {v.title}
              </h3>
              <p className="mt-2 font-sans text-[15px] leading-[1.6] text-[#aeb2bd]">{v.text}</p>
            </li>
          ))}
        </ol>
      </RevealGroup>
    </div>
  </section>
);
