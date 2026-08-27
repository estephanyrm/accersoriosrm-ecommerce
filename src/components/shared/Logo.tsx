import { Link } from 'react-router-dom'

export const Logo = () => {
  return (
    <Link
      to="/"
      className="flex items-center gap-3 transition-all hover:opacity-90"
    >
      {/* Logo de la moneda */}
      <img
        src="/img/logo.png"
        alt="Accesorios RM"
        className="h-20 w-20 object-contain"
      />

      {/* Nombre de la tienda */}
      <div className="hidden sm:block leading-none text-center">
        <p className="font-swash text-4xl font-bold tracking-normal">
            Accesorios{' '}
            <span className="text-rm-gold">RM</span>
        </p>

        <p className="mt-1 text-xs tracking-wide text-gray-500 hover:text-rm-gold transition-transform duration-300 hover:scale-110">
          HACEMOS PARTE DE TÚ ESTILO
        </p>
      </div>
    </Link>
  )
}