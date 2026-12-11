import { FaInstagram } from 'react-icons/fa6';
import Image from 'next/image';
import { Reveal } from '@/components/motion/Reveal';
import { INSTAGRAM_URL } from '@/constants/links';

const posts = [
  'unboxing-pulsera-caja',
  'pulsera-estrella-cristal',
  'pulsera-multicolor-medalla',
  'brazalete-dorado',
  'denarios-colores',
  'pulsera-ojo-de-tigre',
];

export const InstagramStrip = () => (
  <section className="pb-4" aria-labelledby="instagram">
    <Reveal className="container mb-8 text-center">
      <p className="tagline mb-2 text-xs text-rm-gold">Síguenos</p>
      <h2 id="instagram" className="text-3xl md:text-4xl">
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="hover:text-rm-gold">
          @accesoriosrm24
        </a>
      </h2>
    </Reveal>
    <ul className="grid grid-cols-3 md:grid-cols-6">
      {posts.map(name => (
        <li key={name}>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Ver en Instagram"
            className="group relative block aspect-square overflow-hidden"
          >
            <Image
              src={`/img/instagram/${name}.jpg`}
              alt=""
              fill
              sizes="(min-width: 768px) 17vw, 33vw"
              className="object-cover transition-transform duration-700 ease-elegant group-hover:scale-105"
            />
            <span className="absolute inset-0 grid place-items-center bg-rm-ink/0 text-white opacity-0 transition-all duration-500 group-hover:bg-rm-ink/40 group-hover:opacity-100">
              <FaInstagram className="size-6" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  </section>
);
