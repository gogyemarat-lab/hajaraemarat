import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ADMIN_EMAIL, DEFAULT_CATEGORIES, INITIAL_ABAYAS } from '../data/catalog';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AbayaProduct,
  BagItem,
  CategoryItem,
  OrderLineItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ShippingInfo,
  StoreSettings,
} from '../types/store';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  watermarkEnabled: true,
  watermarkBrand: 'هاجَر للعباية الإماراتية',
  contactType: 'whatsapp',
  whatsappNumber: '01021838479',
  callNumber: '01021838479',
};

export const CATEGORY_LABELS_MAP: Record<AbayaProduct['category'], string> = {
  bisht: 'عبايات بشت',
  cloche: 'عبايات كلوش',
  kimono: 'عبايات كيمونو',
  summer: 'عبايات صيفية',
  evening: 'عبايات سهرات',
};

export function getFinalPriceAed(priceAed: number, discountPercent?: number): number {
  const pct = Math.min(90, Math.max(0, Number(discountPercent || 0)));
  if (pct <= 0) return Math.round(priceAed);
  return Math.max(1, Math.round(priceAed * (1 - pct / 100)));
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export function isStoreAdmin(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function makeBagItemId(
  productId: string,
  lengthInch: string,
  cutIndex: number,
  includeSheila: boolean
): string {
  const safeProduct = productId.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `${safeProduct}_L${lengthInch}_C${cutIndex}_S${includeSheila ? '1' : '0'}`.slice(0, 120);
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'storefront'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    const data = snap.data();
    return {
      watermarkEnabled: Boolean(data.watermarkEnabled),
      watermarkBrand: String(data.watermarkBrand || DEFAULT_STORE_SETTINGS.watermarkBrand),
      contactType: (data.contactType || 'whatsapp') as StoreSettings['contactType'],
      whatsappNumber: String(data.whatsappNumber || ''),
      callNumber: String(data.callNumber || ''),
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/storefront';
  try {
    await setDoc(doc(db, 'settings', 'storefront'), {
      watermarkEnabled: Boolean(settings.watermarkEnabled),
      watermarkBrand: settings.watermarkBrand.trim().slice(0, 80) || DEFAULT_STORE_SETTINGS.watermarkBrand,
      contactType: settings.contactType,
      whatsappNumber: settings.whatsappNumber.trim().slice(0, 32),
      callNumber: settings.callNumber.trim().slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), where('sortOrder', '>=', 0), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_CATEGORIES;
    }
    const items: CategoryItem[] = snap.docs
      .map((d) => ({
        id: String(d.data().id || d.id),
        labelAr: String(d.data().labelAr || ''),
        sortOrder: Number(d.data().sortOrder ?? 99),
      }))
      .filter((c) => c.labelAr.length >= 2)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return items.length > 0 ? items : DEFAULT_CATEGORIES;
  } catch (error) {
    console.warn('Category fetch fallback to defaults:', error);
    return DEFAULT_CATEGORIES;
  }
}

export async function saveCategoryAdmin(category: CategoryItem): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      labelAr: category.labelAr.trim().slice(0, 40),
      sortOrder: Math.min(1000, Math.max(0, Math.round(category.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCategoriesToFirestore(categories: CategoryItem[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isStoreAdmin(auth.currentUser?.email)) return;

  for (const cat of categories.slice(0, 30)) {
    await saveCategoryAdmin(cat);
  }
}

export async function fetchPublishedProducts(): Promise<AbayaProduct[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_ABAYAS;
    }
    const items: AbayaProduct[] = snap.docs.map((d) => mapProductDoc(d.id, d.data()));
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.warn('Catalog sync fallback to initial collection:', error);
    return INITIAL_ABAYAS;
  }
}

export async function fetchAllProductsAdmin(): Promise<AbayaProduct[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return INITIAL_ABAYAS;
    return snap.docs.map((d) => mapProductDoc(d.id, d.data())).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapProductDoc(docId: string, data: Record<string, unknown>): AbayaProduct {
  return {
    id: String(data.id || docId),
    titleAr: String(data.titleAr || ''),
    subtitleAr: String(data.subtitleAr || ''),
    category: (data.category || 'bisht') as AbayaProduct['category'],
    categoryLabelAr: String(data.categoryLabelAr || ''),
    fabricAr: String(data.fabricAr || ''),
    craftNoteAr: String(data.craftNoteAr || ''),
    priceAed: Number(data.priceAed || 0),
    discountPercent: Number(data.discountPercent || 0),
    imageUrl: String(data.imageUrl || ''),
    images: Array.isArray(data.images) ? data.images.map(String) : undefined,
    inStock: Boolean(data.inStock),
    isPublished: Boolean(data.isPublished),
    isFeatured: Boolean(data.isFeatured),
    sortOrder: Number(data.sortOrder || 99),
  };
}

export async function fetchProductGallery(productId: string): Promise<string[]> {
  const path = `products/${productId}/gallery`;
  try {
    const q = query(collection(db, path), limit(12));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        sortOrder: Number(d.data().sortOrder || 0),
        imageData: String(d.data().imageData || ''),
      }))
      .filter((item) => item.imageData.length > 0)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => item.imageData);
  } catch {
    return [];
  }
}

export async function saveProductAdmin(
  product: AbayaProduct,
  extraGalleryImages: string[]
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    // Keep URL-only images or compact first-cover in main doc; store uploaded/extra gallery in subcollection
    const cleanCover = product.imageUrl.slice(0, 240000);
    const shortUrlList = extraGalleryImages
      .filter((img) => !img.startsWith('data:') && img.length <= 350)
      .slice(0, 8);

    await setDoc(doc(db, 'products', product.id), {
      id: product.id,
      titleAr: product.titleAr.trim().slice(0, 120),
      subtitleAr: product.subtitleAr.trim().slice(0, 160),
      category: product.category,
      categoryLabelAr: (product.categoryLabelAr || CATEGORY_LABELS_MAP[product.category]).slice(0, 40),
      fabricAr: product.fabricAr.trim().slice(0, 100),
      craftNoteAr: product.craftNoteAr.trim().slice(0, 1500),
      priceAed: Number(product.priceAed),
      discountPercent: Math.min(90, Math.max(0, Number(product.discountPercent || 0))),
      imageUrl: cleanCover,
      images: shortUrlList,
      inStock: Boolean(product.inStock),
      isPublished: Boolean(product.isPublished),
      isFeatured: Boolean(product.isFeatured),
      sortOrder: Number(product.sortOrder || 10),
      updatedAt: serverTimestamp(),
    });

    // Sync subcollection gallery images cleanly
    const existingSnap = await getDocs(query(collection(db, `products/${product.id}/gallery`), limit(20)));
    for (const d of existingSnap.docs) {
      await deleteDoc(d.ref);
    }

    const boundedGallery = extraGalleryImages.slice(0, 8);
    for (let i = 0; i < boundedGallery.length; i++) {
      const imgId = `img_${i + 1}`;
      await setDoc(doc(db, `products/${product.id}/gallery`, imgId), {
        id: imgId,
        productId: product.id,
        imageData: boundedGallery[i].slice(0, 340000),
        sortOrder: i,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    const gallerySnap = await getDocs(query(collection(db, `products/${productId}/gallery`), limit(20)));
    for (const d of gallerySnap.docs) {
      await deleteDoc(d.ref);
    }
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCatalogToFirestore(products: AbayaProduct[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isStoreAdmin(auth.currentUser?.email)) return;

  for (const p of products.slice(0, 10)) {
    await saveProductAdmin(p, p.images || []);
  }
}

export async function toggleProductStockAdmin(product: AbayaProduct, nextInStock: boolean): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const ref = doc(db, 'products', product.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await saveProductAdmin({ ...product, inStock: nextInStock }, product.images || []);
    } else {
      await updateDoc(ref, {
        inStock: nextInStock,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserBag(uid: string): Promise<BagItem[]> {
  const path = `users/${uid}/bag`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId),
        titleAr: String(data.titleAr),
        priceAed: Number(data.priceAed),
        imageUrl: String(data.imageUrl),
        lengthInch: data.lengthInch,
        cutStyle: data.cutStyle,
        includeSheila: Boolean(data.includeSheila),
        quantity: Number(data.quantity || 1),
        notes: data.notes ? String(data.notes) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserBagItem(uid: string, item: BagItem): Promise<void> {
  const path = `users/${uid}/bag/${item.id}`;
  try {
    const payload: Record<string, unknown> = {
      userId: uid,
      productId: item.productId,
      titleAr: item.titleAr.slice(0, 120),
      priceAed: item.priceAed,
      imageUrl: item.imageUrl.slice(0, 240000),
      lengthInch: item.lengthInch,
      cutStyle: item.cutStyle,
      includeSheila: item.includeSheila,
      quantity: Math.min(20, Math.max(1, Math.round(item.quantity))),
      updatedAt: serverTimestamp(),
    };
    if (item.notes && item.notes.trim().length > 0) {
      payload.notes = item.notes.trim().slice(0, 200);
    }
    await setDoc(doc(db, `users/${uid}/bag`, item.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeUserBagItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/bag/${itemId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/bag`, itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  const path = `users/${uid}/wishlist`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().productId || d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserWishlist(
  uid: string,
  productId: string,
  shouldSave: boolean
): Promise<void> {
  const path = `users/${uid}/wishlist/${productId}`;
  try {
    const ref = doc(db, `users/${uid}/wishlist`, productId);
    if (shouldSave) {
      await setDoc(ref, {
        userId: uid,
        productId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserShippingInfo(uid: string): Promise<ShippingInfo | null> {
  const path = `users/${uid}/private/shipping`;
  try {
    const snap = await getDoc(doc(db, `users/${uid}/private`, 'shipping'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      fullName: String(data.fullName || ''),
      phone: String(data.phone || ''),
      emirate: String(data.emirate || 'القاهرة'),
      address: String(data.address || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserShippingInfo(uid: string, info: ShippingInfo): Promise<void> {
  const path = `users/${uid}/private/shipping`;
  try {
    await setDoc(doc(db, `users/${uid}/private`, 'shipping'), {
      userId: uid,
      fullName: info.fullName.trim().slice(0, 100),
      phone: info.phone.trim().slice(0, 24),
      emirate: info.emirate.trim().slice(0, 60),
      address: info.address.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCustomerOrder(params: {
  uid: string;
  shipping: ShippingInfo;
  paymentMethod: PaymentMethod;
  subtotalAed: number;
  shippingAed: number;
  totalAed: number;
  items: BagItem[];
}): Promise<OrderRecord> {
  const { uid, shipping, paymentMethod, subtotalAed, shippingAed, totalAed, items } = params;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const orderNumber = `HJR-${Date.now().toString().slice(-6)}-${suffix}`;
  const path = `orders/${orderNumber}`;

  const boundedItems: OrderLineItem[] = items.slice(0, 10).map((it) => ({
    productId: it.productId,
    titleAr: it.titleAr.slice(0, 120),
    priceAed: it.priceAed,
    quantity: Math.min(20, Math.max(1, Math.round(it.quantity))),
    lengthInch: it.lengthInch,
    cutStyle: it.cutStyle,
    includeSheila: it.includeSheila,
  }));

  try {
    await setDoc(doc(db, 'orders', orderNumber), {
      orderNumber,
      userId: uid,
      customerName: shipping.fullName.trim().slice(0, 100),
      customerPhone: shipping.phone.trim().slice(0, 24),
      emirate: shipping.emirate.trim().slice(0, 60),
      address: shipping.address.trim().slice(0, 240),
      paymentMethod,
      status: 'pending',
      subtotalAed,
      shippingAed,
      totalAed,
      items: boundedItems,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const item of items) {
      await deleteDoc(doc(db, `users/${uid}/bag`, item.id));
    }

    return {
      id: orderNumber,
      orderNumber,
      userId: uid,
      customerName: shipping.fullName.trim(),
      customerPhone: shipping.phone.trim(),
      emirate: shipping.emirate.trim(),
      address: shipping.address.trim(),
      paymentMethod,
      status: 'pending',
      subtotalAed,
      shippingAed,
      totalAed,
      items: boundedItems,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderNumber: String(data.orderNumber || d.id),
          userId: String(data.userId),
          customerName: String(data.customerName || ''),
          customerPhone: String(data.customerPhone || ''),
          emirate: String(data.emirate || ''),
          address: String(data.address || ''),
          paymentMethod: (data.paymentMethod || 'cod') as PaymentMethod,
          status: (data.status || 'pending') as OrderStatus,
          subtotalAed: Number(data.subtotalAed || 0),
          shippingAed: Number(data.shippingAed || 0),
          totalAed: Number(data.totalAed || 0),
          items: Array.isArray(data.items) ? (data.items as OrderLineItem[]) : [],
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderNumber: String(data.orderNumber || d.id),
          userId: String(data.userId),
          customerName: String(data.customerName || ''),
          customerPhone: String(data.customerPhone || ''),
          emirate: String(data.emirate || ''),
          address: String(data.address || ''),
          paymentMethod: (data.paymentMethod || 'cod') as PaymentMethod,
          status: (data.status || 'pending') as OrderStatus,
          subtotalAed: Number(data.subtotalAed || 0),
          shippingAed: Number(data.shippingAed || 0),
          totalAed: Number(data.totalAed || 0),
          items: Array.isArray(data.items) ? (data.items as OrderLineItem[]) : [],
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
