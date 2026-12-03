export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface GarmentHotspot {
  id: string;
  xPercent: number;
  yPercent: number;
  title: string;
  detail: string;
}

export interface GarmentItem {
  id: string;
  indexLabel: string;
  name: string;
  colorName: string;
  colorSwatch: string;
  priceEur: number;
  hydrostaticRating: string;
  silhouette: string;
  membrane: string;
  pocketFeature: string;
  breathability: string;
  weightGrams: number;
  modelImage: string;
  packshotImage: string | null;
  packshotCropPosition?: string;
  hotspots: GarmentHotspot[];
}

export interface StudioAsset {
  id: string;
  garmentId: string;
  title: string;
  category: 'Editorial Look' | 'Packshot';
  aspectLabel: string;
  fileName: string;
  src: string;
  caption: string;
}

export const GARMENT_SIZES: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL'];

export const GARMENTS: GarmentItem[] = [
  {
    id: 'sky-rain-shell',
    indexLabel: '04 / 08',
    name: 'Sky Rain Shell',
    colorName: 'Sky',
    colorSwatch: '#1668B8',
    priceEur: 390,
    hydrostaticRating: '20 000 MM',
    silhouette: 'Storm Shell',
    membrane: '3L Ripstop Membrane',
    pocketFeature: 'Dual Chest AquaGuard',
    breathability: '18 000 G/M2',
    weightGrams: 410,
    modelImage: '/src/assets/images/sky_rain_shell_model_1796152971475.jpg',
    packshotImage: '/src/assets/images/sky_rain_shell_product_1796152970610.jpg',
    hotspots: [
      {
        id: 'sky-hood',
        xPercent: 49,
        yPercent: 18,
        title: '3-Point Storm Hood',
        detail: 'Laminated visor brim with micro-cord locks for high-wind lock.',
      },
      {
        id: 'sky-zip',
        xPercent: 54,
        yPercent: 42,
        title: 'YKK AquaGuard Chest',
        detail: 'Urethane-coated vertical chest pockets sealed against driving rain.',
      },
      {
        id: 'sky-cuff',
        xPercent: 21,
        yPercent: 86,
        title: 'Die-Cut Cuff Tabs',
        detail: 'Low-profile hook-and-loop tabs shed water without bulk.',
      },
    ],
  },
  {
    id: 'navy-insulated-shell',
    indexLabel: '06 / 08',
    name: 'Navy Insulated Shell',
    colorName: 'Navy',
    colorSwatch: '#1E2C47',
    priceEur: 450,
    hydrostaticRating: '15 000 MM',
    silhouette: 'Insulated Jacket',
    membrane: '2L Matte Nylon',
    pocketFeature: 'Thermal Baffle Core',
    breathability: '15 000 G/M2',
    weightGrams: 540,
    modelImage: '/src/assets/images/navy_shell_model_1796152970217.jpg',
    packshotImage: null,
    packshotCropPosition: '50% 24%',
    hotspots: [
      {
        id: 'navy-collar',
        xPercent: 50,
        yPercent: 20,
        title: 'High-Guard Collar',
        detail: 'Brushed tricot chin lining paired with structured storm baffle.',
      },
      {
        id: 'navy-fill',
        xPercent: 42,
        yPercent: 48,
        title: 'Recycled Thermal Fill',
        detail: '60g hydrophobic sheet insulation maintains loft in damp cold.',
      },
      {
        id: 'navy-hem',
        xPercent: 55,
        yPercent: 72,
        title: 'Welded Seam Tape',
        detail: '13mm ultrasonic internal seam tape across all exposed panels.',
      },
    ],
  },
  {
    id: 'stone-anorak',
    indexLabel: '07 / 08',
    name: 'Stone Anorak',
    colorName: 'Stone',
    colorSwatch: '#9E998E',
    priceEur: 320,
    hydrostaticRating: '10 000 MM',
    silhouette: 'Pullover',
    membrane: '2.5L Stonewash',
    pocketFeature: 'Kangaroo Pocket',
    breathability: '12 000 G/M2',
    weightGrams: 365,
    modelImage: '/src/assets/images/stone_anorak_model_1796152969672.jpg',
    packshotImage: '/src/assets/images/stone_anorak_product_1796152970011.jpg',
    hotspots: [
      {
        id: 'stone-halfzip',
        xPercent: 50,
        yPercent: 32,
        title: 'Half-Zip Storm Gusset',
        detail: 'Deep chest ventilation opening with internal wind flap.',
      },
      {
        id: 'stone-kangaroo',
        xPercent: 50,
        yPercent: 54,
        title: 'Snap Kangaroo Pocket',
        detail: 'Top-entry storm flap with dual side hand-warmer pass-through.',
      },
      {
        id: 'stone-cuff',
        xPercent: 79,
        yPercent: 85,
        title: 'Elasticated Storm Cuff',
        detail: 'Articulated elbow darts with snug wrist seal.',
      },
    ],
  },
  {
    id: 'graphite-rain-parka',
    indexLabel: '08 / 08',
    name: 'Graphite Rain Parka',
    colorName: 'Graphite',
    colorSwatch: '#2E3236',
    priceEur: 480,
    hydrostaticRating: '20 000 MM',
    silhouette: 'Long Mac Parka',
    membrane: '3L Matte Shell',
    pocketFeature: 'Magnetic Placket',
    breathability: '18 000 G/M2',
    weightGrams: 610,
    modelImage: '/src/assets/images/graphite_parka_model_1796152971487.jpg',
    packshotImage: null,
    packshotCropPosition: '50% 34%',
    hotspots: [
      {
        id: 'graphite-placket',
        xPercent: 51,
        yPercent: 38,
        title: 'Concealed Storm Placket',
        detail: 'Full-length two-way zipper shielded by magnetic closure flap.',
      },
      {
        id: 'graphite-hood',
        xPercent: 49,
        yPercent: 18,
        title: 'Architectural Hood',
        detail: 'Stand-up storm collar frames cleanly when worn unzipped.',
      },
      {
        id: 'graphite-length',
        xPercent: 46,
        yPercent: 68,
        title: 'Extended Rain Hem',
        detail: 'Mid-thigh drop cut with concealed rear movement vent.',
      },
    ],
  },
];

