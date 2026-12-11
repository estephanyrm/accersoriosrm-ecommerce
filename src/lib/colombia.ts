/** Departamentos de Colombia con sus ciudades principales (sugerencias; la ciudad se puede escribir libremente). */
export const DEPARTMENTS: Record<string, string[]> = {
  Amazonas: ['Leticia'],
  Antioquia: ['Medellín', 'Bello', 'Itagüí', 'Envigado', 'Rionegro', 'Sabaneta', 'Apartadó'],
  Arauca: ['Arauca'],
  Atlántico: ['Barranquilla', 'Soledad', 'Malambo', 'Puerto Colombia'],
  'Bogotá D.C.': ['Bogotá'],
  Bolívar: ['Cartagena', 'Magangué', 'Turbaco'],
  Boyacá: ['Tunja', 'Duitama', 'Sogamoso', 'Chiquinquirá'],
  Caldas: ['Manizales', 'Chinchiná', 'La Dorada', 'Villamaría', 'Riosucio', 'Anserma'],
  Caquetá: ['Florencia'],
  Casanare: ['Yopal'],
  Cauca: ['Popayán', 'Santander de Quilichao'],
  Cesar: ['Valledupar', 'Aguachica'],
  Chocó: ['Quibdó'],
  Córdoba: ['Montería', 'Cereté', 'Lorica'],
  Cundinamarca: ['Soacha', 'Chía', 'Zipaquirá', 'Facatativá', 'Fusagasugá', 'Girardot', 'Mosquera', 'Madrid', 'Cajicá'],
  Guainía: ['Inírida'],
  Guaviare: ['San José del Guaviare'],
  Huila: ['Neiva', 'Pitalito', 'Garzón'],
  'La Guajira': ['Riohacha', 'Maicao'],
  Magdalena: ['Santa Marta', 'Ciénaga'],
  Meta: ['Villavicencio', 'Acacías', 'Granada'],
  Nariño: ['Pasto', 'Ipiales', 'Tumaco'],
  'Norte de Santander': ['Cúcuta', 'Ocaña', 'Pamplona', 'Villa del Rosario'],
  Putumayo: ['Mocoa'],
  Quindío: ['Armenia', 'Calarcá', 'Montenegro', 'La Tebaida', 'Quimbaya', 'Circasia'],
  Risaralda: ['Pereira', 'Dosquebradas', 'Santa Rosa de Cabal', 'La Virginia', 'Belén de Umbría', 'Marsella'],
  'San Andrés y Providencia': ['San Andrés'],
  Santander: ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta', 'Barrancabermeja', 'San Gil'],
  Sucre: ['Sincelejo', 'Corozal'],
  Tolima: ['Ibagué', 'Espinal', 'Melgar', 'Honda'],
  'Valle del Cauca': ['Cali', 'Palmira', 'Buenaventura', 'Tuluá', 'Cartago', 'Buga', 'Jamundí', 'Yumbo'],
  Vaupés: ['Mitú'],
  Vichada: ['Puerto Carreño'],
};

export const DEPARTMENT_NAMES = Object.keys(DEPARTMENTS);

/** Normaliza para comparar nombres: minúsculas y sin tildes */
export const normalizePlace = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
