import Image from 'next/image';
import { FaInstagram } from 'react-icons/fa6';

/**
 * Carrusel de publicaciones en movimiento continuo: las fotos se desplazan despacio de derecha a
 * izquierda sin fin (la lista va duplicada para que el ciclo no tenga cortes). Se detiene al pasar
 * el puntero o al enfocar una foto. Con movimiento reducido queda quieto y se desliza a mano.
 */
export const InstagramCarousel = ({ posts, href }: { posts: string[]; href: string }) => (
  <div className="group/marquee overflow-hidden motion-reduce:overflow-x-auto motion-reduce:[scrollbar-width:none]">
    <ul
      aria-label="Publicaciones de Instagram"
      className="flex w-max animate-marquee gap-2 group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused] motion-reduce:animate-none"
    >
      {[...posts, ...posts].map((name, i) => {
        const copy = i >= posts.length;
        return (
          <li key={`${name}-${i}`} aria-hidden={copy || undefined} className="w-[62vw] shrink-0 sm:w-[38vw] md:w-[26vw] lg:w-[20vw] xl:w-[17vw]">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              tabIndex={copy ? -1 : undefined}
              aria-label="Ver en Instagram"
              className="group relative block aspect-[4/5] overflow-hidden bg-rm-sand"
            >
              <Image
                src={`/img/instagram/${name}.jpg`}
                alt=""
                fill
                sizes="(min-width: 1280px) 17vw, (min-width: 1024px) 20vw, (min-width: 768px) 26vw, 62vw"
                className="object-cover transition-transform duration-700 ease-elegant group-hover:scale-105"
              />
              <span className="absolute inset-0 grid place-items-center bg-rm-ink/0 text-white opacity-0 transition-all duration-500 group-hover:bg-rm-ink/35 group-hover:opacity-100">
                <FaInstagram className="size-7" />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  </div>
);