export const STUDIO_ASSETS: StudioAsset[] = [
  {
    id: 'asset-stone-model',
    garmentId: 'stone-anorak',
    title: 'Stone Anorak — Studio Portrait',
    category: 'Editorial Look',
    aspectLabel: '3:4 Lookbook',
    fileName: 'nimbus-07-stone-anorak-editorial.jpg',
    src: '/src/assets/images/stone_anorak_model_1796152969672.jpg',
    caption: 'Look 07 / 08 full-torso studio framing against seamless neutral cyclorama.',
  },
  {
    id: 'asset-stone-packshot',
    garmentId: 'stone-anorak',
    title: 'Stone Anorak — Ghost Packshot',
    category: 'Packshot',
    aspectLabel: '1:1 Studio',
    fileName: 'nimbus-07-stone-anorak-packshot.jpg',
    src: '/src/assets/images/stone_anorak_product_1796152970011.jpg',
    caption: 'Straight-on ghost-mannequin packshot isolating seam geometry and kangaroo flap.',
  },
  {
    id: 'asset-navy-model',
    garmentId: 'navy-insulated-shell',
    title: 'Navy Insulated Shell — Studio Portrait',
    category: 'Editorial Look',
    aspectLabel: '3:4 Lookbook',
    fileName: 'nimbus-06-navy-shell-editorial.jpg',
    src: '/src/assets/images/navy_shell_model_1796152970217.jpg',
    caption: 'Look 06 / 08 hood adjustment study in deep matte navy 2L nylon.',
  },
  {
    id: 'asset-sky-model',
    garmentId: 'sky-rain-shell',
    title: 'Sky Rain Shell — Studio Portrait',
    category: 'Editorial Look',
    aspectLabel: '3:4 Lookbook',
    fileName: 'nimbus-04-sky-shell-editorial.jpg',
    src: '/src/assets/images/sky_rain_shell_model_1796152971475.jpg',
    caption: 'Look 04 / 08 vibrant cobalt storm shell paired with charcoal technical trousers.',
  },
  {
    id: 'asset-sky-packshot',
    garmentId: 'sky-rain-shell',
    title: 'Sky Rain Shell — Ghost Packshot',
    category: 'Packshot',
    aspectLabel: '1:1 Studio',
    fileName: 'nimbus-04-sky-shell-packshot.jpg',
    src: '/src/assets/images/sky_rain_shell_product_1796152970610.jpg',
    caption: 'Isolated front packshot highlighting dual AquaGuard chest zips and storm brim.',
  },
  {
    id: 'asset-graphite-model',
    garmentId: 'graphite-rain-parka',
    title: 'Graphite Rain Parka — Studio Portrait',
    category: 'Editorial Look',
    aspectLabel: '3:4 Lookbook',
    fileName: 'nimbus-08-graphite-parka-editorial.jpg',
    src: '/src/assets/images/graphite_parka_model_1796152971487.jpg',
    caption: 'Look 08 / 08 extended mid-thigh charcoal silhouette with concealed placket.',
  },
];
