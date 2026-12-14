export type ProductCategory =
  | "Camera"
  | "Camera Kit"
  | "Lens"
  | "Viewfinder & Metering"
  | "Flash & Lighting"
  | "Accessory & Bag"
  | "Tripod"
  | "Parts & Bulk"
  | "Documents & Manuals";

export interface Product {
  id: string;
  order: number;
  sheetIndex: number;
  sheet: string;
  rowNumber: number;
  positionNr: string;
  title: string;
  originalName: string;
  manufacturer: string;
  category: ProductCategory;
  quantity: number | null;
  containerNote: string | null;
  hasOvp: boolean;
  conditionNote: string;
  priceMinEur: number | null;
  priceMaxEur: number | null;
  priceMidEur: number | null;
  priceDisplay: string;
  priceNote: string;
  googleSearchQuery: string;
  googleSearchUrl: string;
  googleImagesUrl: string;
  imagePath: string;
  imageTitle: string;
  imageSource: string;
}

export type SortOption =
  | "order-asc"
  | "price-desc"
  | "price-asc"
  | "manufacturer-asc"
  | "title-asc"
  | "qty-desc";

export interface FilterState {
  search: string;
  categories: ProductCategory[];
  manufacturers: string[];
  sheets: string[];
  ovpOnly: boolean;
  hideDocsAndParts: boolean;
  minPrice: string;
  maxPrice: string;
  sort: SortOption;
}
