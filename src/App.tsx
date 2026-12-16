import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Heart,
  Lock,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AbayaDetailPage } from './components/AbayaDetailPage';
import { AccountOrdersDrawer } from './components/AccountOrdersDrawer';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { BagDrawer } from './components/BagDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProductCard } from './components/ProductCard';
import { WatermarkOverlay } from './components/WatermarkOverlay';
import {
  DEFAULT_CATEGORIES,
  DEVELOPER_WHATSAPP,
  FREE_SHIPPING_THRESHOLD_EGP,
  HERO_CAMPAIGN_IMAGE,
  INITIAL_ABAYAS,
  STANDARD_SHIPPING_EGP,
  toWhatsAppHref,
} from './data/catalog';
import { auth, googleProvider } from './lib/firebase';
import {
  createCustomerOrder,
  DEFAULT_STORE_SETTINGS,
  deleteCategoryAdmin,
  deleteProductAdmin,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  fetchCategories,
  fetchCustomerOrders,
  fetchPublishedProducts,
  fetchStoreSettings,
  fetchUserBag,
  fetchUserShippingInfo,
  fetchUserWishlist,
  getFinalPriceAed,
  isStoreAdmin,
  makeBagItemId,
  removeUserBagItem,
  saveCategoryAdmin,
  saveProductAdmin,
  saveStoreSettings,
  saveUserBagItem,
  saveUserShippingInfo,
  seedCatalogToFirestore,
  seedCategoriesToFirestore,
  toggleProductStockAdmin,
  toggleUserWishlist,
  updateOrderStatus,
} from './services/storeService';
import {
  AbayaCategory,
  AbayaProduct,
  BagItem,
  CategoryItem,
  CutStyle,
  LengthInch,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ShippingInfo,
  StoreSettings,
} from './types/store';
import { syncStorefrontSeo } from './utils/seo';

const LOCAL_BAG_KEY = 'hajar_abaya_bag_v1';
const LOCAL_WISHLIST_KEY = 'hajar_abaya_wishlist_v1';

const LENGTH_GUIDE_ROWS = [
  { inch: '50', cmRange: '150 - 154 سم', fitNote: 'مناسبة للقامة القصيرة' },
  { inch: '52', cmRange: '155 - 159 سم', fitNote: 'طول كلاسيكي مريح' },
  { inch: '54', cmRange: '160 - 164 سم', fitNote: 'المقاس الأكثر شيوعاً' },
  { inch: '56', cmRange: '165 - 169 سم', fitNote: 'مناسبة مع الكعب المنخفض' },
  { inch: '58', cmRange: '170 - 174 سم', fitNote: 'تغطية كاملة للقامة الطويلة' },
  { inch: '60', cmRange: '175 - 180 سم', fitNote: 'طول ملكي مع الكعب العالي' },
];

function loadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getAbayaIdFromLocation(): string | null {
  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('abaya');
  if (queryId && queryId.trim().length > 0) {
    return queryId.trim();
  }
  const hash = window.location.hash;
  if (hash.startsWith('#/abaya/')) {
    return decodeURIComponent(hash.replace('#/abaya/', '').trim()) || null;
  }
  return null;
}

function getInitialSearchQuery(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('q')?.trim() || '';
}

