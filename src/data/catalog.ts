import { AbayaProduct } from '../types/store';

export const HERO_CAMPAIGN_IMAGE = '/src/assets/images/hero_emirati_abaya_1797420346582.jpg';

export const INITIAL_ABAYAS: AbayaProduct[] = [
  {
    id: 'bisht-alain',
    titleAr: 'عباية بشت العين الحريرية',
    subtitleAr: 'قصة بشت إماراتية منسدلة بتطريز الزري الذهبي العتيق',
    category: 'bisht',
    categoryLabelAr: 'عبايات بشت',
    fabricAr: 'ندى كوري أصلي مع كريب ياباني',
    craftNoteAr:
      'مصممة بيد حرفيي الدار من قماش الندى الكوري المطفأ المقاوم للتجعد، مع تطريز زري ذهبي يدوي يمتد بانسيابية على الياقة والأكمام والحافة السفلية، وتُرفق مع شيلة شيفون حريرية متناغمة.',
    priceAed: 2450,
    imageUrl: '/src/assets/images/abaya_bisht_alain_1797420345956.jpg',
    inStock: true,
    isPublished: true,
    isFeatured: true,
    sortOrder: 1,
    statusTagAr: 'إصدار الدار',
  },
  {
    id: 'cloche-sadu',
    titleAr: 'عباية كلوش السدو الملكي',
    subtitleAr: 'قصة كلوش محبوكة بنقش السدو التراثي البرونزي',
    category: 'cloche',
    categoryLabelAr: 'عبايات كلوش',
    fabricAr: 'كريب ملكي فاخر متوسط السماكة',
    craftNoteAr:
      'تستلهم هذه القطعة هندسة السدو الإماراتي الأصيل بخيوط البرونز والأونيكس الأسود على الياقة الواقفة والأكمام. تمنح قصة الكلوش اتزاناً وأناقة عملية للمناسبات والخروج اليومي الراقي.',
    priceAed: 2850,
    imageUrl: '/src/assets/images/abaya_cloche_sadu_1797420347776.jpg',
    inStock: true,
    isPublished: true,
    isFeatured: true,
    sortOrder: 2,
    statusTagAr: 'حياكة يدوية',
  },
  {
    id: 'linen-liwa',
    titleAr: 'عباية ليوا الكتانية الصيفية',
    subtitleAr: 'كتان رملي مسامي بلمسات حريرية بلون القهوة العربية',
    category: 'summer',
    categoryLabelAr: 'عبايات صيفية',
    fabricAr: 'كتان طبيعي ناعم مع حواف حريرية',
    craftNoteAr:
      'مخصصة لأجواء الصيف الدافئة؛ نسيج كتان طبيعي خفيف يسمح بمرور الهواء مع ياقة وحواف محددة بحرير الساتان البني الداكن وشيلة شيفون خفيفة بلون الرمال الذهبية.',
    priceAed: 1950,
    imageUrl: '/src/assets/images/abaya_linen_liwa_1797420347190.jpg',
    inStock: true,
    isPublished: true,
    isFeatured: true,
    sortOrder: 3,
    statusTagAr: 'موسم الصيف',
  },
  {
    id: 'velvet-dubai',
    titleAr: 'عباية سهرة دبي المخملية',
    subtitleAr: 'مخمل حريري أسود بأكمام أورجانزا مكسّرة وشك لؤلؤي',
    category: 'evening',
    categoryLabelAr: 'عبايات سهرات',
    fabricAr: 'مخمل حريري فاخر وأورجانزا مكسّرة',
    craftNoteAr:
      'تحفة مسائية فاخرة تجمع بين عمق المخمل الأسود وخفة أكمام الأورجانزا المكسّرة يدوياً، وتنتهي بأساور مشكوكة باللؤلؤ الطبيعي والخرز الذهبي الهادئ.',
    priceAed: 3400,
    imageUrl: '/src/assets/images/abaya_velvet_dubai_1797420348515.jpg',
    inStock: true,
    isPublished: true,
    isFeatured: false,
    sortOrder: 4,
    statusTagAr: 'إصدار محدود',
  },
  {
    id: 'kimono-jumeirah',
    titleAr: 'عباية كيمونو جميرا المطرّزة',
    subtitleAr: 'حرير ندى لامع بطيات هندسية وحبيبات كريستال سوداء',
    category: 'kimono',
    categoryLabelAr: 'عبايات كيمونو',
    fabricAr: 'حرير ندى لامع بدرجة الفحم الداكن',
    craftNoteAr:
      'تصميم عصري بأكمام كيمونو واسعة تتخللها طيات بليسيه دقيقة على امتداد الذراع مع خط كريستال أسود هادئ يمنح بريقاً خفياً تحت الإضاءة المسائية.',
    priceAed: 2650,
    imageUrl: '/src/assets/images/abaya_kimono_jumeirah_1797420348967.jpg',
    inStock: true,
    isPublished: true,
    isFeatured: false,
    sortOrder: 5,
    statusTagAr: 'الأكثر طلباً',
  },
];

export const DEFAULT_CATEGORIES: { id: string; labelAr: string; sortOrder: number }[] = [
  { id: 'bisht', labelAr: 'عبايات بشت', sortOrder: 1 },
  { id: 'cloche', labelAr: 'عبايات كلوش', sortOrder: 2 },
  { id: 'kimono', labelAr: 'عبايات كيمونو', sortOrder: 3 },
  { id: 'summer', labelAr: 'عبايات صيفية', sortOrder: 4 },
  { id: 'evening', labelAr: 'عبايات سهرات', sortOrder: 5 },
];

export const CATEGORY_FILTERS: { id: 'all' | AbayaProduct['category']; labelAr: string }[] = [
  { id: 'all', labelAr: 'الكل' },
  ...DEFAULT_CATEGORIES.map((c) => ({ id: c.id, labelAr: c.labelAr })),
];

export const EGYPT_GOVERNORATES: string[] = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'القليوبية',
  'المنوفية',
  'الغربية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مطروح',
  'الوادي الجديد',
  'شمال سيناء',
  'جنوب سيناء',
];

export const LENGTH_OPTIONS: ('50' | '52' | '54' | '56' | '58' | '60')[] = [
  '50',
  '52',
  '54',
  '56',
  '58',
  '60',
];

export const CUT_STYLES: ('مقفلة بطقطق' | 'مفتوحة بالكامل' | 'بشت واسعة')[] = [
  'مقفلة بطقطق',
  'مفتوحة بالكامل',
  'بشت واسعة',
];

export const ADMIN_EMAIL = 'gogyemarat@gmail.com';
export const DEVELOPER_WHATSAPP = '01021838479';
export const FREE_SHIPPING_THRESHOLD_EGP = 2500;
export const STANDARD_SHIPPING_EGP = 85;

export function toWhatsAppHref(rawPhone: string, text?: string): string {
  const digits = rawPhone.replace(/[^0-9]/g, '');
  let intl = digits;
  if (digits.startsWith('01') && digits.length === 11) {
    intl = `20${digits.slice(1)}`;
  } else if (digits.startsWith('00')) {
    intl = digits.slice(2);
  }
  const base = `https://wa.me/${intl}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
