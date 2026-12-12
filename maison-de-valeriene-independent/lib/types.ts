export type ProductVariant = {
  id: string;
  size: string;
  price_paise: number | null;
  inventory_quantity: number;
  is_active: boolean;
  sku?: string | null;
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  short_title: string;
  subtitle: string;
  description: string;
  collection_name: string;
  hero_image: string;
  gallery_images: string[];
  is_published: boolean;
  is_featured: boolean;
  variants: ProductVariant[];
};

export type CartLine = {
  productId: string;
  slug: string;
  title: string;
  image: string;
  variantId: string;
  size: string;
  pricePaise: number;
  quantity: number;
};

export type ShippingAddress = {
  name: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  postalCode: string;
};
