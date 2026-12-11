import { BiChevronRight } from 'react-icons/bi';
import Link from 'next/link';
import { socialLinks } from '@/constants/links';

export const Footer = () => {
  return (
    <footer className='py-16 bg-gray-950 px-12 flex justify-between gap-10 text-slate-200 text-sm flex-wrap mt-10 md:flex-nowrap'>
        <Link
				href='/'
				className={`text-2xl font-bold tracking-tighter transition-all text-white flex-1`}
			>
                <div className="text-center hover:text-rm-gold transition-transform duration-300 hover:scale-110">
                    <p className="font-swash text-4xl font-bold tracking-normal">Accesorios RM</p>
                    <p className="mt-1 text-xs tracking-wide text-gray-500">
                        HACEMOS PARTE DE TU ESTILO
                    </p>
                </div>
			</Link>

			<div className='flex flex-col gap-4 flex-1'>
				<p className='font-semibold uppercase tracking-tighter'>
					Suscríbete
				</p>
				<p className='text-xs font-medium'>
					Recibe promociones exclusivas
				</p>

				<div className='border border-gray-800 flex items-center gap-2 px-3 py-2 rounded-full'>
					<input
						type='email'
						aria-label='Correo electrónico'
						placeholder='Correo Electrónico'
						className='pl-2 bg-gray-950 text-slate-200 w-full focus:outline-none'
					/>

					<button type='button' className='text-slate-200' aria-label='Suscribirme'>
						<BiChevronRight size={20} />
					</button>
				</div>
			</div>

			<div className='flex flex-col gap-4 flex-1'>
				<p className='font-semibold uppercase tracking-tighter'>
					Políticas
				</p>

				<nav className='flex flex-col gap-2 text-xs font-medium'>
					<Link href='/accesorios'>Productos</Link>
					<Link href='#' className='text-slate-300 hover:text-white'>
						Políticas de privacidad
					</Link>
					<Link href='#' className='text-slate-300 hover:text-white'>
						Términos de uso
					</Link>
				</nav>
			</div>

			<div className='flex flex-col gap-4 flex-1'>
				<p className='font-semibold uppercase tracking-tighter'>
					Síguenos
				</p>

				<p className='text-xs leading-6'>
					No te pierdas las novedades que Accesorios RM tiene para
					ti.
				</p>

				<div className='flex'>
					{socialLinks.map(link => (
						<a
							key={link.id}
							href={link.href}
							target='_blank'
							rel='noreferrer'
							aria-label={link.title}
							className='text-slate-300 border border-gray-800 w-full h-full py-3.5 flex items-center justify-center transition-all hover:bg-white hover:text-gray-950'
						>
							{link.icon}
						</a>
					))}
				</div>
			</div>
		</footer>
	);
};
