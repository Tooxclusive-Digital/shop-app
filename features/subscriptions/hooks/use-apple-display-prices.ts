import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { fetchProducts, type ProductSubscription } from "expo-iap";
import type { SubscriptionPlan } from "../types/subscriptions.types";
import {
  BILLING_CYCLE_ORDER,
  appleProductIdForCycle,
} from "../config/billing-cycle";

/**
 * Apple's own subscription pricing auto-localizes per storefront — a
 * merchant in Nigeria and one in the UK see genuinely different, correctly
 * formatted prices for the same product, with no work needed on our side.
 * The backend only ever stores one NGN reference price, so on iOS we
 * fetch StoreKit's real localized displayPrice for whichever product IDs
 * are on screen and prefer that over the NGN number — the actual charge
 * always goes through Apple's price anyway, so showing anything else is
 * misleading.
 *
 * Keyed by Apple product ID (not plan/cycle) since that's what
 * expo-iap's fetchProducts() returns products keyed by.
 */
export function useAppleDisplayPrices(plans: SubscriptionPlan[]) {
  const [prices, setPrices] = useState<Record<string, string>>({});

  useEffect(() => {
    if (Platform.OS !== "ios" || plans.length === 0) return;

    const skus = Array.from(
      new Set(
        plans.flatMap((plan) =>
          BILLING_CYCLE_ORDER.map((cycle) => appleProductIdForCycle(plan, cycle)).filter(
            (id): id is string => !!id,
          ),
        ),
      ),
    );
    if (skus.length === 0) return;

    let cancelled = false;

    fetchProducts({ skus, type: "subs" })
      .then((result) => {
        if (cancelled || !result) return;
        const next: Record<string, string> = {};
        for (const product of result as ProductSubscription[]) {
          if (product.displayPrice) next[product.id] = product.displayPrice;
        }
        setPrices(next);
      })
      .catch(() => {
        // Leave prices empty — callers fall back to the NGN price, which
        // is still a real (if not storefront-accurate) number rather than
        // showing nothing.
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans.map((p) => p.id).join(",")]);

  return prices;
}
