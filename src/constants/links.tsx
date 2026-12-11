import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa6';

export const navbarLinks = [
  { id: 1, title: 'Inicio', href: '/' },
  { id: 2, title: 'Anillos', href: '/anillos' },
  { id: 3, title: 'Aretes', href: '/aretes' },
  { id: 4, title: 'Collares', href: '/collares' },
  { id: 5, title: 'Earcuffs', href: '/earcuffs' },
  { id: 6, title: 'Pulseras', href: '/pulseras' },
  { id: 7, title: 'Sobre nosotros', href: '/nosotros' },
] as const;

export const INSTAGRAM_URL = 'https://www.instagram.com/accesoriosrm24/';

export const socialLinks = [
  { id: 1, title: 'Facebook', href: 'https://www.facebook.com', icon: <FaFacebookF /> },
  { id: 2, title: 'WhatsApp', href: 'https://www.whatsapp.com', icon: <FaWhatsapp /> },
  { id: 3, title: 'Instagram', href: INSTAGRAM_URL, icon: <FaInstagram /> },
  { id: 4, title: 'TikTok', href: 'https://www.tiktok.com', icon: <FaTiktok /> },
];

export const legalLinks = [
  { title: 'Política de tratamiento de datos', href: '/legal/privacidad' },
  { title: 'Términos y condiciones', href: '/legal/terminos' },
  { title: 'Cambios, garantías y retracto', href: '/legal/cambios-y-devoluciones' },
];
