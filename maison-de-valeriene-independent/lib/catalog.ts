import type { Product } from "@/lib/types";

/**
 * Preview catalogue only. Prices, sizes and stock are deliberately unset because
 * the merchant has not supplied those commercial details yet. Production prices
 * must be entered in Supabase before a product can be purchased.
 */
export const previewProducts: Product[] = [
  {
    id: "preview-fortune-favours",
    slug: "fortune-favours-the-bold",
    title: "Fortune Favours the Bold",
    short_title: "Fortune Favours",
    subtitle: "A study in ambition",
    description:
      "Fortune favours those who dare. Inspired by classical sculpture and the timeless pursuit of ambition, this oversized black hoodie pairs a sculptural marble bust with red editorial typography and graphic striping. The front stays understated with a small MDV chest insignia.",
    collection_name: "Fate & Glory",
    hero_image: "/images/fortune-favours-back.png",
    gallery_images: [
      "/images/fortune-favours-front.png",
      "/images/fortune-favours-back.png",
    ],
    is_published: false,
    is_featured: true,
    variants: [],
  },
  {
    id: "preview-la-victoire",
    slug: "la-victoire",
    title: "La Victoire",
    short_title: "La Victoire",
    subtitle: "A study in victory",
    description:
      "A symbol of triumph. An expression of ambition. La Victoire draws inspiration from the Winged Victory of Samothrace, pairing monochromatic sculpture with architectural striping and red French typography on an oversized black silhouette.",
    collection_name: "Fate & Glory",
    hero_image: "/images/la-victoire-back.png",
    gallery_images: ["/images/la-victoire-back.png"],
    is_published: false,
    is_featured: true,
    variants: [],
  },
];
