import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LogOut, Package, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { AbayaProduct, OrderRecord, OrderStatus } from '../types/store';

interface AccountOrdersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  orders: OrderRecord[];
  adminOrders: OrderRecord[];
  products: AbayaProduct[];
  loadingOrders: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onAdminUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onAdminSeedCatalog: () => Promise<void>;
  onAdminToggleStock: (product: AbayaProduct, nextInStock: boolean) => Promise<void>;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'قيد المراجعة',
  tailoring: 'في المشغل للتفصيل',
  shipped: 'خرج للتوصيل',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export const AccountOrdersDrawer: React.FC<AccountOrdersDrawerProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  orders,
  adminOrders,
  products,
  loadingOrders,
  onSignIn,
  onSignOut,
  onCancelOrder,
  onAdminUpdateOrderStatus,
  onAdminSeedCatalog,
  onAdminToggleStock,
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'admin'>('orders');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState('');

  useEffect(() => {
    if (!isAdmin) setActiveTab('orders');
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSeed = async () => {
    setBusyId('seed');
    setSyncMsg('');
    try {
      await onAdminSeedCatalog();
      setSyncMsg('تمت مزامنة الكتالوج مع قاعدة البيانات بنجاح.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="حسابي وطلباتي"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#F5EFE8] h-full border-r border-[#D8C7B4] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-white border-b border-[#D8C7B4] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-[#4A2C1D]" strokeWidth={1.5} />
            <h2 className="font-display text-xl font-bold text-[#4A2C1D]">حسابي وطلباتي</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الطلبات"
            className="w-10 h-10 flex items-center justify-center text-[#6F5343] hover:text-[#4A2C1D] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!user ? (
            <div className="bg-white border border-[#D8C7B4] p-6 text-center space-y-4">
              <h3 className="font-display text-xl font-bold text-[#4A2C1D]">
                تسجيل الدخول لمتابعة طلباتك
              </h3>
              <p className="text-xs text-[#6F5343] leading-relaxed">
                سجّلي دخولك بحساب Google لاستعراض سجل طلباتك، حفظ قائمة المفضلة، وتسريع عملية الشحن.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-6 py-3 bg-[#4A2C1D] text-white text-xs font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
              >
                تسجيل الدخول عبر Google
              </button>
            </div>
          ) : (
            <>
              {/* Account Summary */}
              <div className="bg-white border border-[#D8C7B4] p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#4A2C1D] truncate">
                    {user.displayName || 'عميلة دار هاجَر'}
                  </p>
                  <p className="text-xs text-[#6F5343] truncate" dir="ltr">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3 py-2 border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>خروج</span>
                </button>
              </div>

              {isAdmin && (
                <div className="flex border border-[#D8C7B4] bg-white p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className={`flex-1 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'orders'
                        ? 'bg-[#4A2C1D] text-white'
                        : 'text-[#6F5343] hover:text-[#4A2C1D]'
                    }`}
                  >
                    طلباتي الشخصية
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      activeTab === 'admin'
                        ? 'bg-[#4A2C1D] text-white'
                        : 'text-[#6F5343] hover:text-[#4A2C1D]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>إدارة المتجر</span>
                  </button>
                </div>
              )}

              {activeTab === 'orders' ? (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-[#6F5343]">سجل الطلبات</h3>
                  {loadingOrders ? (
                    <div className="bg-white border border-[#D8C7B4] p-6 text-center text-xs text-[#6F5343]">
                      جاري تحميل الطلبات...
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="bg-white border border-[#D8C7B4] p-6 text-center text-xs text-[#6F5343]">
                      لا توجد طلبات مسجلة حتى الآن.
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-white border border-[#D8C7B4] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-[#D8C7B4] pb-2.5">
                          <div>
                            <p className="text-xs font-semibold text-[#4A2C1D] tabular-nums">
                              {order.orderNumber}
                            </p>
                            <p className="text-[11px] text-[#6F5343]">
                              {order.emirate}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-[#A6754B]">
                            {STATUS_LABELS[order.status]}
                          </span>
                        </div>

                        <ul className="space-y-1 text-xs text-[#6F5343]">
                          {order.items.map((it, idx) => (
                            <li key={`${it.productId}_${idx}`} className="flex justify-between">
                              <span>
                                {it.titleAr} (طول {it.lengthInch}) × {it.quantity}
                              </span>
                              <span className="tabular-nums text-[#4A2C1D]">
                                {(it.priceAed * it.quantity).toLocaleString('en-US')} ج.م
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-2 border-t border-[#D8C7B4] flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#4A2C1D] tabular-nums">
                            الإجمالي: {order.totalAed.toLocaleString('en-US')} ج.م
                          </span>
                          {order.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                setBusyId(order.id);
                                try {
                                  await onCancelOrder(order.id);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="text-xs text-red-700 hover:underline cursor-pointer"
                            >
                              {busyId === order.id ? 'جاري الإلغاء...' : 'إلغاء الطلب'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Admin Catalog Sync & Stock */}
                  <div className="bg-white border border-[#D8C7B4] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#4A2C1D]">إدارة المخزون والكتالوج</h3>
                      <button
                        type="button"
                        disabled={busyId === 'seed'}
                        onClick={handleSeed}
                        className="px-3 py-1.5 border border-[#D8C7B4] text-xs font-medium text-[#4A2C1D] hover:border-[#4A2C1D] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{busyId === 'seed' ? 'جاري المزامنة...' : 'مزامنة الكتالوج'}</span>
                      </button>
                    </div>
                    {syncMsg && <p className="text-xs text-[#A6754B]">{syncMsg}</p>}
                    <div className="divide-y divide-[#D8C7B4]">
                      {products.map((p) => (
                        <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#4A2C1D] truncate">{p.titleAr}</p>
                            <p className="text-[11px] text-[#6F5343] tabular-nums">
                              {p.priceAed.toLocaleString('en-US')} ج.م
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={async () => {
                              setBusyId(p.id);
                              try {
                                await onAdminToggleStock(p, !p.inStock);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className={`px-3 py-1.5 text-xs border whitespace-nowrap cursor-pointer ${
                              p.inStock
                                ? 'bg-[#F5EFE8] border-[#D8C7B4] text-[#4A2C1D]'
                                : 'bg-[#4A2C1D] border-[#4A2C1D] text-white'
                            }`}
                          >
                            {p.inStock ? 'متوفرة (إيقاف)' : 'غير متوفرة (تفعيل)'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Admin Orders Management */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-[#6F5343]">
                      جميع طلبات العملاء ({adminOrders.length})
                    </h3>
                    {adminOrders.length === 0 ? (
                      <div className="bg-white border border-[#D8C7B4] p-4 text-xs text-[#6F5343]">
                        لا توجد طلبات واردة حالياً.
                      </div>
                    ) : (
                      adminOrders.map((order) => (
                        <div
                          key={order.id}
                          className="bg-white border border-[#D8C7B4] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#4A2C1D] tabular-nums">
                              {order.orderNumber}
                            </span>
                            <span className="text-xs font-semibold text-[#4A2C1D] tabular-nums">
                              {order.totalAed.toLocaleString('en-US')} ج.م
                            </span>
                          </div>
                          <p className="text-xs text-[#6F5343]">
                            {order.customerName} · {order.emirate} ·{' '}
                            <span dir="ltr">{order.customerPhone}</span>
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D8C7B4]">
                            <span className="text-[11px] text-[#6F5343]">تحديث الحالة:</span>
                            <select
                              value={order.status}
                              disabled={busyId === order.id}
                              onChange={async (e) => {
                                const next = e.target.value as OrderStatus;
                                setBusyId(order.id);
                                try {
                                  await onAdminUpdateOrderStatus(order.id, next);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 text-xs bg-[#F5EFE8] border border-[#D8C7B4] text-[#4A2C1D]"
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
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
