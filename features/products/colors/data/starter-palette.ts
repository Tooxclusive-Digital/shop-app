import type { CreateColorPayload } from "../types/color.type";

/**
 * The curated starter palette, lifted from the storefront's
 * product-colors.ts map.
 *
 * These hexes were hand-tuned to read well at swatch size, which is a
 * design judgement most merchants would rather not make. Seeding them
 * means the picker is useful on day one instead of after an hour of
 * data entry — and a merchant who never touches it still gets good
 * swatches.
 *
 * The map's "Bodeaux" entry is deliberately absent: it is a typo that
 * had to be shipped as code to fix one merchant's storefront, and is
 * exactly the problem this feature removes.
 */
export const STARTER_PALETTE: CreateColorPayload[] = [
  { name: "Anthracite", hex: "#2F3437" },
  { name: "Sage", hex: "#A5B39E" },
  { name: "French Blue", hex: "#4A6FA5" },
  { name: "Sangria", hex: "#8B1E3F" },
  { name: "Bronze", hex: "#A97142" },
  { name: "Brown", hex: "#8B4513" },
  { name: "Apricot", hex: "#FBBA89" },
  { name: "SteelGrey", hex: "#7A7F85" },
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Ecru", hex: "#F5E9D3" },
  { name: "Oat", hex: "#DDD2B4" },
  { name: "Espresso", hex: "#4B3621" },
  { name: "Rose", hex: "#E7A1B0" },
  { name: "Bordeaux", hex: "#5C011A" },
  { name: "Eggplant", hex: "#3D033E" },
  { name: "Placid Blue", hex: "#8FBCE6" },
  { name: "Indigo Blue", hex: "#3F5185" },
  { name: "Navy Blue", hex: "#0A1D4D" },
  { name: "Mint", hex: "#B6E5C6" },
  { name: "Emerald", hex: "#009B77" },
  { name: "Stone", hex: "#A69C8C" },
  { name: "Copper", hex: "#B87333" },
  { name: "Hunter Green", hex: "#355E3B" },
  { name: "Blood Orange", hex: "#CB3A1D" },
  { name: "Mineral", hex: "#8FA8A8" },
  { name: "Asphalt", hex: "#2B2B2B" },
  { name: "Pewter", hex: "#8A8F93" },
  { name: "Taupe", hex: "#8B7E74" },
  { name: "Natural", hex: "#E6DCCF" },
  { name: "Sand", hex: "#D8CFC4" },
  { name: "Dusty Pink", hex: "#D8A7B1" },
  { name: "Grey", hex: "#9CA3AF" },
  { name: "Cream", hex: "#FFF1D6" },
  { name: "Beige", hex: "#D8C9AE" },
  { name: "Blue", hex: "#6E8CA0" },
  { name: "Blush", hex: "#E3C4C0" },
  { name: "Charcoal", hex: "#4A4A48" },
  { name: "Charcoal Grey", hex: "#4A4A48" },
  { name: "Ivory", hex: "#FFFFF0" },
  { name: "Olive", hex: "#708238" },
  { name: "Burgundy", hex: "#800020" },
  { name: "Terracotta", hex: "#C46B4A" },
  { name: "Mustard", hex: "#D9A441" },
  { name: "Lavender", hex: "#C7B8E8" },
  { name: "Teal", hex: "#2F7A7A" },
  { name: "Coral", hex: "#E8836B" },
  { name: "Gold", hex: "#C9A85C" },
  { name: "Silver", hex: "#C0C0C0" },
  { name: "Denim", hex: "#4A6D8C" },
  { name: "Khaki", hex: "#C3B091" },
  { name: "Rust", hex: "#B7410E" },
  { name: "Plum", hex: "#5B3256" },
  { name: "Slate", hex: "#5F6B75" },
  { name: "Default", hex: "#E5E7EB" }
];
