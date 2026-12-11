import { Droplets, Gem, ShieldCheck, Sparkles } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';

const values = [
  {
    icon: ShieldCheck,
    title: 'Acero inoxidable',
    text: 'Piezas hipoalergénicas que no se oxidan ni manchan la piel.',
  },
  {
    icon: Sparkles,
    title: 'Recubrimiento en oro',
    text: 'Baños en oro de 18k y 24k para un brillo duradero.',
  },
  {
    icon: Droplets,
    title: 'Resistentes al agua',
    text: 'Úsalas a diario: en la ducha, el gimnasio o la playa.',
  },
  {
    icon: Gem,
    title: 'Hechas con detalle',
    text: 'Muchas de nuestras piezas son tejidas y ensambladas a mano en Pereira.',
  },
];

/** Propuesta de valor: autenticidad de los materiales (PRD §3.2) */
export const ValueProposition = () => (
  <section className="bg-rm-navy text-white" aria-labelledby="propuesta">
    <div className="container grid gap-12 py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
      <Reveal>
        <p className="tagline mb-3 text-xs text-rm-gold-light">Nuestra promesa</p>
        <h2 id="propuesta" className="text-3xl md:text-4xl">
          Joyas pensadas para acompañarte <span className="text-rm-gold-light italic">todos los días</span>
        </h2>
      </Reveal>
      <ul className="grid gap-8 sm:grid-cols-2">
        {values.map((v, i) => (
          <Reveal as="li" key={v.title} delay={i * 100} className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full border border-rm-gold-light/40 text-rm-gold-light">
              <v.icon className="size-5" strokeWidth={1.5} />
            </span>
            <div>
              <h3 className="font-heading text-lg">{v.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-white/70">{v.text}</p>
            </div>
          </Reveal>
        ))}
      </ul>
    </div>
  </section>
);
