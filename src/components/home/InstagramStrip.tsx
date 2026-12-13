import { FaInstagram } from 'react-icons/fa6';
import { Reveal } from '@/components/motion/Reveal';
import { INSTAGRAM_URL } from '@/constants/links';
import { InstagramCarousel } from './InstagramCarousel';

const posts = [
  'unboxing-pulsera-caja',
  'pulsera-estrella-cristal',
  'post-collage-aretes',
  'pulsera-multicolor-medalla',
  'brazalete-dorado',
  'pulsera-negra-dije-dorado',
  'denarios-colores',
  'pulsera-morada',
  'pulsera-ojo-de-tigre',
  'pulsera-multicolor-dije',
];

export const InstagramStrip = () => (
  <section aria-labelledby="instagram" className="py-14 md:py-20">
    <Reveal className="container mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
      <div>
        <p className="text-[0.7rem] font-medium tracking-[0.36em] text-muted-foreground uppercase">Síguenos en Instagram</p>
        <h2 id="instagram" className="mt-2 text-3xl md:text-4xl">
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-rm-gold">
            @accesoriosrm24
          </a>
        </h2>
      </div>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
      >
        <FaInstagram className="size-4" /> Ver perfil
      </a>
    </Reveal>
    <InstagramCarousel posts={posts} href={INSTAGRAM_URL} />
  </section>
);
