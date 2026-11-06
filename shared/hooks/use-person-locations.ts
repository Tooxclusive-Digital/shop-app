import { useMemo } from "react";
import { useStoreScope } from "../providers/store-scope-provider";

/**
 * Narrows a screen's list of the active store's locations to the ones the
 * signed-in person works at (all of them with locations.all), and picks
 * where it should start: where they're working, else their home, else the
 * first. `showPicker` is false when there's nothing to choose. As admin's
 * usePersonLocations (#163); see docs/location-access/plan.md.
 *
 * For acting at a location: selling, placing an order from it, adjusting
 * or counting stock, a transfer's "from", restocking a return. Seeing
 * stock stays open to every location.
 */
export function usePersonLocations<T>(
  locations: T[],
  idOf: (location: T) => string,
) {
  const { allLocations, storeLocations, currentLocation, locationsLoading } =
    useStoreScope();

  // Until their locations have loaded, nothing is held back: an empty
  // picker would read as "nowhere", and the backend checks what's acted
  // on anyway.
  const unrestricted = allLocations || locationsLoading;

  const mine = useMemo(() => {
    if (unrestricted) return locations;
    const ids = new Set(storeLocations.map((l) => l.id));
    return locations.filter((l) => ids.has(idOf(l)));
    // idOf is a selector; callers pass an inline arrow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unrestricted, locations, storeLocations]);

  const has = (id: string | undefined | null) =>
    !!id && mine.some((l) => idOf(l) === id);
  const home = storeLocations.find((l) => l.isHome)?.id;

  const preferredId: string | null = has(currentLocation?.id)
    ? currentLocation!.id
    : has(home)
      ? home!
      : mine[0]
        ? idOf(mine[0])
        : null;

  return {
    /** The locations this person can act at here. */
    mine,
    preferredId,
    showPicker: mine.length > 1,
    loading: locationsLoading,
  };
}
