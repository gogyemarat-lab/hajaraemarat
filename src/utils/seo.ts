import { getFinalPriceAed } from '../services/storeService';
import { AbayaProduct } from '../types/store';

const DEFAULT_TITLE = 'هاجَر للعباية الإماراتية | عبايات خليجية فاخرة في مصر';
const DEFAULT_DESC =
  'تسوّقي أرقى العبايات الإماراتية والخليجية بتفصيل يدوي حسب الطول من الندى الكوري والكريب الياباني مع شحن سريع لجميع محافظات مصر.';
const DEFAULT_IMAGE = '/src/assets/images/hero_emirati_abaya_1797420346582.jpg';

function toAbsoluteUrl(urlOrPath: string): string {
  if (typeof window === 'undefined') return urlOrPath;
  if (!urlOrPath) return window.location.origin + DEFAULT_IMAGE;
  if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://') || urlOrPath.startsWith('data:')) {
    return urlOrPath;
  }
  const normalized = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${window.location.origin}${normalized}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);

  let alt = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="ar-EG"]');
  if (!alt) {
    alt = document.createElement('link');
    alt.setAttribute('rel', 'alternate');
    alt.setAttribute('hreflang', 'ar-EG');
    document.head.appendChild(alt);
  }
  alt.setAttribute('href', href);
}

function upsertDynamicJsonLd(payload: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  const id = 'dynamic-store-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function getAbayaShareUrl(productId: string): string {
  if (typeof window === 'undefined') return `/?abaya=${encodeURIComponent(productId)}`;
  return `${window.location.origin}${window.location.pathname}?abaya=${encodeURIComponent(productId)}`;
}

export function buildSocialShareCaption(product: AbayaProduct, whatsappNumber?: string): string {
  const disc = Math.min(90, Math.max(0, Number(product.discountPercent || 0)));
  const finalPrice = getFinalPriceAed(product.priceAed, disc);
  const priceLine =
    disc > 0
      ? `✨ السعر بعد خصم ${disc}%: ${finalPrice.toLocaleString('en-US')} ج.م (بدلاً من ${product.priceAed.toLocaleString('en-US')} ج.م)`
      : `✨ السعر: ${finalPrice.toLocaleString('en-US')} ج.م`;

  const contactLine = whatsappNumber?.trim()
    ? `📲 للطلب والاستفسار واتساب: ${whatsappNumber.trim()}`
    : '';

  const shareUrl = getAbayaShareUrl(product.id);

  return [
    `🤎 ${product.titleAr} — دار هاجَر للعباية الإماراتية`,
    product.subtitleAr,
    `🧵 القماش: ${product.fabricAr}`,
    `📏 تفصيل حسب الطول (50 - 60 إنش) + شيلة متناسقة مجاناً`,
    priceLine,
    `🚚 شحن سريع لجميع محافظات مصر`,
    contactLine,
    `🔗 رابط الطلب المباشر: ${shareUrl}`,
    '',
    '#هاجر_للعباية_الإماراتية #عبايات_اماراتية #عبايات_خليجية #عبايات_مصر #عبايات_فخمة #عباية_بشت #عباية_كلوش',
  ]
    .filter(Boolean)
    .join('\n');
}

