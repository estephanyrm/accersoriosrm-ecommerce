import Image from 'next/image';
import Link from 'next/link';

export const Logo = () => {
  return (
    <Link href="/" className="flex items-center gap-3 transition-all hover:opacity-90">
      <Image
        src="/img/logo.png"
        alt="Accesorios RM"
        width={80}
        height={80}
        priority
        className="h-20 w-20 object-contain"
      />

      <div className="hidden text-center leading-none sm:block">
        <p className="font-swash text-4xl font-bold tracking-normal">
          Accesorios <span className="text-rm-gold">RM</span>
        </p>

        <p className="mt-1 text-xs tracking-wide text-gray-500 transition-transform duration-300 hover:scale-110 hover:text-rm-gold">
          HACEMOS PARTE DE TU ESTILO
        </p>
      </div>
    </Link>
  );
};
