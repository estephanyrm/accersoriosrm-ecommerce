import { z } from 'zod';

export const FINISHES = ['DORADO', 'PLATEADO', 'ORO_ROSA', 'MIXTO'] as const;
export type Finish = (typeof FINISHES)[number];

export const FINISH_LABELS: Record<Finish, string> = {
  DORADO: 'Dorado',
  PLATEADO: 'Plateado',
  ORO_ROSA: 'Oro rosa',
  MIXTO: 'Mixto',
};

export const SORT_OPTIONS = {
  destacados: 'Destacados',
  novedades: 'Novedades',
  'precio-asc': 'Precio: menor a mayor',
  'precio-desc': 'Precio: mayor a menor',
} as const;
export type SortOption = keyof typeof SORT_OPTIONS;

const toArray = (v: unknown) => (v === undefined ? undefined : Array.isArray(v) ? v : String(v).split(','));

/** Filtros del catálogo leídos desde la URL (?acabado=DORADO,PLATEADO&min=20000&max=50000&stock=1&orden=precio-asc) */
export const catalogFiltersSchema = z.object({
  acabado: z.preprocess(toArray, z.array(z.enum(FINISHES)).optional()).catch(undefined),
  min: z.coerce.number().int().nonnegative().optional().catch(undefined),
  max: z.coerce.number().int().positive().optional().catch(undefined),
  stock: z
    .preprocess(v => v === '1' || v === 'true', z.boolean())
    .optional()
    .catch(undefined),
  orden: z.enum(Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]]).optional().catch(undefined),
});

export type CatalogFilters = z.infer<typeof catalogFiltersSchema>;

export const parseCatalogFilters = (params: Record<string, string | string[] | undefined>): CatalogFilters =>
  catalogFiltersSchema.parse(params);

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  hasPriceRange: boolean;
  images: { url: string; alt: string }[];
  categoryName: string;
  isNewArrival: boolean;
  isOnSale: boolean;
  inStock: boolean;
  /** Variante única: se puede agregar a la bolsa sin abrir la ficha */
  defaultVariantId: string | null;
  /** Unidades de esa variante única (0 si hay varias) */
  defaultVariantStock: number;
};
