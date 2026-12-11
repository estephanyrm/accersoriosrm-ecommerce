import Link from 'next/link';
import { FaBarsStaggered } from 'react-icons/fa6';
import { HiOutlineSearch, HiOutlineShoppingBag } from 'react-icons/hi';
import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

export const Navbar = () => {
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-rm-white px-5 py-4 text-black lg:px-12">
      <Logo />
      <NavLinks />
      <div className="flex items-center gap-5">
        <button type="button" aria-label="Buscar">
          <HiOutlineSearch size={25} />
        </button>

        <div className="relative">
          <Link
            href="/account"
            aria-label="Mi cuenta"
            className="grid h-9 w-9 place-items-center rounded-full border-2 border-slate-700 text-lg font-bold"
          >
            R
          </Link>
        </div>

        <button type="button" className="relative" aria-label="Carrito de compras">
          <span className="absolute -right-2 -bottom-2 grid h-5 w-5 place-items-center rounded-full bg-black text-xs text-white">
            0
          </span>
          <HiOutlineShoppingBag size={25} />
        </button>
      </div>

      <button type="button" className="md:hidden" aria-label="Abrir menú">
        <FaBarsStaggered size={25} />
      </button>
    </header>
  );
};
