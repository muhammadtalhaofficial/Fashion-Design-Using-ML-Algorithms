// SELLA catalogue — a curated capsule.
// Real studio photography anchors the hero products; every product carries the
// structured attributes the ML layer consumes (size chart, colour family,
// category) so recommendations, fit and forecasting operate on real data.

import { getRawCustomProducts } from '../lib/customProducts';
import skyModel from '../assets/images/sky_rain_shell_model_1796152971475.jpg';
import skyProduct from '../assets/images/sky_rain_shell_product_1796152970610.jpg';
import navyModel from '../assets/images/navy_shell_model_1796152970217.jpg';
import stoneModel from '../assets/images/stone_anorak_model_1796152969672.jpg';
import stoneProduct from '../assets/images/stone_anorak_product_1796152970011.jpg';
import graphiteModel from '../assets/images/graphite_parka_model_1796152971487.jpg';

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export const SIZES: Size[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export type Category =
  | 'Outerwear'
  | 'Tailoring'
  | 'Knitwear'
  | 'Shirts'
  | 'Trousers'
  | 'Accessories'
  | 'Dresses'
  // Eastern / Pakistani desi wear
  | 'Kurta'
  | 'Shalwar Kameez'
  | 'Waistcoat'
  | 'Sherwani'
  | 'Lehenga'
  // Admin-introduced categories are free-text; the literals above just power autocomplete.
  | (string & {});

export const CATEGORIES: Category[] = [
  'Outerwear',
  'Tailoring',
  'Knitwear',
  'Shirts',
  'Trousers',
  'Dresses',
  'Accessories',
  'Kurta',
  'Shalwar Kameez',
  'Waistcoat',
  'Sherwani',
  'Lehenga',
];

export interface ColorOption {
  name: string;
  /** Hex swatch used across the UI and colour-matching engine. */
  swatch: string;
  /** Broad colour family used by the matching model. */
  family: 'neutral' | 'warm' | 'cool' | 'dark' | 'bright';
}

/** Body measurement range (cm) recommended for a given garment size. */
export interface SizeRange {
  size: Size;
  chest: [number, number];
  waist: [number, number];
  hips: [number, number];
  /** True if this size is currently in stock. */
  inStock: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  gender: 'Women' | 'Men' | 'Unisex';
  priceUsd: number;
  /** Original price when the item is on sale (shown struck-through); omit if not on sale. */
  compareAtPrice?: number;
  /** Short editorial subtitle. */
  tagline: string;
  description: string;
  rating: number;
  reviewCount: number;
  /** Real photography when available; null renders a styled studio tile. */
  images: string[];
  colors: ColorOption[];
  materials: string[];
  /** Per-size body chart powering the AI Size Advisor. */
  sizeChart: SizeRange[];
  /** Whether this product is shown in primary grids (real photography). */
  featured: boolean;
  isNew?: boolean;
  /** Units sold this season — feeds the demand dashboard. */
  unitsSold: number;
  /** On-hand inventory — feeds reorder / markdown alerts. */
  onHand: number;
}

/** Standard menswear-ish size chart (cm). Reused where a product shares a block. */
const STANDARD_CHART = (stock: Partial<Record<Size, boolean>> = {}): SizeRange[] => [
  { size: 'XS', chest: [86, 91], waist: [71, 76], hips: [88, 93], inStock: stock.XS ?? true },
  { size: 'S', chest: [91, 96], waist: [76, 81], hips: [93, 98], inStock: stock.S ?? true },
  { size: 'M', chest: [96, 101], waist: [81, 86], hips: [98, 102], inStock: stock.M ?? true },
  { size: 'L', chest: [101, 106], waist: [87, 92], hips: [102, 107], inStock: stock.L ?? true },
  { size: 'XL', chest: [106, 112], waist: [92, 98], hips: [107, 113], inStock: stock.XL ?? true },
  { size: 'XXL', chest: [112, 118], waist: [98, 104], hips: [113, 119], inStock: stock.XXL ?? false },
];

export const PRODUCTS: Product[] = [
  {
    id: 'sky-rain-shell',
    name: 'Sky Rain Shell',
    category: 'Outerwear',
    gender: 'Women',
    priceUsd: 420,
    tagline: 'Cobalt 3-layer storm shell',
    description:
      'A clean cobalt storm shell in a 3-layer ripstop membrane. Dual AquaGuard chest zips, a laminated storm brim and die-cut cuff tabs — engineered rain protection with an editorial silhouette.',
    rating: 4.6,
    reviewCount: 128,
    images: [skyModel, skyProduct],
    colors: [
      { name: 'Sky', swatch: '#1668b8', family: 'bright' },
      { name: 'Ink', swatch: '#1e2c47', family: 'dark' },
    ],
    materials: ['3L Ripstop membrane', '20 000mm hydrostatic', 'Recycled face fabric'],
    sizeChart: STANDARD_CHART({ XS: true, S: true, M: true, L: true, XL: true }),
    featured: true,
    isNew: true,
    unitsSold: 1840,
    onHand: 190,
  },
  {
    id: 'stone-anorak',
    name: 'Stone Anorak',
    category: 'Outerwear',
    gender: 'Unisex',
    priceUsd: 325,
    tagline: 'Half-zip stonewash pullover',
    description:
      'A relaxed half-zip anorak in a 2.5-layer stonewash finish. Deep chest storm gusset, snap kangaroo pocket and articulated storm cuffs. The quiet everyday layer of the collection.',
    rating: 4.8,
    reviewCount: 214,
    images: [stoneModel, stoneProduct],
    colors: [
      { name: 'Stone', swatch: '#9e998e', family: 'neutral' },
      { name: 'Sand', swatch: '#cfc4b0', family: 'warm' },
    ],
    materials: ['2.5L Stonewash shell', 'Kangaroo storm pocket', 'Recycled lining'],
    sizeChart: STANDARD_CHART({ XS: true, S: true, M: true, L: true, XL: true, XXL: true }),
    featured: true,
    isNew: true,
    unitsSold: 2570,
    onHand: 185,
  },
  {
    id: 'navy-insulated-shell',
    name: 'Navy Insulated Shell',
    category: 'Outerwear',
    gender: 'Men',
    priceUsd: 455,
    tagline: 'Recycled thermal insulation',
    description:
      'A matte 2-layer nylon shell with 60g hydrophobic sheet insulation. High-guard collar, welded seam tape and a thermal baffle core that holds loft in damp cold.',
    rating: 4.5,
    reviewCount: 96,
    images: [navyModel],
    colors: [
      { name: 'Navy', swatch: '#1e2c47', family: 'dark' },
      { name: 'Graphite', swatch: '#2e3236', family: 'dark' },
    ],
    materials: ['2L Matte nylon', '60g thermal fill', 'Welded seams'],
    sizeChart: STANDARD_CHART({ XS: false, S: true, M: true, L: true, XL: true }),
    featured: true,
    unitsSold: 1120,
    onHand: 1900,
  },
  {
    id: 'graphite-rain-parka',
    name: 'Graphite Rain Parka',
    category: 'Outerwear',
    gender: 'Unisex',
    priceUsd: 480,
    tagline: 'Extended mac silhouette',
    description:
      'A mid-thigh mac parka in a 3-layer matte shell with a concealed magnetic placket and architectural storm collar. The considered statement piece of the capsule.',
    rating: 4.7,
    reviewCount: 73,
    images: [graphiteModel],
    colors: [
      { name: 'Graphite', swatch: '#2e3236', family: 'dark' },
      { name: 'Stone', swatch: '#9e998e', family: 'neutral' },
    ],
    materials: ['3L Matte shell', 'Magnetic placket', 'Mid-thigh drop hem'],
    sizeChart: STANDARD_CHART({ S: true, M: true, L: true, XL: true }),
    featured: true,
    unitsSold: 640,
    onHand: 560,
  },
  // Companion pieces — styled studio tiles, used for outfit matching + dashboard.
  {
    id: 'camel-wool-coat',
    name: 'Oversized Wool Coat',
    category: 'Tailoring',
    gender: 'Women',
    priceUsd: 895,
    tagline: 'Double-faced camel wool',
    description:
      'A double-faced wool coat with a belted waist and tonal horn buttons. Softly structured through the shoulder with a clean, timeless drape.',
    rating: 4.9,
    reviewCount: 301,
    images: [],
    colors: [
      { name: 'Camel', swatch: '#c6a885', family: 'warm' },
      { name: 'Charcoal', swatch: '#3a3a3a', family: 'dark' },
    ],
    materials: ['Double-faced wool', 'Horn buttons', 'Belted waist'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    unitsSold: 980,
    onHand: 95,
  },
  {
    id: 'cable-turtleneck',
    name: 'Cable Turtleneck Knit',
    category: 'Knitwear',
    gender: 'Women',
    priceUsd: 295,
    tagline: 'Cream v-neck cricket knit',
    description:
      'A cream cable-knit cricket sweater with tipped navy trims. Soft lambswool blend with a relaxed roll neck — the warm heart of a tonal look.',
    rating: 4.7,
    reviewCount: 142,
    images: [],
    colors: [
      { name: 'Cream', swatch: '#efe7d6', family: 'warm' },
      { name: 'Navy', swatch: '#1e2c47', family: 'dark' },
    ],
    materials: ['Lambswool blend', 'Tipped trims', 'Cable knit'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    unitsSold: 420,
    onHand: 980,
  },
  {
    id: 'navy-tailored-trouser',
    name: 'Tailored Wool Trouser',
    category: 'Trousers',
    gender: 'Women',
    priceUsd: 265,
    tagline: 'Navy straight-leg trouser',
    description:
      'A straight-leg wool trouser with a pressed crease and clean waistband. Cut for an elongated line that anchors tailoring and knitwear alike.',
    rating: 4.6,
    reviewCount: 118,
    images: [],
    colors: [
      { name: 'Navy', swatch: '#20263c', family: 'dark' },
      { name: 'Stone', swatch: '#9e998e', family: 'neutral' },
    ],
    materials: ['Wool suiting', 'Pressed crease', 'Hook waistband'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    unitsSold: 1340,
    onHand: 980,
  },
  {
    id: 'quilted-day-bag',
    name: 'Quilted Day Bag',
    category: 'Accessories',
    gender: 'Women',
    priceUsd: 540,
    tagline: 'Navy quilted leather tote',
    description:
      'A structured quilted leather tote with gold hardware and a soft top handle. The finishing note that completes a tonal outfit.',
    rating: 4.8,
    reviewCount: 87,
    images: [],
    colors: [
      { name: 'Navy', swatch: '#20263c', family: 'dark' },
      { name: 'Blush', swatch: '#d8c4b4', family: 'warm' },
    ],
    materials: ['Quilted leather', 'Gold hardware', 'Lined interior'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    unitsSold: 220,
    onHand: 760,
  },

  /* ---------------- Western wear ---------------- */
  {
    id: 'oxford-cotton-shirt',
    name: 'Oxford Cotton Shirt',
    category: 'Shirts',
    gender: 'Unisex',
    priceUsd: 120,
    tagline: 'Crisp white button-down',
    description:
      'A crisp white Oxford-cloth button-down with a tailored body and mother-of-pearl buttons. The clean light layer that contrasts a dark trouser or jean.',
    rating: 4.7,
    reviewCount: 203,
    images: [],
    colors: [
      { name: 'White', swatch: '#f3f1ea', family: 'neutral' },
      { name: 'Sky', swatch: '#b9cbe0', family: 'cool' },
    ],
    materials: ['Oxford cotton', 'Mother-of-pearl buttons', 'Tailored body'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 610,
    onHand: 540,
  },
  {
    id: 'essential-fleece-hoodie',
    name: 'Essential Fleece Hoodie',
    category: 'Knitwear',
    gender: 'Unisex',
    priceUsd: 140,
    tagline: 'Heavyweight brushed-back hoodie',
    description:
      'A heavyweight loopback-fleece hoodie with a double-layer hood and ribbed cuffs. The everyday Western layer that sits over a tee and under a shell.',
    rating: 4.6,
    reviewCount: 318,
    images: [],
    colors: [
      { name: 'Charcoal', swatch: '#2c2a28', family: 'dark' },
      { name: 'Oatmeal', swatch: '#d9cfbd', family: 'neutral' },
    ],
    materials: ['Loopback cotton fleece', 'Double-layer hood', 'Ribbed trims'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 890,
    onHand: 720,
  },
  {
    id: 'straight-leg-jean',
    name: 'Straight-Leg Jean',
    category: 'Trousers',
    gender: 'Unisex',
    priceUsd: 160,
    tagline: 'Rigid indigo straight jean',
    description:
      'A rigid indigo denim cut straight through the leg with a mid rise. A dark Western bottom built to pair with a white shirt or light knit.',
    rating: 4.5,
    reviewCount: 266,
    images: [],
    colors: [
      { name: 'Indigo', swatch: '#263247', family: 'dark' },
      { name: 'Washed', swatch: '#8f9bad', family: 'cool' },
    ],
    materials: ['Rigid selvedge denim', 'Mid rise', 'Button fly'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 1020,
    onHand: 860,
  },

  /* ---------------- Pakistani / desi wear ---------------- */
  {
    id: 'cotton-kurta',
    name: 'Cotton Kurta',
    category: 'Kurta',
    gender: 'Men',
    priceUsd: 95,
    tagline: 'White cotton band-collar kurta',
    description:
      'A white handloom-cotton kurta with a band collar and side slits. A breathable desi top that layers under a waistcoat and pairs with a shalwar.',
    rating: 4.8,
    reviewCount: 174,
    images: [],
    colors: [
      { name: 'White', swatch: '#f4f1e8', family: 'neutral' },
      { name: 'Ink', swatch: '#20222a', family: 'dark' },
    ],
    materials: ['Handloom cotton', 'Band collar', 'Side slits'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 480,
    onHand: 610,
  },
  {
    id: 'embroidered-shalwar-kameez',
    name: 'Embroidered Shalwar Kameez',
    category: 'Shalwar Kameez',
    gender: 'Women',
    priceUsd: 210,
    tagline: 'Cream chikankari three-piece',
    description:
      'A cream lawn shalwar kameez with chikankari embroidery and a matching dupatta. An eastern three-piece finished by a waistcoat or juttis.',
    rating: 4.9,
    reviewCount: 231,
    images: [],
    colors: [
      { name: 'Cream', swatch: '#efe7d3', family: 'neutral' },
      { name: 'Emerald', swatch: '#1f4d3a', family: 'dark' },
    ],
    materials: ['Lawn cotton', 'Chikankari embroidery', 'Matching dupatta'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 540,
    onHand: 430,
  },
  {
    id: 'silk-waistcoat',
    name: 'Silk Waistcoat',
    category: 'Waistcoat',
    gender: 'Men',
    priceUsd: 150,
    tagline: 'Black raw-silk waistcoat',
    description:
      'A black raw-silk waistcoat with a shawl collar and welt pockets. The sharp desi layer that completes a kurta or shalwar kameez for occasion wear.',
    rating: 4.7,
    reviewCount: 96,
    images: [],
    colors: [
      { name: 'Black', swatch: '#1a1714', family: 'dark' },
      { name: 'Ivory', swatch: '#ece6d8', family: 'neutral' },
    ],
    materials: ['Raw silk', 'Shawl collar', 'Welt pockets'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 300,
    onHand: 380,
  },

  /* ---------------- Western wear (expanded) ---------------- */
  {
    id: 'classic-crew-tee',
    name: 'Classic Crew Tee',
    category: 'Knitwear',
    gender: 'Unisex',
    priceUsd: 45,
    tagline: 'Heavyweight cotton crew',
    description:
      'A heavyweight combed-cotton crew tee with a clean set-in collar. The everyday base layer under a shirt, hoodie or jacket.',
    rating: 4.6,
    reviewCount: 412,
    images: [],
    colors: [
      { name: 'White', swatch: '#f3f1ea', family: 'neutral' },
      { name: 'Black', swatch: '#1a1714', family: 'dark' },
    ],
    materials: ['Combed cotton', 'Set-in collar', 'Pre-shrunk'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 1480,
    onHand: 1200,
  },
  {
    id: 'pique-polo',
    name: 'Piqué Polo',
    category: 'Shirts',
    gender: 'Men',
    priceUsd: 85,
    tagline: 'Cotton-piqué three-button polo',
    description:
      'A classic cotton-piqué polo with a ribbed collar and three-button placket. Smart-casual between a tee and an Oxford shirt.',
    rating: 4.5,
    reviewCount: 221,
    images: [],
    colors: [
      { name: 'Navy', swatch: '#20263c', family: 'dark' },
      { name: 'White', swatch: '#f3f1ea', family: 'neutral' },
    ],
    materials: ['Cotton piqué', 'Ribbed collar', 'Three-button placket'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 560,
    onHand: 500,
  },
  {
    id: 'pleated-chino',
    name: 'Pleated Chino',
    category: 'Trousers',
    gender: 'Unisex',
    priceUsd: 130,
    tagline: 'Single-pleat cotton chino',
    description:
      'A single-pleat cotton-twill chino with a tapered leg and clean side pockets. A softer Western bottom that pairs with shirts and knits.',
    rating: 4.6,
    reviewCount: 188,
    images: [],
    colors: [
      { name: 'Khaki', swatch: '#b7a784', family: 'neutral' },
      { name: 'Olive', swatch: '#3f4433', family: 'dark' },
    ],
    materials: ['Cotton twill', 'Single pleat', 'Tapered leg'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 740,
    onHand: 650,
  },
  {
    id: 'denim-trucker-jacket',
    name: 'Denim Trucker Jacket',
    category: 'Outerwear',
    gender: 'Unisex',
    priceUsd: 190,
    tagline: 'Rigid indigo trucker',
    description:
      'A rigid indigo denim trucker with a pointed yoke and chest flap pockets. The classic Western layer over a tee or hoodie.',
    rating: 4.7,
    reviewCount: 304,
    images: [],
    colors: [
      { name: 'Indigo', swatch: '#263247', family: 'dark' },
      { name: 'Ecru', swatch: '#e7dcc6', family: 'neutral' },
    ],
    materials: ['Rigid denim', 'Pointed yoke', 'Chest flap pockets'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 620,
    onHand: 540,
  },
  {
    id: 'merino-crew-sweater',
    name: 'Merino Crew Sweater',
    category: 'Knitwear',
    gender: 'Unisex',
    priceUsd: 180,
    tagline: 'Fine-gauge merino crew',
    description:
      'A fine-gauge extra-fine merino crewneck with ribbed trims. A warm mid-layer that sits under a coat and over a shirt.',
    rating: 4.8,
    reviewCount: 176,
    images: [],
    colors: [
      { name: 'Heather Grey', swatch: '#9a968e', family: 'neutral' },
      { name: 'Burgundy', swatch: '#5a2230', family: 'warm' },
    ],
    materials: ['Extra-fine merino', 'Fully fashioned', 'Ribbed trims'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 410,
    onHand: 460,
  },
  {
    id: 'satin-slip-dress',
    name: 'Satin Slip Dress',
    category: 'Dresses',
    gender: 'Women',
    priceUsd: 220,
    tagline: 'Bias-cut satin midi',
    description:
      'A bias-cut satin slip dress with a cowl neck and adjustable straps. A fluid evening piece finished with a jacket or heels.',
    rating: 4.7,
    reviewCount: 142,
    images: [],
    colors: [
      { name: 'Black', swatch: '#1a1714', family: 'dark' },
      { name: 'Champagne', swatch: '#e4d4b8', family: 'warm' },
    ],
    materials: ['Satin-back crepe', 'Bias cut', 'Adjustable straps'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 330,
    onHand: 380,
  },

  /* ---------------- Pakistani / desi wear (expanded) ---------------- */
  {
    id: 'embroidered-sherwani',
    name: 'Embroidered Sherwani',
    category: 'Sherwani',
    gender: 'Men',
    priceUsd: 480,
    tagline: 'Ivory occasion sherwani',
    description:
      'An ivory raw-silk sherwani with tonal thread embroidery and a mandarin collar. The groom-wear centrepiece, worn over a kurta with a churidar.',
    rating: 4.9,
    reviewCount: 88,
    images: [],
    colors: [
      { name: 'Ivory', swatch: '#ece4d2', family: 'neutral' },
      { name: 'Maroon', swatch: '#4a1f28', family: 'warm' },
    ],
    materials: ['Raw silk', 'Thread embroidery', 'Mandarin collar'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 120,
    onHand: 160,
  },
  {
    id: 'bridal-lehenga-choli',
    name: 'Bridal Lehenga Choli',
    category: 'Lehenga',
    gender: 'Women',
    priceUsd: 650,
    tagline: 'Hand-embellished bridal set',
    description:
      'A hand-embellished lehenga with a matching choli and dupatta, worked in zardozi and sequins. The occasion statement, completed by juttis and jewellery.',
    rating: 4.9,
    reviewCount: 64,
    images: [],
    colors: [
      { name: 'Deep Red', swatch: '#7a1f2b', family: 'warm' },
      { name: 'Emerald', swatch: '#1f4d3a', family: 'dark' },
    ],
    materials: ['Raw silk', 'Zardozi work', 'Sequin embellishment'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 90,
    onHand: 120,
  },
  {
    id: 'anarkali-suit',
    name: 'Anarkali Suit',
    category: 'Shalwar Kameez',
    gender: 'Women',
    priceUsd: 240,
    tagline: 'Flared teal anarkali',
    description:
      'A floor-length flared anarkali in teal georgette with a fitted bodice and churidar. A graceful eastern three-piece for festive wear.',
    rating: 4.8,
    reviewCount: 131,
    images: [],
    colors: [
      { name: 'Teal', swatch: '#1f5a5c', family: 'cool' },
      { name: 'Blush', swatch: '#e2c4c1', family: 'warm' },
    ],
    materials: ['Georgette', 'Fitted bodice', 'Churidar'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 260,
    onHand: 300,
  },
  {
    id: 'nehru-jacket',
    name: 'Nehru Jacket',
    category: 'Waistcoat',
    gender: 'Men',
    priceUsd: 170,
    tagline: 'Mandarin-collar bandhgala',
    description:
      'A structured mandarin-collar Nehru jacket in midnight wool-blend. The sharp desi layer over a kurta for occasion or office.',
    rating: 4.7,
    reviewCount: 102,
    images: [],
    colors: [
      { name: 'Midnight', swatch: '#1b2230', family: 'dark' },
      { name: 'Sand', swatch: '#cbbda0', family: 'neutral' },
    ],
    materials: ['Wool blend', 'Mandarin collar', 'Welt pockets'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 210,
    onHand: 260,
  },
  {
    id: 'banarasi-dupatta',
    name: 'Banarasi Dupatta',
    category: 'Accessories',
    gender: 'Women',
    priceUsd: 90,
    tagline: 'Gold-zari silk dupatta',
    description:
      'A Banarasi silk dupatta with gold zari borders and a woven pallu. The finishing drape that completes a kurta, anarkali or lehenga.',
    rating: 4.8,
    reviewCount: 148,
    images: [],
    colors: [
      { name: 'Gold', swatch: '#b8912f', family: 'warm' },
      { name: 'Ruby', swatch: '#6e1f2b', family: 'warm' },
    ],
    materials: ['Banarasi silk', 'Gold zari', 'Woven pallu'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 380,
    onHand: 420,
  },
  {
    id: 'embroidered-khussa',
    name: 'Embroidered Khussa',
    category: 'Accessories',
    gender: 'Unisex',
    priceUsd: 70,
    tagline: 'Hand-stitched leather khussa',
    description:
      'Hand-stitched leather khussa with tonal thread embroidery and a flat sole. The traditional footwear that grounds a kurta or shalwar kameez.',
    rating: 4.6,
    reviewCount: 119,
    images: [],
    colors: [
      { name: 'Tan', swatch: '#b48a5c', family: 'neutral' },
      { name: 'Black', swatch: '#1a1714', family: 'dark' },
    ],
    materials: ['Full-grain leather', 'Thread embroidery', 'Flat sole'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 340,
    onHand: 380,
  },
];

// Free stock photos (Unsplash / Pexels, free to use) for pieces that have no
// studio photography yet, so the catalogue shows real images instead of tiles.
// Replace any of these with your own shots via Admin → Products.
const U = (id: string) => `https://images.unsplash.com/photo-${id}?w=640&h=800&fit=crop&q=80&auto=format`;
const PX = (id: string) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=640&h=800&fit=crop`;

const STOCK_PHOTOS: Record<string, string> = {
  'classic-crew-tee': U('1521572163474-6864f9cf17ab'),
  'oxford-cotton-shirt': U('1596755094514-f87e34085b2c'),
  'pique-polo': U('1602810318383-e386cc2a3ccf'),
  'straight-leg-jean': U('1542272604-787c3835535d'),
  'pleated-chino': U('1473966968600-fa801b869a1a'),
  'navy-tailored-trouser': U('1473966968600-fa801b869a1a'),
  'denim-trucker-jacket': U('1620799140408-edc6dcb6d633'),
  'essential-fleece-hoodie': U('1556821840-3a63f95609a7'),
  'merino-crew-sweater': PX('1040945'),
  'cable-turtleneck': U('1434389677669-e08b4cac3105'),
  'satin-slip-dress': U('1595777457583-95e059d581b8'),
  'embroidered-shalwar-kameez': U('1583391733956-3750e0ff4e8b'),
  'anarkali-suit': U('1610030469983-98e550d6193c'),
  'bridal-lehenga-choli': U('1610030469983-98e550d6193c'),
  'embroidered-sherwani': U('1617137968427-85924c800a22'),
  'nehru-jacket': U('1617137968427-85924c800a22'),
  'silk-waistcoat': U('1594938298603-c8148c4dae35'),
  'quilted-day-bag': U('1584917865442-de89df76afd3'),
  'cotton-kurta': U('1603252109303-2751441dd157'),
  'banarasi-dupatta': U('1583391733956-3750e0ff4e8b'),
  'embroidered-khussa': U('1543163521-1bf539c55dd2'),
  'camel-wool-coat': U('1539533018447-63fcce2678e3'),
};

// Apply stock photos only to pieces that don't already have real studio photography.
for (const p of PRODUCTS) {
  if (p.images.length === 0 && STOCK_PHOTOS[p.id]) {
    p.images = [STOCK_PHOTOS[p.id]];
  }
}

// On-sale items: original (compare-at) price shown struck-through + a Sale badge.
const SALE_PRICES: Record<string, number> = {
  'graphite-rain-parka': 560,
  'essential-fleece-hoodie': 175,
  'straight-leg-jean': 200,
  'pique-polo': 110,
  'satin-slip-dress': 280,
  'anarkali-suit': 300,
  'banarasi-dupatta': 120,
};
for (const p of PRODUCTS) {
  const was = SALE_PRICES[p.id];
  if (was && was > p.priceUsd) p.compareAtPrice = was;
}

/** Hydrate an admin-added raw record into a full catalogue Product. */
function hydrateCustom(r: import('../lib/customProducts').RawCustomProduct): Product {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    gender: r.gender,
    priceUsd: r.priceUsd,
    tagline: r.tagline,
    description: r.description || r.tagline,
    rating: 4.5,
    reviewCount: 0,
    images: (r.images && r.images.length ? r.images : r.image ? [r.image] : []).filter(Boolean),
    colors: [{ name: r.colorName, swatch: r.colorSwatch, family: r.colorFamily }],
    materials: ['Added via admin'],
    sizeChart: STANDARD_CHART(),
    featured: false,
    isNew: true,
    unitsSold: 0,
    onHand: 100,
  };
}

/** Admin-added products (client-side), hydrated into full Products. */
export function getCustomProducts(): Product[] {
  return getRawCustomProducts().map(hydrateCustom);
}

/** Static catalogue + any admin-added products. */
export function getAllProducts(): Product[] {
  return [...getCustomProducts(), ...PRODUCTS];
}

export function getProduct(id: string): Product | undefined {
  return getAllProducts().find((p) => p.id === id);
}

export function productsByCategory(category: Category | 'All'): Product[] {
  const all = getAllProducts();
  if (category === 'All') return all;
  return all.filter((p) => p.category === category);
}

export const FEATURED = PRODUCTS.filter((p) => p.featured);

/** All categories to show in filters: the built-in ones plus any the admin introduced. */
export function getAllCategories(): Category[] {
  const seen = new Set<string>(CATEGORIES);
  const extra: Category[] = [];
  for (const p of getCustomProducts()) {
    if (p.category && !seen.has(p.category)) {
      seen.add(p.category);
      extra.push(p.category);
    }
  }
  return [...CATEGORIES, ...extra];
}
