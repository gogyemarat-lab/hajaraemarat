import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Edit3,
  ExternalLink,
  ImagePlus,
  Lock,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL, INITIAL_ABAYAS } from '../data/catalog';
import {
  CATEGORY_LABELS_MAP,
  fetchProductGallery,
  getFinalPriceAed,
} from '../services/storeService';
import {
  AbayaCategory,
  AbayaProduct,
  CategoryItem,
  OrderRecord,
  OrderStatus,
  StoreSettings,
  WatermarkContactType,
} from '../types/store';
import { buildSocialShareCaption } from '../utils/seo';
import { WatermarkOverlay } from './WatermarkOverlay';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  products: AbayaProduct[];
  categories: CategoryItem[];
  orders: OrderRecord[];
  storeSettings: StoreSettings;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProduct: (product: AbayaProduct, extraGalleryImages: string[]) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSeedCatalog: () => Promise<void>;
  onSaveCategory: (category: CategoryItem) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onRestoreDefaultCategories: () => Promise<void>;
  onSaveStoreSettings: (settings: StoreSettings) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onOpenProductPage: (product: AbayaProduct) => void;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed reading file'));
    reader.readAsDataURL(file);
  });
}

function makeProductId(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 7);
  return ascii ? `${ascii}-${rand}` : `abaya-${Date.now().toString().slice(-6)}-${rand}`;
}

