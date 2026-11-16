import { useNavContext } from "@/features/more/hooks/use-nav-context";

/**
 * True when the whole business has a single location
 * (docs/simple-by-default). Its name then tells the merchant nothing, so
 * screens leave it out: the header, orders, New order, products, stock.
 * The location itself stays, under Store settings → Store locations; adding
 * a second one brings every name and picker back.
 *
 * False while the nav context loads, so names show rather than flash away
 * (the nav context's "undefined counts as show").
 */
export function useOneLocation(): boolean {
  const { data } = useNavContext();
  return data?.capabilities.hasMultipleLocations === false;
}
