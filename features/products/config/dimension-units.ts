/**
 * What a variant's length, width and height can be in, as admin's
 * dimension-units.ts (#222). Weight is always kg: shipping weight bands
 * are priced in it.
 */
export const DIMENSION_UNITS = [
  { value: "cm", label: "cm" },
  { value: "m", label: "m" },
  { value: "in", label: "in" },
  { value: "ft", label: "ft" },
] as const;

export type DimensionUnit = (typeof DIMENSION_UNITS)[number]["value"];

export const DEFAULT_DIMENSION_UNIT: DimensionUnit = "cm";

/** A unit from the API, or cm for anything else (sizes from before units). */
export function asDimensionUnit(value: unknown): DimensionUnit {
  return DIMENSION_UNITS.some((u) => u.value === value)
    ? (value as DimensionUnit)
    : DEFAULT_DIMENSION_UNIT;
}
