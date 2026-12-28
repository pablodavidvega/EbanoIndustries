// Datos de demostración para ver el diseño. Se eliminan en el paso 3,
// cuando los productos vengan de la API.

export type ProductSummary = {
  slug: string;
  name: string;
  category: string;
  price: number;
  offerPrice?: number;
  installation: boolean;
};

export const demoProducts: ProductSummary[] = [
  { slug: "sofa-milan-3-puestos", name: "Sofá Milán 3 puestos", category: "Salas", price: 3_490_000, offerPrice: 2_790_000, installation: false },
  { slug: "comedor-nogal-6-puestos", name: "Comedor Nogal 6 puestos", category: "Comedores", price: 4_250_000, installation: true },
  { slug: "cama-roble-queen", name: "Cama Roble Queen", category: "Alcobas", price: 2_180_000, offerPrice: 1_850_000, installation: true },
  { slug: "escritorio-ebano-pro", name: "Escritorio Ébano Pro", category: "Oficina", price: 1_390_000, installation: true },
];
