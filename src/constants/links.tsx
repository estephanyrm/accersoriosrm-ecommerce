import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa6';
import { SOCIAL_PROFILES, STORE } from '@/config/store';

export const navbarLinks = [
  { id: 1, title: 'Inicio', href: '/' },
  { id: 2, title: 'Anillos', href: '/anillos' },
  { id: 3, title: 'Aretes', href: '/aretes' },
  { id: 4, title: 'Collares', href: '/collares' },
  { id: 5, title: 'Earcuffs', href: '/earcuffs' },
  { id: 6, title: 'Pulseras', href: '/pulseras' },
  { id: 7, title: 'Sobre nosotros', href: '/nosotros' },
] as const;

export const INSTAGRAM_URL = SOCIAL_PROFILES.instagram;

/** WhatsApp solo se muestra cuando el número real está configurado */
export const WHATSAPP_URL = /^57\d{10}$/.test(STORE.whatsapp) && !/^570+$/.test(STORE.whatsapp) ? `https://wa.me/${STORE.whatsapp}` : '';

/** Solo las redes con un perfil real configurado */
export const socialLinks = [
  { id: 1, title: 'Facebook', href: SOCIAL_PROFILES.facebook, icon: <FaFacebookF /> },
  { id: 2, title: 'WhatsApp', href: WHATSAPP_URL, icon: <FaWhatsapp /> },
  { id: 3, title: 'Instagram', href: INSTAGRAM_URL, icon: <FaInstagram /> },
  { id: 4, title: 'TikTok', href: SOCIAL_PROFILES.tiktok, icon: <FaTiktok /> },
].filter(link => link.href);

export const legalLinks = [
  { title: 'Política de tratamiento de datos', href: '/legal/privacidad' },
  { title: 'Términos y condiciones', href: '/legal/terminos' },
  { title: 'Cambios, garantías y retracto', href: '/legal/cambios-y-devoluciones' },
];
