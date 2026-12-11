import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export const Logo = ({ className, inverted = false }: { className?: string; inverted?: boolean }) => {
  return (
    <Link
      href="/"
      aria-label="Accesorios RM, ir al inicio"
      className={cn('group flex items-center gap-3 transition-opacity hover:opacity-90', className)}
    >
      <Image
        src="/img/logo.png"
        alt=""
        width={64}
        height={64}
        priority
        className="size-12 object-contain transition-transform duration-500 ease-elegant group-hover:rotate-6 md:size-14"
      />
      <span className="hidden flex-col items-center leading-none sm:flex">
        <span className="font-swash text-3xl whitespace-nowrap xl:text-4xl">
          Accesorios <span className="text-rm-gold">RM</span>
        </span>
        <span
          className={cn('tagline mt-1 text-[0.55rem] whitespace-nowrap', inverted ? 'text-white/60' : 'text-muted-foreground')}
        >
          Hacemos parte de tu estilo
        </span>
      </span>
    </Link>
  );
};
