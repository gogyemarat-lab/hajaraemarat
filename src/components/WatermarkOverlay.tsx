import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { StoreSettings } from '../types/store';

interface WatermarkOverlayProps {
  settings: StoreSettings;
  compact?: boolean;
}

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({
  settings,
  compact = false,
}) => {
  if (!settings.watermarkEnabled) return null;

  const showWhatsapp =
    (settings.contactType === 'whatsapp' || settings.contactType === 'both') &&
    settings.whatsappNumber.trim().length > 0;
  const showCall =
    (settings.contactType === 'call' || settings.contactType === 'both') &&
    settings.callNumber.trim().length > 0;

  if (!showWhatsapp && !showCall && !settings.watermarkBrand.trim()) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
      {/* Subtle Centered Translucent Brand Watermark */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`-rotate-12 text-white/25 flex flex-col items-center gap-0.5 text-center ${
            compact ? 'scale-90' : 'scale-105'
          }`}
        >
          <span className="font-display font-bold text-sm sm:text-base tracking-wide drop-shadow-xs">
            {settings.watermarkBrand}
          </span>
          {showWhatsapp && (
            <span className="flex items-center gap-1 text-[11px] font-medium tabular-nums" dir="ltr">
              <MessageCircle className="w-3 h-3" strokeWidth={2} />
              <span>{settings.whatsappNumber}</span>
            </span>
          )}
          {!showWhatsapp && showCall && (
            <span className="flex items-center gap-1 text-[11px] font-medium tabular-nums" dir="ltr">
              <Phone className="w-3 h-3" strokeWidth={2} />
              <span>{settings.callNumber}</span>
            </span>
          )}
        </div>
      </div>

      {/* Crisp Bottom Badge with Icon + Number */}
      <div
        className={`absolute inset-x-0 bottom-0 flex items-end justify-center ${
          compact ? 'p-2.5' : 'p-4'
        }`}
      >
        <div
          className={`bg-black/50 backdrop-blur-xs border border-white/20 text-white/95 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 ${
            compact ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
          }`}
        >
          <span className="font-display font-bold tracking-wide">{settings.watermarkBrand}</span>

          {showWhatsapp && (
            <span className="flex items-center gap-1 tabular-nums" dir="ltr">
              <MessageCircle className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} strokeWidth={1.75} />
              <span>{settings.whatsappNumber}</span>
            </span>
          )}

          {showCall && (
            <span className="flex items-center gap-1 tabular-nums" dir="ltr">
              <Phone className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} strokeWidth={1.75} />
              <span>{settings.callNumber}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
