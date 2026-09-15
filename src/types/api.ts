/**
 * Hand-mirrored from versaCollections-be. The three projects are separate
 * repositories, so there is no shared package — when a backend DTO changes,
 * change it here too.
 *
 * All money fields are integer minor units (paisa).
 */

export type Role = "customer" | "admin";
export type ProductStatus = "draft" | "published" | "archived";
export type StitchType = "stitched" | "semi-stitched" | "unstitched" | "not-applicable";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";
export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postalCode: string;
  country: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  addresses: Address[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  heroImage: string;
  heroImagePublicId?: string;
  sortOrder: number;
  /**
   * Id of the collection this sits under, or null when it is top level.
   * Collections nest exactly two deep, so a category with a parent can never
   * itself be one.
   */
  parent: string | null;
  /**
   * Whether this category is shown on the public storefront. Admin screens
   * always list every category regardless of this flag, so a collection can
   * be stocked with products before it's switched on.
   */
  isActive: boolean;
}

/** A top-level collection with its subcategories — `GET /categories/tree`. */
export interface CategoryNode extends Category {
  children: Category[];
}

export interface ProductImage {
  url: string;
  alt: string;
  /** Cloudinary public id — the API needs it to move or delete the asset. */
  publicId?: string;
}

export interface ProductColor {
  name: string;
  /** `#rrggbb`, rendered as the swatch on the storefront. */
  hex: string;
}

/** One row of the size guide. Measurements are free text, never arithmetic. */
export interface SizeChartRow {
  size: string;
  chest: string;
  waist: string;
  length: string;
  sleeve: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  story: string;
  price: number;
  compareAtPrice: number | null;
  currency: string;
  images: ProductImage[];
  /** Populated by the API, so this is the full document rather than an id. */
  category: Category;
  /** Editorial line — the seasonal name a piece belongs to, e.g. "Sahar". */
  line: string;
  materials: string[];
  sizes: string[];
  colors: ProductColor[];
  /** Cloth used, e.g. "Lawn", "Chiffon", "Khaddar". */
  fabric: string;
  stitchType: StitchType;
  sizeChart: SizeChartRow[];
  stock: number;
  isFeatured: boolean;
  isExclusive: boolean;
  tags: string[];
  status: ProductStatus;
  /** Denormalized from approved reviews — 0 when there are none yet. */
  ratingAverage: number;
  ratingCount: number;
}

/** One customer's rating and comment on a product, pending moderation. */
export interface Review {
  id: string;
  product: string | { id: string; name: string; slug: string };
  reviewerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  size: string | null;
  lineTotal: number;
  available: number;
}

export interface Cart {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  currency: string;
}

export interface OrderItem {
  product: string;
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  size: string | null;
  lineTotal: number;
}

export interface ShippingAddress {
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  email: string;
  phone: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  /** Garments only — collected cash on delivery. */
  subtotal: number;
  /** The delivery charge, paid in advance before the order is confirmed. */
  shipping: number;
  total: number;
  currency: string;
  status: OrderStatus;
  note: string;
  /** Set by an admin once the advance delivery-charge transfer is reconciled. */
  deliveryPaid: boolean;
  deliveryPaidAt: string | null;
  paymentReference: string;
  /** Captured when the order is marked shipped, and quoted in the email. */
  courier: string;
  trackingNumber: string;
  /** Only successful sends are recorded, so a gap here is a real gap. */
  emails: SentEmail[];
  createdAt: string;
}

export type OrderEmailKind =
  | "placed"
  | "payment-received"
  | "payment-reminder"
  | "confirmed"
  | "dispatched"
  | "delivered";

export interface SentEmail {
  kind: OrderEmailKind;
  sentAt: string;
  to: string;
}

export interface WalletAccount {
  enabled: boolean;
  accountTitle: string;
  number: string;
}

export interface BankAccount {
  enabled: boolean;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
}

export type HeroSlideKind = "image" | "video";

/** One frame of the landing hero. */
export interface HeroSlide {
  kind: HeroSlideKind;
  url: string;
  alt: string;
  publicId?: string;
}

export interface HeroContent {
  eyebrow: string;
  /** Newline separated — each line renders as its own line on the site. */
  heading: string;
  /** 0–100, how dark the scrim over the media is. */
  overlayOpacity: number;
  /** Seconds an image holds. Videos ignore this and play to the end. */
  slideSeconds: number;
  slides: HeroSlide[];
}

export type EditorialLayout = "full-bleed" | "image-left" | "image-right";

/** One of the editorial bands down the landing page. */
export interface EditorialBlock {
  layout: EditorialLayout;
  imageUrl: string;
  imagePublicId?: string;
  imageAlt: string;
  eyebrow: string;
  heading: string;
  /** Ignored by the full-bleed layout, which has no room for body copy. */
  body: string;
  linkLabel: string;
  linkHref: string;
}

/** The landing page's words: the scrolling band and the two grid headings. */
export interface HomeSections {
  /** Lines of the scrolling band under the hero. Empty hides the band. */
  marquee: string[];
  featuredTitle: string;
  featuredLinkLabel: string;
  newestTitle: string;
  newestLinkLabel: string;
}

/** The store settings singleton — `GET /settings/all`, admin only. */
export interface Settings {
  id: string;
  /** Delivery charge in minor units (paisa). Flat, applied to every order. */
  deliveryCharge: number;
  paymentInstructions: string;
  whatsappNumber: string;
  easypaisa: WalletAccount;
  jazzcash: WalletAccount;
  bank: BankAccount;
  hero: HeroContent;
  /** Empty means the storefront shows its built-in blocks. */
  editorial: EditorialBlock[];
  home: HomeSections;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