function Storefront() {
  const [products, setProducts] = useState<AbayaProduct[]>(INITIAL_ABAYAS);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [activeAbayaId, setActiveAbayaId] = useState<string | null>(() => getAbayaIdFromLocation());

  const [selectedCategory, setSelectedCategory] = useState<'all' | AbayaCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>(() => getInitialSearchQuery());
  const [wishlistOnly, setWishlistOnly] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [bagItems, setBagItems] = useState<BagItem[]>(() =>
    loadLocalJson<BagItem[]>(LOCAL_BAG_KEY, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadLocalJson<string[]>(LOCAL_WISHLIST_KEY, [])
  );
  const [savedShipping, setSavedShipping] = useState<ShippingInfo | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [bagOpen, setBagOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const adminMode = isStoreAdmin(user?.email);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Listen to browser navigation (query params & hash) for dedicated Abaya pages
  useEffect(() => {
    const handleRouteChange = () => {
      setActiveAbayaId(getAbayaIdFromLocation());
    };
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  const navigateToAbaya = useCallback((product: AbayaProduct) => {
    const nextUrl = `${window.location.pathname}?abaya=${encodeURIComponent(product.id)}`;
    window.history.pushState({}, '', nextUrl);
    setActiveAbayaId(product.id);
  }, []);

  const navigateHome = useCallback((sectionId?: string) => {
    setActiveAbayaId(null);
    if (sectionId) {
      window.history.pushState({}, '', `${window.location.pathname}#${sectionId}`);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.history.pushState({}, '', window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Load published catalog, categories, and watermark settings once on mount
  useEffect(() => {
    void fetchPublishedProducts().then((list) => {
      if (list.length > 0) setProducts(list);
    });
    void fetchCategories().then((cats) => {
      if (cats.length > 0) setCategories(cats);
    });
    void fetchStoreSettings().then((settings) => {
      setStoreSettings(settings);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Sync user cloud state when authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setOrders([]);
      setAdminOrders([]);
      setSavedShipping(null);
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    const loadUserData = async () => {
      setLoadingOrders(true);
      try {
        const [cloudBag, cloudWish, shipping, userOrders] = await Promise.all([
          fetchUserBag(uid),
          fetchUserWishlist(uid),
          fetchUserShippingInfo(uid),
          fetchCustomerOrders(uid),
        ]);
        if (cancelled) return;

        const localBag = loadLocalJson<BagItem[]>(LOCAL_BAG_KEY, []);
        if (localBag.length > 0 && cloudBag.length === 0) {
          for (const item of localBag) {
            await saveUserBagItem(uid, item);
          }
          if (!cancelled) setBagItems(localBag);
        } else {
          setBagItems(cloudBag);
          localStorage.setItem(LOCAL_BAG_KEY, JSON.stringify(cloudBag));
        }

        const localWish = loadLocalJson<string[]>(LOCAL_WISHLIST_KEY, []);
        const mergedWish = Array.from(new Set([...cloudWish, ...localWish]));
        if (localWish.length > 0) {
          for (const pid of localWish) {
            if (!cloudWish.includes(pid)) {
              await toggleUserWishlist(uid, pid, true);
            }
          }
        }
        if (!cancelled) {
          setWishlistIds(mergedWish);
          localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(mergedWish));
          setSavedShipping(shipping);
          setOrders(userOrders);
        }

        if (isStoreAdmin(user.email)) {
          const [allOrders, adminProducts] = await Promise.all([
            fetchAllOrdersAdmin(),
            fetchAllProductsAdmin(),
          ]);
          if (!cancelled) {
            setAdminOrders(allOrders);
            if (adminProducts.length > 0) setProducts(adminProducts);
          }
        }
      } catch (err) {
        console.error('Failed syncing user storefront state:', err);
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    };

    void loadUserData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    localStorage.setItem(LOCAL_BAG_KEY, JSON.stringify(bagItems));
  }, [bagItems]);

  useEffect(() => {
    localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('تم تسجيل الدخول بنجاح');
    } catch (err) {
      console.error('Sign-in failed:', err);
      showToast('تعذر إتمام تسجيل الدخول حالياً');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('تم تسجيل الخروج');
  };

  const handleToggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    const next = exists
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId];
    setWishlistIds(next);
    showToast(exists ? 'تمت الإزالة من المفضلة' : 'تمت الإضافة إلى المفضلة');

    if (user) {
      await toggleUserWishlist(user.uid, productId, !exists);
    }
  };

  const handleAddToBag = async (params: {
    product: AbayaProduct;
    lengthInch: LengthInch;
    cutStyle: CutStyle;
    includeSheila: boolean;
    notes: string;
  }) => {
    const cutIdx =
      params.cutStyle === 'مقفلة بطقطق' ? 0 : params.cutStyle === 'مفتوحة بالكامل' ? 1 : 2;
    const itemId = makeBagItemId(
      params.product.id,
      params.lengthInch,
      cutIdx,
      params.includeSheila
    );

    const effectivePrice = getFinalPriceAed(
      params.product.priceAed,
      params.product.discountPercent
    );

    const existing = bagItems.find((b) => b.id === itemId);
    const nextItem: BagItem = existing
      ? {
          ...existing,
          priceAed: effectivePrice,
          quantity: Math.min(20, existing.quantity + 1),
          notes: params.notes.trim() || existing.notes,
        }
      : {
          id: itemId,
          productId: params.product.id,
          titleAr: params.product.titleAr,
          priceAed: effectivePrice,
          imageUrl: params.product.imageUrl,
          lengthInch: params.lengthInch,
          cutStyle: params.cutStyle,
          includeSheila: params.includeSheila,
          quantity: 1,
          notes: params.notes.trim() || undefined,
        };

    const nextBag = existing
      ? bagItems.map((b) => (b.id === itemId ? nextItem : b))
      : [...bagItems, nextItem];

    setBagItems(nextBag);
    setBagOpen(true);
    showToast(`أُضيفت ${params.product.titleAr} إلى الحقيبة`);

    if (user) {
      await saveUserBagItem(user.uid, nextItem);
    }
  };

  const handleUpdateQuantity = async (itemId: string, delta: number) => {
    const target = bagItems.find((b) => b.id === itemId);
    if (!target) return;
    const nextQty = target.quantity + delta;

    if (nextQty <= 0) {
      await handleRemoveItem(itemId);
      return;
    }

    const updated = { ...target, quantity: Math.min(20, nextQty) };
    setBagItems((prev) => prev.map((b) => (b.id === itemId ? updated : b)));

    if (user) {
      await saveUserBagItem(user.uid, updated);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setBagItems((prev) => prev.filter((b) => b.id !== itemId));
    if (user) {
      await removeUserBagItem(user.uid, itemId);
    }
  };

  const handleSubmitOrder = async (params: {
    shipping: ShippingInfo;
    paymentMethod: PaymentMethod;
  }): Promise<OrderRecord> => {
    if (!user) {
      throw new Error('Authentication required');
    }
    const subtotalAed = bagItems.reduce((sum, item) => sum + item.priceAed * item.quantity, 0);
    const shippingAed =
      subtotalAed >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : STANDARD_SHIPPING_EGP;
    const totalAed = subtotalAed + shippingAed;

    await saveUserShippingInfo(user.uid, params.shipping);
    setSavedShipping(params.shipping);

    const created = await createCustomerOrder({
      uid: user.uid,
      shipping: params.shipping,
      paymentMethod: params.paymentMethod,
      subtotalAed,
      shippingAed,
      totalAed,
      items: bagItems,
    });

    setBagItems([]);
    localStorage.setItem(LOCAL_BAG_KEY, JSON.stringify([]));
    setOrders((prev) => [created, ...prev]);
    if (adminMode) {
      setAdminOrders((prev) => [created, ...prev]);
    }
    return created;
  };

  const handleCancelOrder = async (orderId: string) => {
    await updateOrderStatus(orderId, 'cancelled');
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
    );
    setAdminOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
    );
    showToast('تم إلغاء الطلب');
  };

  const handleAdminUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatus(orderId, status);
    setAdminOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    showToast('تم تحديث حالة الطلب');
  };

  const handleAdminSeedCatalog = async () => {
    await seedCatalogToFirestore(products);
    const refreshed = await fetchAllProductsAdmin();
    if (refreshed.length > 0) setProducts(refreshed);
  };

  const handleAdminToggleStock = async (product: AbayaProduct, nextInStock: boolean) => {
    await toggleProductStockAdmin(product, nextInStock);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, inStock: nextInStock } : p))
    );
    showToast(nextInStock ? 'تم تفعيل توفر القطعة' : 'تم تحديث الحالة إلى غير متوفرة');
  };

  const handleAdminSaveProduct = async (product: AbayaProduct, extraGalleryImages: string[]) => {
    await saveProductAdmin(product, extraGalleryImages);
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
    showToast('تم حفظ العباية في المتجر');
  };

  const handleAdminDeleteProduct = async (productId: string) => {
    await deleteProductAdmin(productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (activeAbayaId === productId) {
      navigateHome();
    }
    showToast('تم حذف العباية');
  };

  const handleAdminSaveSettings = async (nextSettings: StoreSettings) => {
    await saveStoreSettings(nextSettings);
    setStoreSettings(nextSettings);
    showToast('تم تحديث إعدادات العلامة المائية');
  };

  const handleAdminSaveCategory = async (categoryItem: CategoryItem) => {
    // Ensure current categories are persisted in Firestore before adding/updating one
    await seedCategoriesToFirestore(categories);
    await saveCategoryAdmin(categoryItem);
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === categoryItem.id);
      if (exists) {
        return prev.map((c) => (c.id === categoryItem.id ? categoryItem : c));
      }
      return [...prev, categoryItem].sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setProducts((prev) =>
      prev.map((p) =>
        p.category === categoryItem.id ? { ...p, categoryLabelAr: categoryItem.labelAr } : p
      )
    );
    showToast('تم حفظ التصنيف بنجاح');
  };

  const handleAdminDeleteCategory = async (categoryId: string) => {
    await seedCategoriesToFirestore(categories.filter((c) => c.id !== categoryId));
    await deleteCategoryAdmin(categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    if (selectedCategory === categoryId) {
      setSelectedCategory('all');
    }
    showToast('تم حذف التصنيف');
  };

  const handleAdminRestoreDefaultCategories = async () => {
    await seedCategoriesToFirestore(DEFAULT_CATEGORIES);
    const refreshed = await fetchCategories();
    if (refreshed.length > 0) setCategories(refreshed);
    showToast('تمت مزامنة التصنيفات الافتراضية');
  };

  const publishedProducts = useMemo(
    () => products.filter((p) => p.isPublished !== false),
    [products]
  );

  const activeAbaya = useMemo(
    () => products.find((p) => p.id === activeAbayaId) || null,
    [products, activeAbayaId]
  );

  // Sync dynamic SEO, OpenGraph tags, Canonical URL & Schema.org JSON-LD
  useEffect(() => {
    syncStorefrontSeo({
      activeAbaya,
      products: publishedProducts,
    });
  }, [activeAbaya, publishedProducts]);

  const filteredProducts = useMemo(() => {
    return publishedProducts.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (wishlistOnly && !wishlistIds.includes(item.id)) return false;
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.trim().toLowerCase();
        const matches =
          item.titleAr.toLowerCase().includes(q) ||
          item.subtitleAr.toLowerCase().includes(q) ||
          item.fabricAr.toLowerCase().includes(q) ||
          item.categoryLabelAr.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [publishedProducts, selectedCategory, wishlistOnly, wishlistIds, searchQuery]);

  const eveningEditions = useMemo(
    () =>
      publishedProducts
        .filter((p) => p.category === 'evening' || p.category === 'kimono')
        .slice(0, 2),
    [publishedProducts]
  );

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F5EFE8] text-[#4A2C1D]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#F5EFE8]/95 backdrop-blur-xs border-b border-[#D8C7B4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateHome()}
            className="font-display text-xl sm:text-2xl font-bold text-[#4A2C1D] whitespace-nowrap shrink-0 tracking-tight cursor-pointer"
          >
            هاجَر للعباية الإماراتية
          </button>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6F5343]"
          >
            <button
              type="button"
              onClick={() => navigateHome('collection')}
              className="hover:text-[#4A2C1D] hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              المجموعة
            </button>
            <button
              type="button"
              onClick={() => navigateHome('editions')}
              className="hover:text-[#4A2C1D] hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              إصدارات المساء
            </button>
            <button
              type="button"
              onClick={() => navigateHome('craft')}
              className="hover:text-[#4A2C1D] hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              حرفية الدار
            </button>
            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              className="hover:text-[#4A2C1D] hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              طلباتي
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="px-4 py-2 bg-[#4A2C1D] text-white text-xs sm:text-sm font-medium flex items-center gap-2 hover:bg-[#331D12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span className="tabular-nums">الحقيبة ({bagCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="فتح قائمة التنقل"
              className="md:hidden w-10 h-10 flex items-center justify-center border border-[#D8C7B4] bg-white text-[#4A2C1D] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#D8C7B4] bg-white px-4 py-3 flex items-center justify-between gap-4 overflow-x-auto text-xs font-medium text-[#4A2C1D]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigateHome('collection');
              }}
              className="whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
            >
              المجموعة
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigateHome('editions');
              }}
              className="whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
            >
              إصدارات المساء
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigateHome('craft');
              }}
              className="whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
            >
              حرفية الدار
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setOrdersOpen(true);
              }}
              className="whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
            >
              طلباتي وحسابي
            </button>
          </nav>
        )}
      </header>

      {/* Dedicated Abaya Page OR Storefront Home */}
      <main className="flex-1">
        {activeAbaya ? (
          <AbayaDetailPage
            product={activeAbaya}
            allProducts={publishedProducts}
            storeSettings={storeSettings}
            isWishlisted={wishlistIds.includes(activeAbaya.id)}
            onToggleWishlist={handleToggleWishlist}
            onBackToStore={() => navigateHome()}
            onSelectRelated={navigateToAbaya}
            onAddToBag={handleAddToBag}
          />
        ) : (
          <>
            {/* Hero Editorial Campaign */}
            <section className="relative overflow-hidden bg-[#4A2C1D]">
              <div className="max-w-7xl mx-auto relative min-h-[380px] sm:min-h-[440px] lg:aspect-[21/10] flex items-center">
                <img
                  src={HERO_CAMPAIGN_IMAGE}
                  alt="عباية بشت إماراتية مطرزة بالتلي الذهبي من دار هاجَر"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-l from-[#24140C]/85 via-[#3B2114]/60 to-[#3B2114]/20" />

                <div className="relative z-10 w-full px-6 py-12 sm:px-12 sm:py-16 lg:px-16">
                  <div className="max-w-xl space-y-4 sm:space-y-5 text-white">
                    <p className="text-xs sm:text-sm text-[#E8D5C0] font-medium">
                      دار هاجَر · القاهرة ومصر
                    </p>
                    <h1
                      className="font-display font-bold leading-[1.2] text-white"
                      style={{
                        fontSize: 'clamp(1.85rem, 4.2vw, 3.6rem)',
                        textWrap: 'balance',
                      }}
                    >
                      فخامة العباية الإماراتية بتفصيل يدوي يليق بحضورك
                    </h1>
                    <p className="text-xs sm:text-base text-white/90 leading-relaxed max-w-lg">
                      تصاميم خليجية أصيلة تُحاك من أرقى أقمشة الكريب الياباني والندى الكوري مع تطريز الزري والسدو التراثي، مفصّلة بدقة حسب طولك ومقرها مصر.
                    </p>
                    <div className="pt-2">
                      <a
                        href="#collection"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateHome('collection');
                        }}
                        className="inline-flex items-center justify-center px-6 sm:px-7 py-3 bg-[#F5EFE8] text-[#4A2C1D] border border-[#E8D5C0] text-xs sm:text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap"
                      >
                        استعراض المجموعة
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4-Column Storefront Guarantee Strip */}
            <section aria-label="مميزات الدار" className="bg-white border-b border-[#D8C7B4]">
              <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#D8C7B4]">
                <div className="py-5 px-4 space-y-1">
                  <p className="text-sm font-semibold text-[#4A2C1D]">تفصيل حسب الطول</p>
                  <p className="text-xs text-[#6F5343] tabular-nums">
                    مقاسات دقيقة من 50 إلى 60 إنش
                  </p>
                </div>
                <div className="py-5 px-4 space-y-1">
                  <p className="text-sm font-semibold text-[#4A2C1D]">أقمشة يابانية وكورية</p>
                  <p className="text-xs text-[#6F5343]">ندى مطفأ وكريب ملكي وكتان مسامي</p>
                </div>
                <div className="py-5 px-4 space-y-1">
                  <p className="text-sm font-semibold text-[#4A2C1D]">شحن مجاني داخل مصر</p>
                  <p className="text-xs text-[#6F5343] tabular-nums">
                    للطلبات فوق 2,500 ج.م لجميع المحافظات
                  </p>
                </div>
                <div className="py-5 px-4 space-y-1">
                  <p className="text-sm font-semibold text-[#4A2C1D]">جودة وتفصيل مضمون</p>
                  <p className="text-xs text-[#6F5343]">فحص يدوي دقيق وتغليف فاخر لكل قطعة</p>
                </div>
              </div>
            </section>

            {/* Section 1: Featured & Filterable Collection Grid */}
            <section
              id="collection"
              className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-8"
            >
              <div className="border-b border-[#D8C7B4] pb-6">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#A6754B] font-medium">تشكيلة الدار الإماراتية</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A2C1D]">
                    المجموعة المختارة
                  </h2>
                </div>
              </div>

              {/* Filter, Search & Wishlist Toolbar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {[{ id: 'all', labelAr: 'الكل' }, ...categories].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-[#4A2C1D] text-white border-[#4A2C1D]'
                          : 'bg-white text-[#6F5343] border-[#D8C7B4] hover:text-[#4A2C1D] hover:border-[#4A2C1D]'
                      }`}
                    >
                      {cat.labelAr}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1 sm:w-64">
                    <Search
                      className="w-4 h-4 text-[#6F5343] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.5}
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحثي باسم العباية أو القماش..."
                      aria-label="البحث في العبايات"
                      className="w-full pr-9 pl-3 py-2 text-xs bg-white border border-[#D8C7B4] text-[#4A2C1D] placeholder:text-[#6F5343]/70 focus:outline-none focus:border-[#4A2C1D]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setWishlistOnly((prev) => !prev)}
                    aria-pressed={wishlistOnly}
                    className={`px-3.5 py-2 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      wishlistOnly
                        ? 'bg-[#4A2C1D] text-white border-[#4A2C1D]'
                        : 'bg-white text-[#4A2C1D] border-[#D8C7B4] hover:border-[#4A2C1D]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-white' : ''}`}
                      strokeWidth={1.5}
                    />
                    <span className="tabular-nums">المفضلة ({wishlistIds.length})</span>
                  </button>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-[#D8C7B4] p-12 text-center space-y-3">
                  <p className="font-display text-2xl text-[#4A2C1D]">
                    لم نعثر على تصاميم مطابقة لبحثك
                  </p>
                  <p className="text-xs text-[#6F5343]">
                    جرّبي تصفية أخرى أو إعادة عرض جميع العبايات المتوفرة في الدار.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setWishlistOnly(false);
                    }}
                    className="px-5 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#331D12] cursor-pointer"
                  >
                    عرض جميع العبايات
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      storeSettings={storeSettings}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onSelectProduct={navigateToAbaya}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Section 2: Secondary Collection (Evening & Occasion Spotlight) */}
            {eveningEditions.length > 0 && (
              <section
                id="editions"
                className="bg-[#EADFD3] border-t border-b border-[#D8C7B4] py-16 sm:py-20"
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#A6754B] font-medium">إصدارات المناسبات</p>
                      <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A2C1D]">
                        تشكيلة المساء والسهرات
                      </h2>
                    </div>
                    <p className="text-sm text-[#6F5343] max-w-md">
                      قطع محدودة تجمع بين المخمل الحريري واللؤلؤ الطبيعي وطيات الأورجانزا للمناسبات الكبرى.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {eveningEditions.map((edition) => {
                      const disc = Number(edition.discountPercent || 0);
                      const finalP = getFinalPriceAed(edition.priceAed, disc);
                      return (
                        <div
                          key={edition.id}
                          className="bg-white border border-[#D8C7B4] grid grid-cols-1 sm:grid-cols-2 items-stretch"
                        >
                          <div className="relative aspect-[3/4] sm:aspect-auto sm:h-full bg-[#4A2C1D] overflow-hidden">
                            <img
                              src={edition.imageUrl}
                              alt={edition.titleAr}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <WatermarkOverlay settings={storeSettings} compact />
                          </div>
                          <div className="p-6 sm:p-7 flex flex-col justify-between gap-5">
                            <div className="space-y-3">
                              <div className="text-xs text-[#6F5343] flex items-center gap-2">
                                <span>{edition.categoryLabelAr}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#A6754B] font-medium">
                                  {disc > 0
                                    ? `خصم ${disc}%`
                                    : edition.statusTagAr || 'إصدار خاص'}
                                </span>
                              </div>
                              <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                                {edition.titleAr}
                              </h3>
                              <p className="text-xs text-[#6F5343] leading-relaxed">
                                {edition.craftNoteAr}
                              </p>
                            </div>

                            <div className="pt-4 border-t border-[#D8C7B4] space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-[#6F5343]">القماش</span>
                                <span className="text-xs font-medium text-[#4A2C1D]">
                                  {edition.fabricAr}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-baseline gap-2">
                                  <span className="text-base font-semibold text-[#4A2C1D] tabular-nums">
                                    {finalP.toLocaleString('en-US')} ج.م
                                  </span>
                                  {disc > 0 && (
                                    <span className="text-xs text-[#6F5343] line-through tabular-nums">
                                      {edition.priceAed.toLocaleString('en-US')}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => navigateToAbaya(edition)}
                                  className="px-4 py-2 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#331D12] transition-colors cursor-pointer"
                                >
                                  عرض الصفحة
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Section 3: Emirati Craftsmanship & Length Guide */}
            <section id="craft" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 bg-white border border-[#D8C7B4] p-8 sm:p-10 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <p className="text-xs text-[#A6754B] font-medium">هوية الدار والحرفية</p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4A2C1D]">
                      من مشاغلنا في مصر إلى خزانتك
                    </h2>
                    <p className="text-sm text-[#6F5343] leading-relaxed">
                      في دار <strong className="text-[#4A2C1D]">هاجَر للعباية الإماراتية</strong>، تبدأ كل عباية باختيار أجود أنواع الندى الكوري والكريب الياباني التي تحافظ على سوادها العميق وانسيابيتها. تُنفّذ تفاصيل التلي والسدو والشك اليدوي بعناية على أيدي حرفيات متمرسات في مقرنا بمصر لضمان قطعة تدوم وتحتفظ برونقها.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#D8C7B4] flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#4A2C1D]">مدة التفصيل والشحن</p>
                      <p className="text-xs text-[#6F5343] tabular-nums">
                        من 2 إلى 4 أيام عمل للقاهرة والجيزة وجميع محافظات مصر
                      </p>
                    </div>
                    <svg
                      width="56"
                      height="24"
                      viewBox="0 0 56 24"
                      fill="none"
                      aria-hidden="true"
                      className="text-[#A6754B] shrink-0"
                    >
                      <path
                        d="M2 12L10 4L18 12L10 20L2 12ZM20 12L28 4L36 12L28 20L20 12ZM38 12L46 4L54 12L46 20L38 12Z"
                        stroke="currentColor"
                        strokeWidth="1.25"
                      />
                    </svg>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white border border-[#D8C7B4] p-8 sm:p-10 space-y-5">
                  <div className="space-y-1">
                    <p className="text-xs text-[#A6754B] font-medium">دليل القياس الإماراتي</p>
                    <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                      جدول أطوال العباية (بالإنش)
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#D8C7B4] text-[#6F5343]">
                          <th className="py-2.5 font-semibold">مقاس العباية</th>
                          <th className="py-2.5 font-semibold">الطول المناسب</th>
                          <th className="py-2.5 font-semibold">ملاحظة القصة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D8C7B4]">
                        {LENGTH_GUIDE_ROWS.map((row) => (
                          <tr key={row.inch} className="text-[#4A2C1D]">
                            <td className="py-3 font-semibold tabular-nums">{row.inch} إنش</td>
                            <td className="py-3 tabular-nums text-[#6F5343]">{row.cmRange}</td>
                            <td className="py-3 text-[#6F5343]">{row.fitNote}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* GEO & Search Engine Authoritative FAQ Section */}
              <div className="mt-10 bg-white border border-[#D8C7B4] p-8 sm:p-10 space-y-6">
                <div className="space-y-1 border-b border-[#D8C7B4] pb-4">
                  <p className="text-xs text-[#A6754B] font-medium">معلومات تهمّك</p>
                  <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                    الأسئلة الشائعة عن عبايات دار هاجَر في مصر
                  </h3>
                </div>

                <dl className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed">
                  <div className="space-y-1.5">
                    <dt className="font-semibold text-[#4A2C1D]">
                      كيف أختار طول العباية المناسب لي؟
                    </dt>
                    <dd className="text-[#6F5343]">
                      تتوفر جميع العبايات بمقاسات تفصيل دقيقة من 50 إلى 60 إنش، مع حرية اختيار قصة الإغلاق (مقفلة بطقطق، مفتوحة بالكامل، أو بشت واسعة) وإرفاق شيلة متناسقة مجاناً.
                    </dd>
                  </div>
                  <div className="space-y-1.5">
                    <dt className="font-semibold text-[#4A2C1D]">
                      ما هي الأقمشة المستخدمة في التفصيل؟
                    </dt>
                    <dd className="text-[#6F5343]">
                      ننتقي خامات الندى الكوري المطفأ، والكريب الياباني الملكي، والكتان الصيفي المسامي، والمخمل الحريري لضمان ثبات اللون الأسود وانسيابية القصة.
                    </dd>
                  </div>
                  <div className="space-y-1.5">
                    <dt className="font-semibold text-[#4A2C1D]">
                      كم يستغرق التوصيل داخل مصر؟
                    </dt>
                    <dd className="text-[#6F5343]">
                      يتم التفصيل والشحن من القاهرة خلال 2 إلى 4 أيام عمل لجميع محافظات مصر، مع شحن مجاني للطلبات فوق 2,500 ج.م.
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Clean Luxury Footer */}
      <footer className="bg-[#4A2C1D] text-white border-t border-[#331D12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <p className="font-display text-2xl font-bold">هاجَر للعباية الإماراتية</p>
            <p className="text-xs text-white/70 leading-relaxed max-w-xs">
              دار متخصصة في العبايات الإماراتية والخليجية الفاخرة في مصر بتفصيل يدوي متقن وأقمشة مستوردة.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#E8D5C0]">روابط المتجر</p>
            <ul className="space-y-1.5 text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigateHome('collection')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  المجموعة المختارة
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateHome('editions')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  إصدارات المساء والسهرات
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateHome('craft')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  دليل المقاسات الإماراتية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  متابعة الطلبات والحساب
                </button>
              </li>
              <li className="pt-1">
                <button
                  type="button"
                  onClick={() => setAdminOpen(true)}
                  aria-label="لوحة تحكم المتجر"
                  title="لوحة تحكم المتجر"
                  className="inline-flex items-center gap-1.5 text-[#E8D5C0]/80 hover:text-[#E8D5C0] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>لوحة التحكم</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#E8D5C0]">الشحن وخدمة العميلات</p>
            <p className="text-white/75 leading-relaxed">
              توصيل سريع إلى القاهرة، الجيزة، الإسكندرية، وكافة محافظات مصر.
            </p>
            {(storeSettings.whatsappNumber || storeSettings.callNumber) && (
              <div className="pt-1 flex flex-wrap gap-4 text-[#E8D5C0] tabular-nums">
                {storeSettings.whatsappNumber && (
                  <a
                    href={toWhatsAppHref(storeSettings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    واتساب: <span dir="ltr">{storeSettings.whatsappNumber}</span>
                  </a>
                )}
                {storeSettings.callNumber && (
                  <a
                    href={`tel:${storeSettings.callNumber.replace(/[^0-9+]/g, '')}`}
                    className="hover:underline"
                  >
                    اتصال: <span dir="ltr">{storeSettings.callNumber}</span>
                  </a>
                )}
              </div>
            )}
            <div className="pt-3 border-t border-white/10 space-y-1">
              <p className="text-white/55">
                © 2026 هاجَر للعباية الإماراتية · مصر. جميع الحقوق محفوظة.
              </p>
              <p className="text-white/75 flex items-center gap-1.5">
                <span>إنشاء وتطوير:</span>
                <a
                  href={toWhatsAppHref(
                    DEVELOPER_WHATSAPP,
                    'مرحباً Ahmed Hesham، أتواصل معك بخصوص متجر هاجَر للعباية الإماراتية'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E8D5C0] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>Ahmed Hesham</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="tabular-nums">
                    {DEVELOPER_WHATSAPP}
                  </span>
                </a>
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Bottom-Left Floating Contact Icon Only */}
      {(storeSettings.whatsappNumber.trim() || storeSettings.callNumber.trim()) && (
        <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2">
          {(storeSettings.contactType === 'whatsapp' || storeSettings.contactType === 'both') &&
            storeSettings.whatsappNumber.trim() && (
              <a
                href={toWhatsAppHref(
                  storeSettings.whatsappNumber,
                  'مرحباً دار هاجَر للعباية الإماراتية، أود الاستفسار عن العبايات المتوفرة'
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="تواصل عبر واتساب"
                title={`واتساب: ${storeSettings.whatsappNumber}`}
                className="w-11 h-11 flex items-center justify-center bg-[#4A2C1D] text-[#E8D5C0] border border-[#331D12] shadow-lg hover:bg-[#331D12] transition-colors"
              >
                <MessageCircle className="w-5 h-5" strokeWidth={1.75} />
              </a>
            )}
          {(storeSettings.contactType === 'call' || storeSettings.contactType === 'both') &&
            storeSettings.callNumber.trim() && (
              <a
                href={`tel:${storeSettings.callNumber.replace(/[^0-9+]/g, '')}`}
                aria-label="اتصال هاتفي"
                title={`اتصال: ${storeSettings.callNumber}`}
                className="w-11 h-11 flex items-center justify-center bg-[#4A2C1D] text-[#E8D5C0] border border-[#331D12] shadow-lg hover:bg-[#331D12] transition-colors"
              >
                <Phone className="w-5 h-5" strokeWidth={1.75} />
              </a>
            )}
        </div>
      )}

      {/* Modals & Drawers */}
      <BagDrawer
        isOpen={bagOpen}
        onClose={() => setBagOpen(false)}
        items={bagItems}
        user={user}
        savedShipping={savedShipping}
        onSignIn={handleSignIn}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <AccountOrdersDrawer
        isOpen={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        user={user}
        isAdmin={adminMode}
        orders={orders}
        adminOrders={adminOrders}
        products={products}
        loadingOrders={loadingOrders}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onCancelOrder={handleCancelOrder}
        onAdminUpdateOrderStatus={handleAdminUpdateOrderStatus}
        onAdminSeedCatalog={handleAdminSeedCatalog}
        onAdminToggleStock={handleAdminToggleStock}
      />

      <AdminDashboardModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        user={user}
        isAdmin={adminMode}
        products={products}
        categories={categories}
        orders={adminOrders}
        storeSettings={storeSettings}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSaveProduct={handleAdminSaveProduct}
        onDeleteProduct={handleAdminDeleteProduct}
        onSeedCatalog={handleAdminSeedCatalog}
        onSaveCategory={handleAdminSaveCategory}
        onDeleteCategory={handleAdminDeleteCategory}
        onRestoreDefaultCategories={handleAdminRestoreDefaultCategories}
        onSaveStoreSettings={handleAdminSaveSettings}
        onUpdateOrderStatus={handleAdminUpdateOrderStatus}
        onOpenProductPage={navigateToAbaya}
      />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-5 z-50 bg-[#4A2C1D] text-white px-4 py-3 shadow-xl border border-[#331D12] flex items-center gap-4 text-xs"
        >
          <span>{toastMessage}</span>
          {bagCount > 0 && !bagOpen && (
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="text-[#E8D5C0] font-semibold hover:underline cursor-pointer"
            >
              عرض الحقيبة
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Storefront />
    </ErrorBoundary>
  );
}
