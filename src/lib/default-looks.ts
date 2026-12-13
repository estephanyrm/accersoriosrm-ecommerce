/**
 * "Compra el look" de fábrica: se usan mientras no se haya creado ningún look en el panel
 * (y sirven para cargar los primeros con prisma/looks.ts)
 */
export const DEFAULT_LOOKS: { image: string; alt: string; products: string[] }[] = [
  { image: '/img/looks/look-azul.webp', alt: 'Modelo con blusa azul, aretes de flor en mostacilla y pulsera dorada', products: ['aretes-gota-azul', 'aretes-estrella-mostacilla', 'pulsera-medalla-personalizada'] },
  { image: '/img/looks/look-aretes-collar.webp', alt: 'Modelo con blusa naranja, aretes de colores y collar dorado', products: ['aretes-estrella-mostacilla', 'collar-choker-mostacilla'] },
  { image: '/img/looks/look-perlas.webp', alt: 'Modelo de perfil con candongas doradas de perlas y pulsera de cuarzo con letras', products: ['pulsera-letras-personalizada', 'candongas-circonias-set', 'topos-huggie-circonias'] },
];
