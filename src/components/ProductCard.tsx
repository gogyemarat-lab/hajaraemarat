import React, { useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { getFinalPriceAed } from '../services/storeService';
import { AbayaProduct, StoreSettings } from '../types/store';
import { WatermarkOverlay } from './WatermarkOverlay';

interface ProductCardProps {
  product: AbayaProduct;
  storeSettings: StoreSettings;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: AbayaProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  storeSettings,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
}) => {
  const [imgError, setImgError] = useState(false);

  const discountPct = Math.min(90, Math.max(0, Number(product.discountPercent || 0)));
  const finalPrice = getFinalPriceAed(product.priceAed, discountPct);

  return (
    <article className="group flex flex-col bg-[#FFFDFB] border border-[#D8C7B4] transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(59,39,29,0.08)]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EADFD3] border-b border-[#D8C7B4]">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="block w-full h-full text-right focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#4A2C1D] cursor-pointer"
          aria-label={`فتح صفحة ${product.titleAr}`}
        >
          {!imgError ? (
            <img
              src={product.imageUrl}
              alt={`${product.titleAr} — ${product.subtitleAr}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 text-center bg-gradient-to-b from-[#EADFD3] to-[#DFD1C0] text-[#6F5343]">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 mb-2 text-[#A6754B]" strokeWidth={1.5} />
              <span className="font-display text-sm sm:text-lg text-[#3A2216]">
                {product.titleAr}
              </span>
              <span className="text-[11px] sm:text-xs mt-1">{product.fabricAr}</span>
            </div>
          )}
        </button>

        <WatermarkOverlay settings={storeSettings} compact />

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `إزالة ${product.titleAr} من المفضلة`
              : `إضافة ${product.titleAr} إلى المفضلة`
          }
          aria-pressed={isWishlisted}
          className="absolute top-2 left-2 sm:top-3 sm:left-3 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-[#FFFDFB]/90 backdrop-blur-xs border border-[#D8C7B4] text-[#3A2216] hover:bg-[#FFFDFB] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4A2C1D]"
        >
          <Heart
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${
              isWishlisted ? 'fill-[#A6754B] text-[#A6754B]' : 'text-[#6F5343]'
            }`}
            strokeWidth={1.75}
          />
        </button>

        {!product.inStock && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-[#4A2C1D]/90 text-[#F5EFE8] px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium">
            نفدت الكمية
          </div>
        )}
      </div>

      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4">
        <div className="space-y-1 sm:space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-[#6F5343]">
            <span>{product.categoryLabelAr}</span>
            {discountPct > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#A6754B] font-semibold tabular-nums">
                  خصم {discountPct}%
                </span>
              </>
            ) : (
              product.statusTagAr && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A6754B] font-medium">{product.statusTagAr}</span>
                </>
              )
            )}
          </div>

          <h3 className="font-display text-sm sm:text-lg font-bold text-[#3A2216] leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-right hover:text-[#A6754B] transition-colors cursor-pointer"
            >
              {product.titleAr}
            </button>
          </h3>

          <p className="hidden sm:block text-xs text-[#6F5343] truncate">{product.fabricAr}</p>
        </div>

        <div className="pt-2.5 sm:pt-3 border-t border-[#D8C7B4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-xs sm:text-[15px] font-semibold text-[#4A2C1D] tabular-nums whitespace-nowrap">
              {finalPrice.toLocaleString('en-US')} ج.م
            </span>
            {discountPct > 0 && (
              <span className="text-[10px] sm:text-xs text-[#6F5343] line-through tabular-nums whitespace-nowrap">
                {product.priceAed.toLocaleString('en-US')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className={`w-full sm:w-auto px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4A2C1D] ${
              product.inStock
                ? 'bg-[#4A2C1D] text-[#F5EFE8] hover:bg-[#5C3826]'
                : 'bg-[#EADFD3] text-[#6F5343]'
            }`}
          >
            {product.inStock ? 'عرض التفاصيل' : 'معاينة القطعة'}
          </button>
        </div>
      </div>
    </article>
  );
};
