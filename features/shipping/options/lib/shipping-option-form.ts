import { NIGERIA_STATES } from "@/shared/constants/nigeria-states";
import type {
  ShippingOption,
  ShippingOptionInput,
  ShippingPricingMode,
} from "../hooks/use-shipping-options";

/** The API accepts at most 20 bands, the "heavier" band included. */
export const MAX_WEIGHT_BANDS = 20;

export type Band = { maxKg: string; amount: string };

export type OptionFormValues = {
  name: string;
  regions: string[];
  pricingMode: ShippingPricingMode;
  price: string;
  bands: Band[];
  hasHeavierBand: boolean;
  heavierAmount: string;
  freeShippingEnabled: boolean;
  freeShippingThreshold: string;
  isActive: boolean;
};

export const EMPTY_BAND: Band = { maxKg: "", amount: "" };

export function emptyFormValues(): OptionFormValues {
  return {
    name: "",
    regions: [],
    pricingMode: "flat",
    price: "",
    // Pre-seeded so choosing By weight shows a band to fill straight away.
    bands: [EMPTY_BAND],
    hasHeavierBand: true,
    heavierAmount: "",
    freeShippingEnabled: false,
    freeShippingThreshold: "",
    isActive: true,
  };
}

const plainNumber = (v: string | number) => String(Number(v));

/** A saved option as form values, as admin's toFormValues. */
export function toFormValues(opt: ShippingOption): OptionFormValues {
  const tiers = opt.weightTiers ?? [];
  const capped = tiers
    .filter((t) => t.maxWeightGrams != null)
    .sort((a, b) => a.maxWeightGrams! - b.maxWeightGrams!);
  const heavier = tiers.find((t) => t.maxWeightGrams == null);
  const threshold =
    opt.freeShippingThreshold != null ? Number(opt.freeShippingThreshold) : 0;
  return {
    name: opt.name,
    regions: opt.states ?? [],
    pricingMode: opt.pricingMode ?? "flat",
    price: plainNumber(opt.price ?? 0),
    bands:
      tiers.length === 0
        ? [EMPTY_BAND]
        : capped.map((t) => ({
            maxKg: String(t.maxWeightGrams! / 1000),
            amount: plainNumber(t.amount),
          })),
    hasHeavierBand: tiers.length === 0 || !!heavier,
    heavierAmount: heavier ? plainNumber(heavier.amount) : "",
    freeShippingEnabled: threshold > 0,
    freeShippingThreshold: threshold > 0 ? String(threshold) : "",
    isActive: opt.isActive,
  };
}

const isAmount = (v: string) =>
  v.trim() !== "" && !isNaN(Number(v)) && Number(v) >= 0;

/** The first thing wrong with the form, in admin's words, or null. */
export function validate(v: OptionFormValues): string | null {
  if (!v.name.trim()) return "Enter a name";
  if (v.pricingMode === "flat") {
    if (!isAmount(v.price)) return "Enter a delivery fee of 0 or more";
  } else {
    if (v.bands.length === 0 && !v.hasHeavierBand) {
      return "Add at least one weight band";
    }
    const seen = new Set<number>();
    for (let i = 0; i < v.bands.length; i++) {
      const b = v.bands[i];
      const grams = Math.round(Number(b.maxKg) * 1000);
      if (b.maxKg.trim() === "" || isNaN(grams) || grams <= 0) {
        return `Band ${i + 1}: enter a weight above 0`;
      }
      if (seen.has(grams)) return `Band ${i + 1}: another band uses this weight`;
      seen.add(grams);
      if (!isAmount(b.amount)) return `Band ${i + 1}: enter a fee of 0 or more`;
    }
    if (v.hasHeavierBand && !isAmount(v.heavierAmount)) {
      return "Enter a fee for heavier orders, 0 or more";
    }
    if (v.bands.length + (v.hasHeavierBand ? 1 : 0) > MAX_WEIGHT_BANDS) {
      return `A shipping option can have at most ${MAX_WEIGHT_BANDS} weight bands`;
    }
  }
  if (v.freeShippingEnabled) {
    const n = Number(v.freeShippingThreshold);
    if (v.freeShippingThreshold.trim() === "" || isNaN(n) || n <= 0) {
      return "Enter the order amount for free delivery, above 0";
    }
  }
  return null;
}

/** The store's home country from its currency (NGN → NG), as admin. */
export function homeCountryFromCurrency(currency?: string | null) {
  const code = currency?.slice(0, 2).toUpperCase();
  return code && code.length === 2 ? code : null;
}

const NG_STATES = new Set(NIGERIA_STATES.map((s) => s.toLowerCase()));

/**
 * The option's country, as admin works it out: one country when every
 * region is in that country's list, else none (coverage then goes by
 * region name alone). The app only bundles Nigeria's states, so typed
 * regions elsewhere save none, as admin's typed-in regions do. An option
 * that already had a country keeps it.
 */
export function countryFor(
  regions: string[],
  savedCountryCode: string | null | undefined,
  homeCountry: string | null,
): string | null {
  if (savedCountryCode) return savedCountryCode;
  if (regions.length === 0 || homeCountry !== "NG") return null;
  return regions.every((r) => NG_STATES.has(r.trim().toLowerCase()))
    ? "NG"
    : null;
}

/** Form values as what the API takes, as admin's toShippingOptionInput. */
export function toInput(
  v: OptionFormValues,
  countryCode: string | null,
): ShippingOptionInput {
  return {
    name: v.name.trim(),
    countryCode,
    states: [...new Set(v.regions.map((r) => r.trim()).filter(Boolean))],
    // In weight mode the flat fee is kept as-is, so switching back
    // restores it.
    price: Number(v.price) || 0,
    pricingMode: v.pricingMode,
    // Flat mode leaves stored bands alone for the same reason.
    weightTiers:
      v.pricingMode === "weight"
        ? [
            ...v.bands.map((b) => ({
              maxWeightKg: Number(b.maxKg),
              amount: Number(b.amount),
            })),
            ...(v.hasHeavierBand
              ? [{ maxWeightKg: null, amount: Number(v.heavierAmount) }]
              : []),
          ]
        : undefined,
    freeShippingThreshold: v.freeShippingEnabled
      ? Number(v.freeShippingThreshold)
      : null,
    isActive: v.isActive,
  };
}

/** The fee as a list shows it: the flat fee, or the range of the
 * weight bands, as admin's shippingFeeLabel. */
export function shippingFeeLabel(
  opt: ShippingOption,
  money: (value: unknown) => string,
): string {
  if (opt.pricingMode !== "weight") return money(opt.price);
  const amounts = (opt.weightTiers ?? []).map((t) => Number(t.amount));
  if (amounts.length === 0) return "By weight";
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  return min === max ? money(min) : `${money(min)} – ${money(max)}`;
}