function makeCategoryId(label: string): string {
  const ascii = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20);
  const rand = Math.random().toString(36).slice(2, 6);
  return ascii ? `cat-${ascii}-${rand}` : `cat-${Date.now().toString().slice(-6)}-${rand}`;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  products,
  categories,
  orders,
  storeSettings,
  onSignIn,
  onSignOut,
  onSaveProduct,
  onDeleteProduct,
  onSeedCatalog,
  onSaveCategory,
  onDeleteCategory,
  onRestoreDefaultCategories,
  onSaveStoreSettings,
  onUpdateOrderStatus,
  onOpenProductPage,
}) => {
  const [tab, setTab] = useState<'products' | 'categories' | 'watermark' | 'orders'>('products');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Category Management State
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Product Form State
  const [titleAr, setTitleAr] = useState('');
  const [subtitleAr, setSubtitleAr] = useState('');
  const [category, setCategory] = useState<AbayaCategory>('bisht');
  const [fabricAr, setFabricAr] = useState('');
  const [craftNoteAr, setCraftNoteAr] = useState('');
  const [priceAed, setPriceAed] = useState('950');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [inStock, setInStock] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [galleryList, setGalleryList] = useState<string[]>([]);
  const [newImageUrlInput, setNewImageUrlInput] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Watermark Form State
  const [wmEnabled, setWmEnabled] = useState(storeSettings.watermarkEnabled);
  const [wmBrand, setWmBrand] = useState(storeSettings.watermarkBrand);
  const [wmContactType, setWmContactType] = useState<WatermarkContactType>(
    storeSettings.contactType
  );
  const [wmWhatsapp, setWmWhatsapp] = useState(storeSettings.whatsappNumber);
  const [wmCall, setWmCall] = useState(storeSettings.callNumber);

  const [busy, setBusy] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    setWmEnabled(storeSettings.watermarkEnabled);
    setWmBrand(storeSettings.watermarkBrand);
    setWmContactType(storeSettings.contactType);
    setWmWhatsapp(storeSettings.whatsappNumber);
    setWmCall(storeSettings.callNumber);
  }, [storeSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitleAr('');
    setSubtitleAr('');
    setCategory(categories[0]?.id || 'bisht');
    setFabricAr('');
    setCraftNoteAr('');
    setPriceAed('950');
    setDiscountPercent('0');
    setInStock(true);
    setIsPublished(true);
    setGalleryList([]);
    setNewImageUrlInput('');
  };

  const startCreate = () => {
    resetForm();
    setShowForm(true);
    setStatusFeedback(null);
  };

  const startEdit = async (product: AbayaProduct) => {
    setEditingId(product.id);
    setTitleAr(product.titleAr);
    setSubtitleAr(product.subtitleAr);
    setCategory(product.category);
    setFabricAr(product.fabricAr);
    setCraftNoteAr(product.craftNoteAr);
    setPriceAed(String(product.priceAed));
    setDiscountPercent(String(product.discountPercent || 0));
    setInStock(product.inStock);
    setIsPublished(product.isPublished);
    setNewImageUrlInput('');
    setShowForm(true);
    setStatusFeedback(null);

    const cloudImgs = await fetchProductGallery(product.id);
    const merged = Array.from(
      new Set([product.imageUrl, ...(product.images || []), ...cloudImgs].filter(Boolean))
    );
    setGalleryList(merged);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setBusy(true);
    setStatusFeedback(null);
    try {
      const remainingSlots = Math.max(0, 8 - galleryList.length);
      const selected = Array.from(files).slice(0, remainingSlots);
      const compressed: string[] = [];
      for (const file of selected) {
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      }
      setGalleryList((prev) => [...prev, ...compressed].slice(0, 8));
      setStatusFeedback(`تمت إضافة ${compressed.length} صورة بنجاح.`);
    } catch {
      setStatusFeedback('تعذر معالجة إحدى الصور. يرجى اختيار صور بصيغة JPG أو PNG.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrlInput.trim();
    if (!trimmed) return;
    if (galleryList.length >= 8) {
      setStatusFeedback('الحد الأقصى هو 8 صور لكل عباية.');
      return;
    }
    setGalleryList((prev) => Array.from(new Set([...prev, trimmed])));
    setNewImageUrlInput('');
  };

  const handleSetAsCover = (idx: number) => {
    setGalleryList((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const picked = prev[idx];
      return [picked, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setGalleryList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusFeedback(null);

    const parsedPrice = Number(priceAed);
    const parsedDiscount = Math.min(90, Math.max(0, Number(discountPercent || 0)));

    if (titleAr.trim().length < 2 || craftNoteAr.trim().length < 5 || !(parsedPrice > 0)) {
      setStatusFeedback('يرجى إدخال اسم العباية، الوصف التفصيلي، وسعر صحيح.');
      return;
    }

    if (galleryList.length === 0) {
      setStatusFeedback('يرجى إضافة صورة واحدة على الأقل للعباية.');
      return;
    }

    setBusy(true);
    try {
      const id = editingId || makeProductId(titleAr);
      const cover = galleryList[0];
      const extraImages = galleryList.slice(1);

      const resolvedCategoryLabel =
        categories.find((c) => c.id === category)?.labelAr ||
        CATEGORY_LABELS_MAP[category] ||
        'عبايات إماراتية';

      const productPayload: AbayaProduct = {
        id,
        titleAr: titleAr.trim(),
        subtitleAr: subtitleAr.trim() || `${resolvedCategoryLabel} بتفصيل إماراتي فاخر`,
        category,
        categoryLabelAr: resolvedCategoryLabel,
        fabricAr: fabricAr.trim() || 'ندى كوري أصلي',
        craftNoteAr: craftNoteAr.trim(),
        priceAed: parsedPrice,
        discountPercent: parsedDiscount,
        imageUrl: cover,
        images: extraImages.filter((img) => !img.startsWith('data:')),
        inStock,
        isPublished,
        isFeatured: true,
        sortOrder: editingId
          ? products.find((p) => p.id === editingId)?.sortOrder ?? 10
          : products.length + 1,
      };

      await onSaveProduct(productPayload, galleryList);
      setShowForm(false);
      resetForm();
      setStatusFeedback('تم حفظ العباية وصورها بنجاح في المتجر.');
    } catch {
      setStatusFeedback('حدث خطأ أثناء حفظ العباية. تأكد من صلاحيات المدير.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWatermarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusFeedback(null);
    try {
      await onSaveStoreSettings({
        watermarkEnabled: wmEnabled,
        watermarkBrand: wmBrand.trim() || 'هاجَر للعباية الإماراتية',
        contactType: wmContactType,
        whatsappNumber: wmWhatsapp.trim(),
        callNumber: wmCall.trim(),
      });
      setStatusFeedback('تم حفظ إعدادات العلامة المائية وأرقام التواصل بنجاح.');
    } catch {
      setStatusFeedback('تعذر حفظ الإعدادات. يرجى المحاولة مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryLabel.trim();
    if (trimmed.length < 2) {
      setStatusFeedback('يرجى إدخال اسم تصنيف لا يقل عن حرفين.');
      return;
    }
    setBusy(true);
    setStatusFeedback(null);
    try {
      const nextSort =
        categories.reduce((max, c) => Math.max(max, Number(c.sortOrder || 0)), 0) + 1;
      await onSaveCategory({
        id: makeCategoryId(trimmed),
        labelAr: trimmed.slice(0, 40),
        sortOrder: Math.min(1000, nextSort),
      });
      setNewCategoryLabel('');
      setStatusFeedback('تمت إضافة التصنيف بنجاح.');
    } catch {
      setStatusFeedback('تعذر حفظ التصنيف. تأكد من صلاحيات المدير.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditedCategory = async (cat: CategoryItem) => {
    const trimmed = editingCatLabel.trim();
    if (trimmed.length < 2) {
      setStatusFeedback('يرجى إدخال اسم تصنيف لا يقل عن حرفين.');
      return;
    }
    setBusy(true);
    setStatusFeedback(null);
    try {
      await onSaveCategory({
        ...cat,
        labelAr: trimmed.slice(0, 40),
      });
      setEditingCatId(null);
      setEditingCatLabel('');
      setStatusFeedback('تم تحديث اسم التصنيف.');
    } catch {
      setStatusFeedback('تعذر تحديث التصنيف.');
    } finally {
      setBusy(false);
    }
  };

  const previewFinalPrice = getFinalPriceAed(Number(priceAed || 0), Number(discountPercent || 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="لوحة تحكم المتجر"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#F5EFE8] border border-[#D8C7B4] shadow-2xl flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#4A2C1D] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#E8D5C0]" strokeWidth={1.75} />
            <h2 className="font-display text-xl font-bold">لوحة تحكم دار هاجَر</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة التحكم"
            className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Auth Gate or Admin Workspace */}
        {!user ? (
          <div className="p-8 sm:p-12 text-center space-y-5 bg-white">
            <div className="w-12 h-12 mx-auto bg-[#EADFD3] border border-[#D8C7B4] flex items-center justify-center text-[#4A2C1D]">
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                الدخول إلى لوحة إدارة المتجر
              </h3>
              <p className="text-xs text-[#6F5343] leading-relaxed">
                لإضافة العبايات وتعديل الأسعار والخصومات والتحكم بأرقام العلامة المائية، يرجى تسجيل الدخول بحساب مدير المتجر عبر Google.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-6 py-3 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
            >
              تسجيل الدخول كمدير المتجر (Google)
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="p-8 sm:p-12 text-center space-y-5 bg-white">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#A6754B]" strokeWidth={1.5} />
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                هذا الحساب لا يملك صلاحية الإدارة
              </h3>
              <p className="text-xs text-[#6F5343] leading-relaxed">
                تم تسجيل الدخول بالحساب (<span dir="ltr">{user.email}</span>). صلاحيات الإدارة مخصصة لحساب مالك المتجر (<span dir="ltr">{ADMIN_EMAIL}</span>).
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onSignOut();
                await onSignIn();
              }}
              className="px-6 py-3 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
            >
              التبديل إلى حساب المدير
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-6 pt-4 bg-white border-b border-[#D8C7B4] flex items-center justify-between gap-4 flex-wrap shrink-0">
              <div className="flex items-center gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    tab === 'products'
                      ? 'border-[#4A2C1D] text-[#4A2C1D]'
                      : 'border-transparent text-[#6F5343] hover:text-[#4A2C1D]'
                  }`}
                >
                  المنتجات والخصومات ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('categories')}
                  className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    tab === 'categories'
                      ? 'border-[#4A2C1D] text-[#4A2C1D]'
                      : 'border-transparent text-[#6F5343] hover:text-[#4A2C1D]'
                  }`}
                >
                  التصنيفات ({categories.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('watermark')}
                  className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    tab === 'watermark'
                      ? 'border-[#4A2C1D] text-[#4A2C1D]'
                      : 'border-transparent text-[#6F5343] hover:text-[#4A2C1D]'
                  }`}
                >
                  العلامة المائية والأرقام
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    tab === 'orders'
                      ? 'border-[#4A2C1D] text-[#4A2C1D]'
                      : 'border-transparent text-[#6F5343] hover:text-[#4A2C1D]'
                  }`}
                >
                  الطلبات الواردة ({orders.length})
                </button>
              </div>

              {statusFeedback && (
                <p className="text-xs font-medium text-[#A6754B] pb-2">{statusFeedback}</p>
              )}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {tab === 'products' && (
                <>
                  {!showForm ? (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={startCreate}
                          className="px-5 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium flex items-center gap-2 hover:bg-[#5C3826] transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" strokeWidth={1.75} />
                          <span>إضافة عباية جديدة</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await onSeedCatalog();
                              setStatusFeedback('تمت مزامنة العبايات مع قاعدة البيانات.');
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="px-4 py-2.5 bg-white border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>مزامنة الكتالوج الافتراضي</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {products.map((product) => {
                          const disc = Number(product.discountPercent || 0);
                          const finalP = getFinalPriceAed(product.priceAed, disc);
                          return (
                            <div
                              key={product.id}
                              className="bg-white border border-[#D8C7B4] p-4 flex gap-4 items-start"
                            >
                              <img
                                src={product.imageUrl}
                                alt={product.titleAr}
                                className="w-20 aspect-[3/4] object-cover bg-[#EADFD3] shrink-0"
                              />
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h4 className="text-sm font-semibold text-[#4A2C1D]">
                                      {product.titleAr}
                                    </h4>
                                    <p className="text-[11px] text-[#6F5343]">
                                      {product.categoryLabelAr} · {product.fabricAr}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-baseline gap-2 text-xs">
                                  <span className="font-semibold text-[#4A2C1D] tabular-nums">
                                    {finalP.toLocaleString('en-US')} ج.م
                                  </span>
                                  {disc > 0 && (
                                    <>
                                      <span className="text-[#6F5343] line-through tabular-nums">
                                        {product.priceAed.toLocaleString('en-US')}
                                      </span>
                                      <span className="text-[#A6754B] font-semibold tabular-nums">
                                        خصم {disc}%
                                      </span>
                                    </>
                                  )}
                                  <span className="text-[11px] text-[#6F5343] mr-auto">
                                    {product.inStock ? 'متوفرة' : 'نفدت الكمية'}
                                  </span>
                                </div>

                                <div className="pt-2 border-t border-[#D8C7B4] flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void startEdit(product)}
                                    className="px-3 py-1.5 bg-[#F5EFE8] border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" strokeWidth={1.5} />
                                    <span>تعديل والصور</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenProductPage(product);
                                    }}
                                    className="px-3 py-1.5 bg-[#F5EFE8] border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                                    <span>عرض الصفحة</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const caption = buildSocialShareCaption(
                                        product,
                                        storeSettings.whatsappNumber
                                      );
                                      await navigator.clipboard.writeText(caption);
                                      setStatusFeedback(`تم نسخ منشور فيس/إنستا لـ «${product.titleAr}»`);
                                    }}
                                    className="px-3 py-1.5 bg-[#F5EFE8] border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1 cursor-pointer"
                                  >
                                    <Share2 className="w-3 h-3 text-[#A6754B]" strokeWidth={1.5} />
                                    <span>نشر فيس/إنستا</span>
                                  </button>

                                  {confirmDeleteId === product.id ? (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={async () => {
                                        setBusy(true);
                                        try {
                                          await onDeleteProduct(product.id);
                                          setConfirmDeleteId(null);
                                          setStatusFeedback('تم حذف العباية من المتجر.');
                                        } finally {
                                          setBusy(false);
                                        }
                                      }}
                                      className="px-3 py-1.5 bg-red-700 text-white text-xs font-medium cursor-pointer mr-auto"
                                    >
                                      تأكيد الحذف
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(product.id)}
                                      className="p-1.5 text-[#6F5343] hover:text-red-700 cursor-pointer mr-auto"
                                      aria-label={`حذف ${product.titleAr}`}
                                    >
                                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Product Create / Edit Form */
                    <form
                      onSubmit={handleSaveProductSubmit}
                      className="bg-white border border-[#D8C7B4] p-6 space-y-6"
                    >
                      <div className="flex items-center justify-between border-b border-[#D8C7B4] pb-4">
                        <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                          {editingId ? 'تعديل بيانات العباية والصور' : 'إضافة عباية جديدة للمتجر'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setShowForm(false);
                            resetForm();
                          }}
                          className="text-xs text-[#6F5343] hover:text-[#4A2C1D] cursor-pointer"
                        >
                          العودة للقائمة
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-[#4A2C1D]">
                            اسم العباية *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={120}
                            value={titleAr}
                            onChange={(e) => setTitleAr(e.target.value)}
                            placeholder="مثال: عباية بشت العين الملكية"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-[#4A2C1D]">
                            العنوان المختصر
                          </label>
                          <input
                            type="text"
                            maxLength={160}
                            value={subtitleAr}
                            onChange={(e) => setSubtitleAr(e.target.value)}
                            placeholder="قصة واسعة مطرزة بخيوط الزري الذهبي"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-[#4A2C1D]">
                            التصنيف
                          </label>
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value as AbayaCategory)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                          >
                            {categories.map((catItem) => (
                              <option key={catItem.id} value={catItem.id}>
                                {catItem.labelAr}
                              </option>
                            ))}
                            {!categories.some((c) => c.id === category) && (
                              <option value={category}>
                                {CATEGORY_LABELS_MAP[category] || category}
                              </option>
                            )}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-[#4A2C1D]">
                            نوع القماش
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={fabricAr}
                            onChange={(e) => setFabricAr(e.target.value)}
                            placeholder="مثال: ندى كوري أصلي أو كريب ياباني"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-[#4A2C1D]">
                            السعر الأساسي (ج.م) *
                          </label>
                          <input
                            type="number"
                            required
                            min={50}
                            max={50000}
                            value={priceAed}
                            onChange={(e) => setPriceAed(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] tabular-nums focus:outline-none focus:border-[#4A2C1D]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-semibold text-[#4A2C1D]">
                              نسبة الخصم (%)
                            </label>
                            <span className="text-xs text-[#A6754B] font-semibold tabular-nums">
                              السعر بعد الخصم: {previewFinalPrice.toLocaleString('en-US')} ج.م
                            </span>
                          </div>
                          <input
                            type="number"
                            min={0}
                            max={90}
                            value={discountPercent}
                            onChange={(e) => setDiscountPercent(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] tabular-nums focus:outline-none focus:border-[#4A2C1D]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#4A2C1D]">
                          الوصف التفصيلي للعباية *
                        </label>
                        <textarea
                          required
                          rows={4}
                          maxLength={1500}
                          value={craftNoteAr}
                          onChange={(e) => setCraftNoteAr(e.target.value)}
                          placeholder="اكتبي تفاصيل القصة، نوع التطريز، ملمس القماش، وهل تشمل شيلة متناسقة..."
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                        />
                      </div>

                      {/* Multi-Image Uploader & Gallery Manager */}
                      <div className="space-y-4 border-t border-[#D8C7B4] pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="text-xs font-semibold text-[#4A2C1D]">
                              صور العباية (يمكنك إضافة حتى 8 صور)
                            </h4>
                            <p className="text-[11px] text-[#6F5343]">
                              الصورة الأولى تظهر كغلاف رئيسي في المتجر، وتظهر باقي الصور في صفحة العباية الخاصة.
                            </p>
                          </div>

                          <label className="px-4 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium flex items-center gap-2 hover:bg-[#5C3826] transition-colors cursor-pointer">
                            <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>رفع صور من الجهاز</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={handleFileUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>

                        {/* Add via URL + Quick Presets */}
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="url"
                            dir="ltr"
                            value={newImageUrlInput}
                            onChange={(e) => setNewImageUrlInput(e.target.value)}
                            placeholder="https://... أو مسار صورة مباشر"
                            className="flex-1 min-w-[200px] px-3 py-2 text-xs text-right bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                          />
                          <button
                            type="button"
                            onClick={handleAddImageUrl}
                            className="px-4 py-2 bg-white border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1.5 cursor-pointer"
                          >
                            <ImagePlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>إضافة رابط صورة</span>
                          </button>
                        </div>

                        {/* Quick Studio Photo Picker */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          <span className="text-[11px] text-[#6F5343] shrink-0">أو اختاري من صور الدار:</span>
                          {INITIAL_ABAYAS.map((sample) => (
                            <button
                              key={sample.id}
                              type="button"
                              onClick={() => {
                                if (galleryList.length < 8) {
                                  setGalleryList((prev) =>
                                    Array.from(new Set([...prev, sample.imageUrl]))
                                  );
                                }
                              }}
                              className="w-10 h-12 border border-[#D8C7B4] overflow-hidden shrink-0 hover:border-[#4A2C1D] cursor-pointer"
                              title={`إضافة صورة ${sample.titleAr}`}
                            >
                              <img
                                src={sample.imageUrl}
                                alt={sample.titleAr}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>

                        {/* Gallery Grid Preview */}
                        {galleryList.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {galleryList.map((imgSrc, idx) => (
                              <div
                                key={`${imgSrc.slice(0, 24)}_${idx}`}
                                className="border border-[#D8C7B4] bg-[#F5EFE8] p-2 space-y-2"
                              >
                                <div className="relative aspect-[3/4] overflow-hidden bg-[#EADFD3]">
                                  <img
                                    src={imgSrc}
                                    alt={`صورة ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                  {idx === 0 && (
                                    <span className="absolute top-1.5 right-1.5 bg-[#4A2C1D] text-white text-[10px] px-2 py-0.5">
                                      الرئيسية
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between gap-1 text-[11px]">
                                  {idx > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => handleSetAsCover(idx)}
                                      className="text-[#4A2C1D] hover:underline cursor-pointer"
                                    >
                                      تعيين كغلاف
                                    </button>
                                  ) : (
                                    <span className="text-[#A6754B] font-medium">صورة الغلاف</span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImage(idx)}
                                    className="text-red-700 hover:underline cursor-pointer"
                                  >
                                    حذف
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Visibility & Stock Toggles */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setInStock((prev) => !prev)}
                          className="flex items-center justify-between px-4 py-3 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-medium cursor-pointer"
                        >
                          <span>القطعة متوفرة للتفصيل والطلب</span>
                          <span
                            className={`w-5 h-5 flex items-center justify-center border ${
                              inStock
                                ? 'bg-[#4A2C1D] border-[#4A2C1D] text-white'
                                : 'bg-white border-[#D8C7B4] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsPublished((prev) => !prev)}
                          className="flex items-center justify-between px-4 py-3 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-medium cursor-pointer"
                        >
                          <span>نشر العباية في واجهة المتجر</span>
                          <span
                            className={`w-5 h-5 flex items-center justify-center border ${
                              isPublished
                                ? 'bg-[#4A2C1D] border-[#4A2C1D] text-white'
                                : 'bg-white border-[#D8C7B4] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </div>

                      <div className="pt-4 border-t border-[#D8C7B4] flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForm(false);
                            resetForm();
                          }}
                          className="px-5 py-2.5 border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] cursor-pointer"
                        >
                          إلغاء
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-6 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
                        >
                          {busy ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'نشر العباية'}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}

              {tab === 'categories' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddCategorySubmit}
                    className="bg-white border border-[#D8C7B4] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8C7B4] pb-4">
                      <div>
                        <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                          إدارة تصنيفات العبايات
                        </h3>
                        <p className="text-xs text-[#6F5343]">
                          أضيفي أو عدّلي التصنيفات التي تظهر في شريط الفلترة بالمتجر وعند إضافة عباية جديدة.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          setStatusFeedback(null);
                          try {
                            await onRestoreDefaultCategories();
                            setStatusFeedback('تمت مزامنة التصنيفات الافتراضية.');
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-4 py-2 bg-[#F5EFE8] border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>مزامنة التصنيفات الافتراضية</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={40}
                        value={newCategoryLabel}
                        onChange={(e) => setNewCategoryLabel(e.target.value)}
                        placeholder="اسم التصنيف الجديد (مثال: عبايات مناسبات أو عبايات ملونة)"
                        className="flex-1 px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-6 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-4 h-4" strokeWidth={1.75} />
                        <span>إضافة التصنيف</span>
                      </button>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categories.map((cat) => {
                      const count = products.filter((p) => p.category === cat.id).length;
                      const isEditing = editingCatId === cat.id;

                      return (
                        <div
                          key={cat.id}
                          className="bg-white border border-[#D8C7B4] p-4 flex items-center justify-between gap-3"
                        >
                          {isEditing ? (
                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={40}
                                value={editingCatLabel}
                                onChange={(e) => setEditingCatLabel(e.target.value)}
                                className="flex-1 px-3 py-1.5 text-sm bg-[#F5EFE8] border border-[#4A2C1D] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleSaveEditedCategory(cat)}
                                className="px-3 py-1.5 bg-[#4A2C1D] text-white text-xs font-medium cursor-pointer"
                              >
                                حفظ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCatId(null);
                                  setEditingCatLabel('');
                                }}
                                className="px-2.5 py-1.5 border border-[#D8C7B4] text-xs text-[#6F5343] cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <>
                              <div>
                                <p className="text-sm font-semibold text-[#4A2C1D]">{cat.labelAr}</p>
                                <p className="text-[11px] text-[#6F5343] tabular-nums">
                                  {count} {count === 1 ? 'عباية' : 'عبايات'}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCatId(cat.id);
                                    setEditingCatLabel(cat.labelAr);
                                    setConfirmDeleteCatId(null);
                                  }}
                                  className="px-3 py-1.5 bg-[#F5EFE8] border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" strokeWidth={1.5} />
                                  <span>تعديل</span>
                                </button>

                                {confirmDeleteCatId === cat.id ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true);
                                      try {
                                        await onDeleteCategory(cat.id);
                                        setConfirmDeleteCatId(null);
                                        setStatusFeedback('تم حذف التصنيف.');
                                      } finally {
                                        setBusy(false);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-red-700 text-white text-xs font-medium cursor-pointer"
                                  >
                                    تأكيد الحذف
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCatId(cat.id)}
                                    aria-label={`حذف تصنيف ${cat.labelAr}`}
                                    className="p-1.5 text-[#6F5343] hover:text-red-700 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'watermark' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveWatermarkSubmit}
                    className="lg:col-span-7 bg-white border border-[#D8C7B4] p-6 space-y-5"
                  >
                    <div className="space-y-1 border-b border-[#D8C7B4] pb-4">
                      <h3 className="font-display text-2xl font-bold text-[#4A2C1D]">
                        إعدادات العلامة المائية وأرقام التواصل
                      </h3>
                      <p className="text-xs text-[#6F5343]">
                        يظهر الرقم المختار كعلامة مائية لحفظ حقوق صور العبايات وتسهيل تواصل العميلات.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setWmEnabled((prev) => !prev)}
                      className="w-full flex items-center justify-between px-4 py-3 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-semibold text-[#4A2C1D] cursor-pointer"
                    >
                      <span>إظهار العلامة المائية على صور العبايات</span>
                      <span
                        className={`w-5 h-5 flex items-center justify-center border ${
                          wmEnabled
                            ? 'bg-[#4A2C1D] border-[#4A2C1D] text-white'
                            : 'bg-white border-[#D8C7B4] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#4A2C1D]">
                        النص / اسم المتجر على العلامة المائية
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={wmBrand}
                        onChange={(e) => setWmBrand(e.target.value)}
                        placeholder="هاجَر للعباية الإماراتية"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#4A2C1D]">
                        نوع الرقم الظاهر على العلامة المائية
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'whatsapp', label: 'واتساب فقط' },
                            { id: 'call', label: 'اتصال فقط' },
                            { id: 'both', label: 'واتساب + اتصال' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setWmContactType(opt.id)}
                            className={`py-2.5 px-2 text-xs font-medium border transition-colors cursor-pointer ${
                              wmContactType === opt.id
                                ? 'bg-[#4A2C1D] text-white border-[#4A2C1D]'
                                : 'bg-[#F5EFE8] text-[#4A2C1D] border-[#D8C7B4]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#4A2C1D]">
                          رقم الواتساب
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          maxLength={32}
                          value={wmWhatsapp}
                          onChange={(e) => setWmWhatsapp(e.target.value)}
                          placeholder="01021838479"
                          className="w-full px-3.5 py-2.5 text-sm text-right bg-[#F5EFE8] border border-[#D8C7B4] tabular-nums focus:outline-none focus:border-[#4A2C1D]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#4A2C1D]">
                          رقم الاتصال الهاتفي
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          maxLength={32}
                          value={wmCall}
                          onChange={(e) => setWmCall(e.target.value)}
                          placeholder="01021838479"
                          className="w-full px-3.5 py-2.5 text-sm text-right bg-[#F5EFE8] border border-[#D8C7B4] tabular-nums focus:outline-none focus:border-[#4A2C1D]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-3 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
                    >
                      {busy ? 'جاري الحفظ...' : 'حفظ إعدادات العلامة المائية'}
                    </button>
                  </form>

                  {/* Live Watermark Preview */}
                  <div className="lg:col-span-5 bg-white border border-[#D8C7B4] p-5 space-y-3">
                    <p className="text-xs font-semibold text-[#4A2C1D]">
                      معاينة حية على صورة العباية
                    </p>
                    <div className="relative aspect-[3/4] bg-[#EADFD3] overflow-hidden border border-[#D8C7B4]">
                      <img
                        src={products[0]?.imageUrl || INITIAL_ABAYAS[0].imageUrl}
                        alt="معاينة العلامة المائية"
                        className="w-full h-full object-cover"
                      />
                      <WatermarkOverlay
                        settings={{
                          watermarkEnabled: wmEnabled,
                          watermarkBrand: wmBrand,
                          contactType: wmContactType,
                          whatsappNumber: wmWhatsapp,
                          callNumber: wmCall,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="bg-white border border-[#D8C7B4] p-8 text-center text-xs text-[#6F5343]">
                      لا توجد طلبات مسجلة حتى الآن.
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-white border border-[#D8C7B4] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8C7B4] pb-3">
                          <div>
                            <p className="text-sm font-semibold text-[#4A2C1D] tabular-nums">
                              {order.orderNumber}
                            </p>
                            <p className="text-xs text-[#6F5343]">
                              {order.customerName} · {order.emirate} ·{' '}
                              <span dir="ltr">{order.customerPhone}</span>
                            </p>
                          </div>
                          <span className="text-sm font-bold text-[#4A2C1D] tabular-nums">
                            {order.totalAed.toLocaleString('en-US')} ج.م
                          </span>
                        </div>

                        <p className="text-xs text-[#6F5343]">العنوان: {order.address}</p>

                        <ul className="space-y-1 text-xs text-[#4A2C1D] bg-[#F5EFE8] p-3 border border-[#D8C7B4]">
                          {order.items.map((it, i) => (
                            <li key={`${it.productId}_${i}`} className="flex justify-between">
                              <span>
                                {it.titleAr} — طول {it.lengthInch} ({it.cutStyle}) × {it.quantity}
                              </span>
                              <span className="tabular-nums">
                                {(it.priceAed * it.quantity).toLocaleString('en-US')} ج.م
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <span className="text-xs text-[#6F5343]">حالة التنفيذ:</span>
                          <select
                            value={order.status}
                            onChange={(e) =>
                              void onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                            }
                            className="px-3 py-1.5 text-xs bg-[#F5EFE8] border border-[#D8C7B4] text-[#4A2C1D]"
                          >
                            <option value="pending">قيد المراجعة</option>
                            <option value="tailoring">في المشغل للتفصيل</option>
                            <option value="shipped">خرج للتوصيل</option>
                            <option value="delivered">تم التسليم</option>
                            <option value="cancelled">ملغي</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
