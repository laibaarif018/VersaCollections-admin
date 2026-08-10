/**
 * Hand-mirrored from versaCollections-be. The three projects are separate
 * repositories, so there is no shared package — when a backend DTO changes,
 * change it here too.
 *
 * All money fields are integer minor units (cents).
 */

export type Role = "customer" | "admin";
export type MembershipTier = "none" | "atelier" | "maison" | "prive";
export type ProductStatus = "draft" | "published" | "archived";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";
export type ApplicationStatus = "pending" | "approved" | "declined";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  membershipTier: MembershipTier;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  heroImage: string;
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  alt: string;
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
  /** Editorial line — "Nocturne", "Meridian", "Solstice", "Archive". */
  line: string;
  materials: string[];
  sizes: string[];
  stock: number;
  isFeatured: boolean;
  isExclusive: boolean;
  membershipOnly: boolean;
  tags: string[];
  status: ProductStatus;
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
  membershipOnly: boolean;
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
  subtotal: number;
  shipping: number;
  total: number;
  currency: string;
  status: OrderStatus;
  note: string;
  createdAt: string;
}

export interface MembershipTierDefinition {
  tier: Exclude<MembershipTier, "none">;
  name: string;
  tagline: string;
  dues: number | null;
  benefits: string[];
  highlighted: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
