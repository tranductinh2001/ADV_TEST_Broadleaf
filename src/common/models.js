/**
 * Dữ liệu mẫu dựa theo chính ảnh chụp Broadleaf Heat Clinic & broadleafcommerce.com
 * trong báo cáo (Hoppin' Hot Sauce, Green Ghost, Hawt Like a Habanero Shirt).
 */

export const CATALOG_PRODUCTS = [
  {
    sku: 'HS-HHS-01',
    name: "Hoppin' Hot Sauce",
    category: 'Hot Sauces',
    price: 9.99,
    stock: 12,
    color: '#D9381E',
    shortCode: 'HOT',
  },
  {
    sku: 'HS-GG-02',
    name: 'Green Ghost',
    category: 'Hot Sauces',
    price: 11.99,
    stock: 10,
    color: '#2E8B57',
    shortCode: 'GHOST',
  },
  {
    sku: 'SH-HAB-03',
    name: "Hawt Like a Habanero Shirt (Men's)",
    category: 'Merchandise',
    price: 19.99,
    stock: 5,
    color: '#1D212D',
    shortCode: 'TEE',
  },
  {
    sku: 'BDL-GIFT-04',
    name: 'Broadleaf Fiery Gift Pack',
    category: 'Bundles',
    price: 29.99,
    stock: 4,
    color: '#03792B',
    shortCode: 'PACK',
  },
];

export const LOCALE_CURRENCY_MAP = {
  'en-US': { locale: 'en-US', currency: 'USD', label: 'English (USD)' },
  'vi-VN': { locale: 'vi-VN', currency: 'VND', label: 'Tiếng Việt (VND)' },
};

export function createInitialEnvironment(options = {}) {
  const {
    locale = 'en-US',
    shippingStrategy = 'standard',
    cartItems = [
      { sku: 'HS-HHS-01', name: "Hoppin' Hot Sauce", unitPrice: 9.99, qty: 1 },
      { sku: 'HS-GG-02', name: 'Green Ghost', unitPrice: 11.99, qty: 1 },
      { sku: 'SH-HAB-03', name: "Hawt Like a Habanero Shirt (Men's)", unitPrice: 19.99, qty: 1 },
    ],
  } = options;

  const ctxInfo = LOCALE_CURRENCY_MAP[locale] || LOCALE_CURRENCY_MAP['en-US'];
  const items = cartItems.map((i) => ({ ...i }));
  const subtotal = Number(items.reduce((s, i) => s + i.unitPrice * i.qty, 0).toFixed(2));

  return {
    order: {
      id: 'ORD-BLC-2026',
      status: 'IN_PROGRESS',
      items,
      subtotal,
      shippingFee: 0,
      discountAmount: 0,
      taxAmount: 0,
      total: 0,
      fulfillmentGroups: [],
      giftNote: null,
      flashSaleNote: null,
      loyaltyPointsEarned: 0,
    },
    externalState: {
      customerWalletBalance: 100.0,
      paymentStatus: 'UNPAID',
      paymentTxId: null,
      taxStatus: 'UNCOMMITTED',
      inventory: Object.fromEntries(CATALOG_PRODUCTS.map((p) => [p.sku, p.stock])),
      notificationsSent: [],
    },
    requestContext: {
      locale: ctxInfo.locale,
      currency: ctxInfo.currency,
      previousLocale: 'en-US',
      previousCurrency: 'USD',
    },
    shippingStrategy,
  };
}
