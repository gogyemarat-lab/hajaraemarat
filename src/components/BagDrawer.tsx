import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  STANDARD_SHIPPING_EGP,
} from '../data/catalog';
import { BagItem, OrderRecord, PaymentMethod, ShippingInfo } from '../types/store';

interface BagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: BagItem[];
  user: User | null;
  savedShipping: ShippingInfo | null;
  onSignIn: () => Promise<void>;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onSubmitOrder: (params: {
    shipping: ShippingInfo;
    paymentMethod: PaymentMethod;
  }) => Promise<OrderRecord>;
  onOpenOrders: () => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  isOpen,
  onClose,
  items,
  user,
  savedShipping,
  onSignIn,
  onUpdateQuantity,
  onRemoveItem,
  onSubmitOrder,
  onOpenOrders,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [emirate, setEmirate] = useState('القاهرة');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (savedShipping) {
      setFullName(savedShipping.fullName);
      setPhone(savedShipping.phone);
      setEmirate(savedShipping.emirate || 'القاهرة');
      setAddress(savedShipping.address);
    } else if (user?.displayName && !fullName) {
      setFullName(user.displayName);
    }
  }, [savedShipping, user]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && step === 'confirmed' && items.length > 0) {
      setStep('bag');
      setConfirmedOrder(null);
    }
  }, [isOpen, items.length]);

  if (!isOpen) return null;

  const subtotalAed = items.reduce((sum, item) => sum + item.priceAed * item.quantity, 0);
  const shippingAed =
    subtotalAed === 0 || subtotalAed >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : STANDARD_SHIPPING_EGP;
  const totalAed = subtotalAed + shippingAed;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - subtotalAed);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('يرجى تسجيل الدخول بحساب Google أولاً لتأكيد الطلب وحفظه في سجل طلباتك.');
      return;
    }

    if (fullName.trim().length < 2 || phone.trim().length < 7 || address.trim().length < 4) {
      setErrorMsg('يرجى التحقق من إدخال الاسم ورقم الهاتف والعنوان التفصيلي بشكل صحيح.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onSubmitOrder({
        shipping: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          emirate,
          address: address.trim(),
        },
        paymentMethod: 'cod',
      });
      setConfirmedOrder(created);
      setStep('confirmed');
    } catch {
      setErrorMsg('تعذر إتمام الطلب حالياً. يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="حقيبة التسوق"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#F5EFE8] h-full border-r border-[#D8C7B4] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 bg-white border-b border-[#D8C7B4] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#4A2C1D]" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-bold text-[#4A2C1D]">
              {step === 'bag' && 'حقيبة التسوق'}
              {step === 'checkout' && 'إتمام الطلب والشحن'}
              {step === 'confirmed' && 'تأكيد الطلب'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الحقيبة"
            className="w-10 h-10 flex items-center justify-center text-[#6F5343] hover:text-[#4A2C1D] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="bg-white border border-[#D8C7B4] p-6 space-y-4">
              <div className="flex items-center gap-3 text-[#4A2C1D]">
                <CheckCircle2 className="w-6 h-6 text-[#A6754B] shrink-0" strokeWidth={1.75} />
                <div>
                  <h3 className="font-display text-xl font-bold">
                    تم تأكيد طلبك بنجاح
                  </h3>
                  <p className="text-xs text-[#6F5343] tabular-nums">
                    رقم الطلب: {confirmedOrder.orderNumber}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#6F5343] leading-relaxed">
                شكراً لاختيارك دار هاجَر للعباية الإماراتية. دخل طلبك مرحلة المراجعة والتفصيل في مشغل الدار، وسيتواصل معك فريقنا لتأكيد موعد التسليم في {confirmedOrder.emirate}.
              </p>

              <div className="border-t border-[#D8C7B4] pt-4 space-y-2 text-xs text-[#6F5343]">
                <div className="flex justify-between">
                  <span>الإجمالي النهائي</span>
                  <span className="text-[#4A2C1D] font-semibold tabular-nums">
                    {confirmedOrder.totalAed.toLocaleString('en-US')} ج.م
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrders();
                  }}
                  className="w-full py-3 bg-[#4A2C1D] text-white text-sm font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
                >
                  متابعة حالة الطلب
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep('bag');
                    onClose();
                  }}
                  className="w-full py-2.5 border border-[#D8C7B4] bg-white text-[#4A2C1D] text-sm font-medium hover:border-[#4A2C1D] transition-colors cursor-pointer"
                >
                  متابعة التسوق
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#6F5343]/50" strokeWidth={1.25} />
              <div className="space-y-1">
                <p className="font-display text-xl text-[#4A2C1D]">حقيبتك فارغة حالياً</p>
                <p className="text-xs text-[#6F5343]">
                  اختاري عبايتك المفضلة وحددي الطول والقصة المناسبة لإضافتها هنا.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
              >
                استعراض المجموعة
              </button>
            </div>
          ) : step === 'bag' ? (
            <>
              <div className="bg-white border border-[#D8C7B4] px-4 py-3 text-xs text-[#6F5343]">
                {remainingForFreeShipping === 0 ? (
                  <span className="text-[#4A2C1D] font-medium">
                    طلبك مؤهل للشحن المجاني السريع داخل مصر.
                  </span>
                ) : (
                  <span>
                    أضيفي بمبلغ{' '}
                    <strong className="text-[#4A2C1D] tabular-nums">
                      {remainingForFreeShipping.toLocaleString('en-US')} ج.م
                    </strong>{' '}
                    للحصول على شحن مجاني داخل مصر.
                  </span>
                )}
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="bg-white border border-[#D8C7B4] p-4 flex gap-4 items-start"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.titleAr}
                      referrerPolicy="no-referrer"
                      className="w-20 aspect-[3/4] object-cover bg-[#EADFD3] shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#4A2C1D] leading-snug">
                          {item.titleAr}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`إزالة ${item.titleAr}`}
                          className="w-8 h-8 flex items-center justify-center text-[#6F5343] hover:text-red-700 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="text-xs text-[#6F5343] space-y-0.5">
                        <p className="tabular-nums">
                          الطول: {item.lengthInch} إنش · {item.cutStyle}
                        </p>
                        <p>{item.includeSheila ? 'مع شيلة متناسقة' : 'بدون شيلة'}</p>
                        {item.notes && <p className="text-[#A6754B] truncate">ملاحظة: {item.notes}</p>}
                      </div>

                      <div className="pt-2 flex items-center justify-between">
                        <div className="flex items-center border border-[#D8C7B4]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            aria-label="إنقاص الكمية"
                            className="w-9 h-9 flex items-center justify-center text-[#4A2C1D] hover:bg-[#EADFD3] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            aria-label="زيادة الكمية"
                            className="w-9 h-9 flex items-center justify-center text-[#4A2C1D] hover:bg-[#EADFD3] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#4A2C1D] tabular-nums">
                          {(item.priceAed * item.quantity).toLocaleString('en-US')} ج.م
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {!user && (
                <div className="bg-white border border-[#A6754B]/40 p-4 space-y-3">
                  <p className="text-xs text-[#4A2C1D] leading-relaxed">
                    لإتمام طلبك وحفظ تفاصيل الشحن ومتابعة مراحل التفصيل، يرجى تسجيل الدخول السريع عبر Google.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2.5 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
                  >
                    تسجيل الدخول عبر Google
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#D8C7B4] p-4 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="ship-name" className="block text-xs font-semibold text-[#4A2C1D]">
                    الاسم الكامل
                  </label>
                  <input
                    id="ship-name"
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="الاسم الثلاثي"
                    className="w-full px-3 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ship-phone" className="block text-xs font-semibold text-[#4A2C1D]">
                    رقم الموبايل للتوصيل
                  </label>
                  <input
                    id="ship-phone"
                    type="tel"
                    dir="ltr"
                    required
                    maxLength={24}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010 0000 0000"
                    className="w-full px-3 py-2.5 text-sm text-right bg-[#F5EFE8] border border-[#D8C7B4] tabular-nums focus:outline-none focus:border-[#4A2C1D]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ship-emirate" className="block text-xs font-semibold text-[#4A2C1D]">
                    المحافظة
                  </label>
                  <select
                    id="ship-emirate"
                    value={emirate}
                    onChange={(e) => setEmirate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                  >
                    {EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ship-address" className="block text-xs font-semibold text-[#4A2C1D]">
                    العنوان التفصيلي
                  </label>
                  <textarea
                    id="ship-address"
                    rows={2}
                    required
                    maxLength={240}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي / المركز، اسم الشارع، رقم العمارة والشقة"
                    className="w-full px-3 py-2.5 text-sm bg-[#F5EFE8] border border-[#D8C7B4] focus:outline-none focus:border-[#4A2C1D]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                  {errorMsg}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-6 bg-white border-t border-[#D8C7B4] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6F5343]">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums">{subtotalAed.toLocaleString('en-US')} ج.م</span>
              </div>
              <div className="flex justify-between text-[#6F5343]">
                <span>الشحن داخل مصر</span>
                <span className="tabular-nums">
                  {shippingAed === 0 ? 'مجاني' : `${shippingAed} ج.م`}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#4A2C1D] pt-2 border-t border-[#D8C7B4]">
                <span>الإجمالي</span>
                <span className="tabular-nums">{totalAed.toLocaleString('en-US')} ج.م</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 bg-[#4A2C1D] text-white text-sm font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
              >
                المتابعة لإتمام الطلب
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3.5 border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] cursor-pointer"
                >
                  العودة للحقيبة
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !user}
                  className={`flex-1 py-3.5 text-sm font-medium transition-colors cursor-pointer ${
                    submitting || !user
                      ? 'bg-[#EADFD3] text-[#6F5343] cursor-not-allowed'
                      : 'bg-[#4A2C1D] text-white hover:bg-[#5C3826]'
                  }`}
                >
                  {submitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
