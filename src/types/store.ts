export type AbayaCategory = string;

export interface CategoryItem {
  id: string;
  labelAr: string;
  sortOrder: number;
}

export type LengthInch = '50' | '52' | '54' | '56' | '58' | '60';

export type CutStyle = 'مقفلة بطقطق' | 'مفتوحة بالكامل' | 'بشت واسعة';

export type OrderStatus = 'pending' | 'tailoring' | 'shipped' | 'delivered' | 'cancelled';

export type PaymentMethod = 'cod' | 'card';

export type WatermarkContactType = 'whatsapp' | 'call' | 'both';

export interface AbayaProduct {
  id: string;
  titleAr: string;
  subtitleAr: string;
  category: AbayaCategory;
  categoryLabelAr: string;
  fabricAr: string;
  craftNoteAr: string;
  priceAed: number;
  discountPercent?: number;
  imageUrl: string;
  images?: string[];
  inStock: boolean;
  isPublished: boolean;
  isFeatured?: boolean;
  sortOrder: number;
  statusTagAr?: string;
}

export interface StoreSettings {
  watermarkEnabled: boolean;
  watermarkBrand: string;
  contactType: WatermarkContactType;
  whatsappNumber: string;
  callNumber: string;
}

export interface BagItem {
  id: string;
  productId: string;
  titleAr: string;
  priceAed: number;
  imageUrl: string;
  lengthInch: LengthInch;
  cutStyle: CutStyle;
  includeSheila: boolean;
  quantity: number;
  notes?: string;
}

export interface ShippingInfo {
  fullName: string;
  phone: string;
  emirate: string;
  address: string;
}

export interface OrderLineItem {
  productId: string;
  titleAr: string;
  priceAed: number;
  quantity: number;
  lengthInch: LengthInch;
  cutStyle: CutStyle;
  includeSheila: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  emirate: string;
  address: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotalAed: number;
  shippingAed: number;
  totalAed: number;
  items: OrderLineItem[];
  createdAtMs: number;
}
