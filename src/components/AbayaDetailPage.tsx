import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import { CUT_STYLES, LENGTH_OPTIONS, toWhatsAppHref } from '../data/catalog';
import { fetchProductGallery, getFinalPriceAed } from '../services/storeService';
import { AbayaProduct, CutStyle, LengthInch, StoreSettings } from '../types/store';
import { buildSocialShareCaption, getAbayaShareUrl } from '../utils/seo';
import { ProductCard } from './ProductCard';
import { WatermarkOverlay } from './WatermarkOverlay';

interface AbayaDetailPageProps {
  product: AbayaProduct;
  allProducts: AbayaProduct[];
  storeSettings: StoreSettings;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onBackToStore: () => void;
  onSelectRelated: (product: AbayaProduct) => void;
  onAddToBag: (params: {
    product: AbayaProduct;
    lengthInch: LengthInch;
    cutStyle: CutStyle;
    includeSheila: boolean;
    notes: string;
  }) => void;
}

export const AbayaDetailPage: React.FC<AbayaDetailPageProps> = ({
  product,
  allProducts,
  storeSettings,
  isWishlisted,
  onToggleWishlist,
  onBackToStore,
  onSelectRelated,
  onAddToBag,
}) => {
  const [cloudGallery, setCloudGallery] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lengthInch, setLengthInch] = useState<LengthInch>('54');
  const [cutStyle, setCutStyle] = useState<CutStyle>('مقفلة بطقطق');
  const [includeSheila, setIncludeSheila] = useState(true);
  const [notes, setNotes] = useState('');
  const [copiedAction, setCopiedAction] = useState<'post' | 'link' | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImageIndex(0);
    setLengthInch('54');
    setCutStyle('مقفلة بطقطق');
    setIncludeSheila(true);
    setNotes('');

    let cancelled = false;
    void fetchProductGallery(product.id).then((imgs) => {
      if (!cancelled) setCloudGallery(imgs);
    });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const galleryImages = useMemo(() => {
    const combined = [
      product.imageUrl,
      ...(product.images || []),
      ...cloudGallery,
    ].filter((img) => typeof img === 'string' && img.trim().length > 0);
    return Array.from(new Set(combined));
  }, [product.imageUrl, product.images, cloudGallery]);

  const relatedProducts = useMemo(
    () => allProducts.filter((p) => p.id !== product.id).slice(0, 3),
    [allProducts, product.id]
  );

  const discountPct = Math.min(90, Math.max(0, Number(product.discountPercent || 0)));
  const finalPrice = getFinalPriceAed(product.priceAed, discountPct);
  const activeImg = galleryImages[activeImageIndex] || product.imageUrl;

  const cleanCall = storeSettings.callNumber.replace(/[^0-9+]/g, '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.inStock) return;
    onAddToBag({
      product: { ...product, priceAed: finalPrice },
      lengthInch,
      cutStyle,
      includeSheila,
      notes,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-16">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8C7B4] pb-4">
        <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs text-[#6F5343]">
          <button
            type="button"
            onClick={onBackToStore}
            className="hover:text-[#4A2C1D] transition-colors cursor-pointer"
          >
            الرئيسية
          </button>
          <span aria-hidden="true">/</span>
          <span>{product.categoryLabelAr}</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#4A2C1D] font-medium">{product.titleAr}</span>
        </nav>

        <button
          type="button"
          onClick={onBackToStore}
          className="px-4 py-2 bg-white border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>العودة إلى المتجر</span>
        </button>
      </div>

      {/* Main Product Page Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Multi-Image Gallery Column */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
          <div className="relative aspect-[3/4] w-full bg-[#EADFD3] border border-[#D8C7B4] overflow-hidden">
            <img
              src={activeImg}
              alt={`${product.titleAr} — صورة ${activeImageIndex + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <WatermarkOverlay settings={storeSettings} />

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((prev) =>
                      prev === 0 ? galleryImages.length - 1 : prev - 1
                    )
                  }
                  aria-label="الصورة السابقة"
                  className="absolute top-1/2 right-3 -translate-y-1/2 w-10 h-10 bg-white/90 border border-[#D8C7B4] text-[#4A2C1D] flex items-center justify-center hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((prev) => (prev + 1) % galleryImages.length)
                  }
                  aria-label="الصورة التالية"
                  className="absolute top-1/2 left-3 -translate-y-1/2 w-10 h-10 bg-white/90 border border-[#D8C7B4] text-[#4A2C1D] flex items-center justify-center hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={`${imgSrc.slice(0, 32)}_${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`عرض الصورة ${idx + 1}`}
                  className={`aspect-[3/4] overflow-hidden border transition-colors cursor-pointer bg-[#EADFD3] ${
                    activeImageIndex === idx
                      ? 'border-[#4A2C1D] ring-1 ring-[#4A2C1D]'
                      : 'border-[#D8C7B4] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt={`${product.titleAr} مصغرة ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase & Craft Module */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-[#D8C7B4] p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6F5343]">
              <span>{product.categoryLabelAr}</span>
              <span aria-hidden="true">·</span>
              <span>{product.fabricAr}</span>
              {discountPct > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A6754B] font-semibold tabular-nums">
                    خصم {discountPct}%
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#4A2C1D] leading-tight">
              {product.titleAr}
            </h1>

            <p className="text-sm text-[#6F5343]">{product.subtitleAr}</p>

            <div className="pt-2 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-[#4A2C1D] tabular-nums">
                {finalPrice.toLocaleString('en-US')} ج.م
              </span>
              {discountPct > 0 && (
                <span className="text-base text-[#6F5343] line-through tabular-nums">
                  {product.priceAed.toLocaleString('en-US')} ج.م
                </span>
              )}
              <span className="mr-auto text-xs text-[#6F5343]">
                {product.inStock ? 'متوفرة للتفصيل والشحن' : 'نفدت الكمية حالياً'}
              </span>
            </div>
          </div>

          <div className="border-t border-[#D8C7B4] pt-5 space-y-2">
            <h2 className="text-xs font-semibold text-[#4A2C1D]">وصف التصميم والخامة</h2>
            <p className="text-sm text-[#6F5343] leading-relaxed whitespace-pre-line">
              {product.craftNoteAr}
            </p>
          </div>

          {/* Length Selection */}
          <div className="space-y-2 border-t border-[#D8C7B4] pt-5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-[#4A2C1D]">طول العباية (بالإنش)</label>
              <span className="text-[#6F5343] tabular-nums">المقاس المختار: {lengthInch}</span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {LENGTH_OPTIONS.map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setLengthInch(len)}
                  className={`h-11 text-sm font-medium tabular-nums border transition-colors cursor-pointer ${
                    lengthInch === len
                      ? 'bg-[#4A2C1D] text-white border-[#4A2C1D]'
                      : 'bg-[#F5EFE8] text-[#4A2C1D] border-[#D8C7B4] hover:border-[#4A2C1D]'
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          {/* Cut Style */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#4A2C1D]">قصة الإغلاق</label>
            <div className="grid grid-cols-3 gap-2">
              {CUT_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setCutStyle(style)}
                  className={`px-2 py-2.5 text-xs font-medium border whitespace-nowrap truncate transition-colors cursor-pointer ${
                    cutStyle === style
                      ? 'bg-[#4A2C1D] text-white border-[#4A2C1D]'
                      : 'bg-[#F5EFE8] text-[#4A2C1D] border-[#D8C7B4] hover:border-[#4A2C1D]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Sheila Toggle */}
          <button
            type="button"
            onClick={() => setIncludeSheila((prev) => !prev)}
            className="w-full flex items-center justify-between px-4 py-3 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-medium text-[#4A2C1D] hover:border-[#A6754B] transition-colors cursor-pointer"
          >
            <span>إرفاق شيلة حريرية متناسقة (مشمولة مجاناً)</span>
            <span
              className={`w-5 h-5 flex items-center justify-center border ${
                includeSheila
                  ? 'bg-[#4A2C1D] border-[#4A2C1D] text-white'
                  : 'bg-white border-[#D8C7B4] text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </button>

          {/* Optional Tailoring Notes */}
          <div className="space-y-1.5">
            <label htmlFor="pdp-notes" className="block text-xs font-semibold text-[#4A2C1D]">
              ملاحظات التفصيل (اختياري)
            </label>
            <input
              id="pdp-notes"
              type="text"
              maxLength={180}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: تضييق الأكمام أو إخفاء الطقطق"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] text-[#4A2C1D] placeholder:text-[#6F5343]/60 focus:outline-none focus:border-[#4A2C1D]"
            />
          </div>

          {/* Primary Actions */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={!product.inStock}
              className={`flex-1 py-4 px-6 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                product.inStock
                  ? 'bg-[#4A2C1D] text-white hover:bg-[#5C3826]'
                  : 'bg-[#EADFD3] text-[#6F5343] cursor-not-allowed'
              }`}
            >
              {product.inStock
                ? `أضيفي إلى الحقيبة — ${finalPrice.toLocaleString('en-US')} ج.م`
                : 'نفدت الكمية حالياً'}
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="حفظ في المفضلة"
              className="w-13 h-13 flex items-center justify-center border border-[#D8C7B4] bg-[#F5EFE8] text-[#4A2C1D] hover:border-[#4A2C1D] transition-colors cursor-pointer shrink-0"
            >
              <Heart
                className={`w-5 h-5 ${
                  isWishlisted ? 'fill-[#A6754B] text-[#A6754B]' : 'text-[#6F5343]'
                }`}
                strokeWidth={1.5}
              />
            </button>
          </div>

          {/* Direct WhatsApp / Call Buttons if Configured */}
          {(storeSettings.whatsappNumber.trim() || cleanCall) && (
            <div className="pt-4 border-t border-[#D8C7B4] flex flex-wrap items-center gap-3">
              {storeSettings.whatsappNumber.trim() && (
                <a
                  href={toWhatsAppHref(
                    storeSettings.whatsappNumber,
                    `مرحباً، أود الاستفسار عن ${product.titleAr}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[160px] py-2.5 px-4 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#A6754B]" strokeWidth={1.5} />
                  <span>طلب عبر واتساب</span>
                </a>
              )}
              {cleanCall && (
                <a
                  href={`tel:${cleanCall}`}
                  className="flex-1 min-w-[160px] py-2.5 px-4 border border-[#D8C7B4] bg-[#F5EFE8] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center justify-center gap-2 transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#A6754B]" strokeWidth={1.5} />
                  <span dir="ltr" className="tabular-nums">
                    {storeSettings.callNumber}
                  </span>
                </a>
              )}
            </div>
          )}

          {/* Daily Social Sharing Helpers (Facebook, Instagram & Direct Link) */}
          <div className="pt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const caption = buildSocialShareCaption(product, storeSettings.whatsappNumber);
                await navigator.clipboard.writeText(caption);
                setCopiedAction('post');
                window.setTimeout(() => setCopiedAction(null), 2500);
              }}
              className="flex-1 min-w-[180px] py-2.5 px-3.5 border border-[#D8C7B4] bg-white text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copiedAction === 'post' ? (
                <Check className="w-3.5 h-3.5 text-[#A6754B]" strokeWidth={2} />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[#A6754B]" strokeWidth={1.5} />
              )}
              <span>
                {copiedAction === 'post'
                  ? 'تم نسخ منشور فيس بوك وإنستجرام'
                  : 'نسخ منشور للفيس بوك وإنستجرام'}
              </span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(getAbayaShareUrl(product.id));
                setCopiedAction('link');
                window.setTimeout(() => setCopiedAction(null), 2500);
              }}
              className="py-2.5 px-4 border border-[#D8C7B4] bg-white text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedAction === 'link' ? (
                <Check className="w-3.5 h-3.5 text-[#A6754B]" strokeWidth={2} />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#6F5343]" strokeWidth={1.5} />
              )}
              <span>{copiedAction === 'link' ? 'تم النسخ' : 'نسخ الرابط'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Related Abayas */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-[#D8C7B4] space-y-6">
          <div className="space-y-1">
            <p className="text-xs text-[#A6754B] font-medium">قد ينال إعجابك أيضاً</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4A2C1D]">
              تصاميم أخرى من الدار
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                storeSettings={storeSettings}
                isWishlisted={false}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectRelated}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
