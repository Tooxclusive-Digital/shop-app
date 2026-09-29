import { useEffect, useState } from "react";
import { Platform } from "react-native";
import {
  fetchProducts,
  type ProductSubscriptionAndroid,
} from "expo-iap";
import type { SubscriptionPlan } from "../types/subscriptions.types";

/**
 * Mirrors use-apple-display-prices.ts's reasoning exactly — Play's own
 * subscription pricing auto-localizes per storefront, so this prefers
 * that over the backend's single NGN reference price.
 *
 * Keyed by "productId:basePlanId", not base plan ID alone — Play's base
 * plan IDs are only unique WITHIN one product (Starter, Growth, and Pro
 * all reuse "monthly"/"semiannual"/"annual" as their base plan IDs), so
 * keying by base plan ID alone collapses every tier's price onto
 * whichever product's offer was processed last. See
 * googleBasePlanIdForCycle in billing-cycle.ts and
 * GoogleIapService.getByGoogleProductId on the backend for the same
 * (productId, basePlanId) pairing.
 */
export function googleDisplayPriceKey(
  productId: string,
  basePlanId: string,
): string {
  return `${productId}:${basePlanId}`;
}
export function useGoogleDisplayPrices(plans: SubscriptionPlan[]) {
  const [prices, setPrices] = useState<Record<string, string>>({});

  useEffect(() => {
    if (Platform.OS !== "android" || plans.length === 0) return;

    const skus = Array.from(
      new Set(
        plans
          .map((plan) => plan.googleProductId)
          .filter((id): id is string => !!id),
      ),
    );
    if (skus.length === 0) return;

    let cancelled = false;

    // fetchProducts() has no dependency on or awareness of whether
    // useIAP()'s own initConnection() (in the sibling purchase hooks)
    // has finished — that's a separate async effect with no ordering
    // guarantee relative to this one. Play Billing's native connection
    // genuinely isn't ready immediately on mount, so a first attempt can
    // legitimately fail/return empty before it's up; retrying a few
    // times with backoff rides out that window instead of permanently
    // falling back to the NGN price for the rest of the screen's life.
    const attempt = async (retriesLeft: number): Promise<void> => {
      try {
        const result = await fetchProducts({ skus, type: "subs" });
        if (cancelled || !result || result.length === 0) {
          if (!cancelled && result?.length === 0 && retriesLeft > 0) {
            await new Promise((r) => setTimeout(r, 1000));
            if (!cancelled) return attempt(retriesLeft - 1);
          }
          return;
        }
        const next: Record<string, string> = {};
        for (const product of result as ProductSubscriptionAndroid[]) {
          if (product.platform !== "android") continue;
          for (const offer of product.subscriptionOffers) {
            if (offer.basePlanIdAndroid && offer.displayPrice) {
              next[googleDisplayPriceKey(product.id, offer.basePlanIdAndroid)] =
                offer.displayPrice;
            }
          }
        }
        setPrices(next);
      } catch (e) {
        if (cancelled) return;
        if (retriesLeft > 0) {
          await new Promise((r) => setTimeout(r, 1000));
          if (!cancelled) return attempt(retriesLeft - 1);
        }
        // Out of retries — leave prices empty, callers fall back to the
        // NGN price. Logged (not swallowed) so a persistent failure is
        // actually visible instead of silently looking like "sometimes
        // it just doesn't work."
        console.warn("[useGoogleDisplayPrices] fetchProducts failed:", e);
      }
    };

    attempt(3);

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans.map((p) => p.id).join(",")]);

  return prices;
}
