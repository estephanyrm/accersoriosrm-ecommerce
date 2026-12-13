import { RotateCcw, ShieldCheck, Smartphone, Truck } from 'lucide-react';
import Link from 'next/link';

const promises = [
  { icon: Truck, title: 'Envíos a toda Colombia', text: 'Domicilios en Pereira y envíos nacionales.' },
  { icon: ShieldCheck, title: 'Garantía', text: 'Por defectos de fabricación.' },
  { icon: RotateCcw, title: 'Retracto en 5 días', text: 'Hábiles, sin usar y con su empaque.' },
  { icon: Smartphone, title: 'Paga como prefieras', text: 'En línea, Nequi, Daviplata o transferencia.' },
];

/** Compromisos de la tienda debajo de la compra (envíos, garantía, retracto y medios de pago) */
export const ProductPromises = () => (
  <div className="border-t pt-6">
    <ul className="grid grid-cols-2 gap-x-4 gap-y-5">
      {promises.map(p => (
        <li key={p.title} className="flex gap-3">
          <p.icon className="mt-0.5 size-5 shrink-0 text-rm-gold" strokeWidth={1.5} aria-hidden />
          <div>
            <p className="text-sm font-medium">{p.title}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{p.text}</p>
          </div>
        </li>
      ))}
    </ul>
    <Link href="/legal/cambios-y-devoluciones" className="mt-5 inline-block text-xs underline underline-offset-4 hover:text-rm-gold">
      Ver cambios, garantías y retracto
    </Link>
  </div>
);