export function syncStorefrontSeo(params: {
  activeAbaya: AbayaProduct | null;
  products: AbayaProduct[];
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const { activeAbaya, products } = params;
  const origin = window.location.origin;

  if (activeAbaya) {
    const disc = Math.min(90, Math.max(0, Number(activeAbaya.discountPercent || 0)));
    const finalPrice = getFinalPriceAed(activeAbaya.priceAed, disc);
    const pageUrl = getAbayaShareUrl(activeAbaya.id);
    const title = `${activeAbaya.titleAr} | هاجَر للعباية الإماراتية`;
    const description = `${activeAbaya.subtitleAr} — ${activeAbaya.fabricAr}. بسعر ${finalPrice.toLocaleString('en-US')} ج.م بتفصيل يدوي حسب الطول وشحن لجميع محافظات مصر.`.slice(
      0,
      160
    );
    const shareImg = activeAbaya.imageUrl.startsWith('data:')
      ? toAbsoluteUrl(DEFAULT_IMAGE)
      : toAbsoluteUrl(activeAbaya.imageUrl);

    document.title = title;
    upsertCanonical(pageUrl);
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:type', 'product');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', pageUrl);
    upsertMeta('property', 'og:image', shareImg);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', shareImg);

    const galleryUrls = [activeAbaya.imageUrl, ...(activeAbaya.images || [])]
      .filter((img) => img && !img.startsWith('data:'))
      .map(toAbsoluteUrl);

    upsertDynamicJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Product',
          name: activeAbaya.titleAr,
          description: activeAbaya.craftNoteAr || activeAbaya.subtitleAr,
          sku: activeAbaya.id,
          category: activeAbaya.categoryLabelAr,
          material: activeAbaya.fabricAr,
          image: galleryUrls.length > 0 ? galleryUrls : [toAbsoluteUrl(DEFAULT_IMAGE)],
          brand: {
            '@type': 'Brand',
            name: 'هاجَر للعباية الإماراتية',
          },
          offers: {
            '@type': 'Offer',
            url: pageUrl,
            priceCurrency: 'EGP',
            price: finalPrice,
            availability: activeAbaya.inStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: {
              '@type': 'Organization',
              name: 'هاجَر للعباية الإماراتية',
            },
            shippingDetails: {
              '@type': 'OfferShippingDetails',
              shippingDestination: {
                '@type': 'DefinedRegion',
                addressCountry: 'EG',
              },
            },
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'الرئيسية',
              item: `${origin}${window.location.pathname}`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: activeAbaya.categoryLabelAr,
              item: `${origin}${window.location.pathname}#collection`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: activeAbaya.titleAr,
              item: pageUrl,
            },
          ],
        },
      ],
    });
    return;
  }

  // Storefront Home SEO & Product ItemList Graph
  const homeUrl = `${origin}${window.location.pathname}`;
  const heroAbs = toAbsoluteUrl(DEFAULT_IMAGE);

  document.title = DEFAULT_TITLE;
  upsertCanonical(homeUrl);
  upsertMeta('name', 'description', DEFAULT_DESC);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', DEFAULT_TITLE);
  upsertMeta('property', 'og:description', DEFAULT_DESC);
  upsertMeta('property', 'og:url', homeUrl);
  upsertMeta('property', 'og:image', heroAbs);
  upsertMeta('name', 'twitter:title', DEFAULT_TITLE);
  upsertMeta('name', 'twitter:description', DEFAULT_DESC);
  upsertMeta('name', 'twitter:image', heroAbs);

  upsertDynamicJsonLd({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'تشكيلة هاجَر للعباية الإماراتية في مصر',
    numberOfItems: products.length,
    itemListElement: products.slice(0, 30).map((p, index) => {
      const finalPrice = getFinalPriceAed(p.priceAed, p.discountPercent);
      const productUrl = getAbayaShareUrl(p.id);
      const imgUrl = p.imageUrl.startsWith('data:') ? heroAbs : toAbsoluteUrl(p.imageUrl);
      return {
        '@type': 'ListItem',
        position: index + 1,
        url: productUrl,
        item: {
          '@type': 'Product',
          name: p.titleAr,
          description: p.subtitleAr,
          sku: p.id,
          category: p.categoryLabelAr,
          material: p.fabricAr,
          image: imgUrl,
          brand: {
            '@type': 'Brand',
            name: 'هاجَر للعباية الإماراتية',
          },
          offers: {
            '@type': 'Offer',
            url: productUrl,
            priceCurrency: 'EGP',
            price: finalPrice,
            availability: p.inStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          },
        },
      };
    }),
  });
}
