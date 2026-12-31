import type { ProductCategory } from '@my-water-rule/shared';

export interface ProductCategoryMeta {
  value: ProductCategory;
  label: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

export const PRODUCT_CATEGORY_LIST: readonly ProductCategoryMeta[] = [
  {
    value: 'pipes',
    label: 'Pipes',
    description: 'CPVC, UPVC, copper & pressure lines',
    imageUrl: '/images/categories/pipes.png',
    imageAlt: 'CPVC, UPVC, and copper plumbing pipes on a studio background',
  },
  {
    value: 'fittings',
    label: 'Fittings',
    description: 'Elbows, tees, couplers & adapters',
    imageUrl: '/images/categories/fittings.png',
    imageAlt: 'Brass elbows, tees, couplers, and CPVC pipe fittings',
  },
  {
    value: 'faucets',
    label: 'Faucets',
    description: 'Basin mixers, kitchen & wall taps',
    imageUrl: '/images/categories/faucets.png',
    imageAlt: 'Modern chrome basin mixer and matte-black kitchen faucet',
  },
  {
    value: 'valves',
    label: 'Valves',
    description: 'Ball, gate, check & angle valves',
    imageUrl: '/images/categories/valves.png',
    imageAlt: 'Solid brass ball, gate, angle, and check valves',
  },
  {
    value: 'waterHeaters',
    label: 'Water Heaters',
    description: 'Instant & storage geyser hardware',
    imageUrl: '/images/categories/water-heaters.png',
    imageAlt: 'Wall-mounted modern electric storage water heater',
  },
  {
    value: 'drainage',
    label: 'Drainage',
    description: 'Floor traps, channels & waste pipes',
    imageUrl: '/images/categories/drainage.png',
    imageAlt: 'Stainless steel floor drain grates and P-trap waste pipes',
  },
  {
    value: 'pumps',
    label: 'Pumps',
    description: 'Booster, pressure & submersible units',
    imageUrl: '/images/categories/pumps.png',
    imageAlt: 'Residential water pressure booster pump with brass ports',
  },
  {
    value: 'tools',
    label: 'Tools',
    description: 'Wrenches, cutters & sealing kits',
    imageUrl: '/images/categories/tools.png',
    imageAlt: 'Pipe wrench, rotary tube cutter, and thread seal tape',
  },
];

export function getCategoryLabel(category: ProductCategory | string): string {
  const match = PRODUCT_CATEGORY_LIST.find((item) => item.value === category);
  if (match) {
    return match.label;
  }
  return category.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
}
