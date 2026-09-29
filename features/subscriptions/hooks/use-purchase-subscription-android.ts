// features/subscriptions/hooks/use-purchase-subscription-android.ts
import { useCallback, useState } from "react";
import { Platform } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import {
  useIAP,
  fetchProducts,
  getAvailablePurchases,
  type Purchase,
  type ProductSubscriptionAndroid,
} from "expo-iap";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

/**
 * Mirrors use-purchase-subscription-ios.ts's shape and reasoning
 * exactly, except Play Billing charges the user in one extra step
 * StoreKit doesn't need: a product ID alone isn't purchasable here —
 * Google shares one product ID across every billing cycle for a tier
 * and differentiates cycles by base plan, so requestPurchase() needs
 * an offerToken naming exactly which base plan's offer to charge.
 * That token isn't something we can store statically (it's opaque and
 * Google-assigned) — it has to be read off fetchProducts()'s
 * subscriptionOffers at purchase time and matched by basePlanIdAndroid.
 */
type Options = {
  /**
   * Same gap as iOS: onPurchaseSuccess runs inside expo-iap's internal
   * purchase-updated listener, not from purchase()'s call site, so a
   * thrown error there can't be caught by whoever called purchase().
   */
  onConfirmError?: (error: unknown) => void;
};

export function usePurchaseSubscriptionAndroid(options: Options = {}) {
  const { onConfirmError } = options;
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const confirmWithBackend = useCallback(
    async (purchaseToken: string) => {
      await axios.post("/api/subscriptions/google/confirm", {
        purchaseToken,
      });
      await qc.invalidateQueries({
        queryKey: ["subscriptions", "billing-summary"],
      });
    },
    [axios, qc],
  );

  const { requestPurchase, finishTransaction } = useIAP({
    onPurchaseSuccess: async (purchase: Purchase) => {
      // See use-purchase-subscription-ios.ts's matching guard — useIAP's
      // purchase-updated listener is a single global event stream, so
      // without this an iOS purchase would also fire here and get
      // wrongly posted to the Google confirm endpoint.
      if (Platform.OS !== "android") return;

      const token = purchase.purchaseToken;
      if (!token) {
        setIsPurchasing(false);
        return;
      }

      try {
        await confirmWithBackend(token);
      } catch (e) {
        onConfirmError?.(e);
        setIsPurchasing(false);
        return;
      }

      // As on iOS: only finish once the backend has actually activated
      // the plan. On Android finishTransaction acknowledges the purchase
      // from the device (acknowledgePurchaseAndroid), a second line
      // behind GoogleIapService.acknowledgePurchase for Play's 3-day
      // window. The plan is already active by this point, so a failure
      // here (e.g. the backend acknowledged first) is logged rather than
      // reported through onConfirmError — that would tell the merchant
      // activation is pending when it isn't.
      try {
        await finishTransaction({ purchase, isConsumable: false });
      } catch (e) {
        console.warn("[usePurchaseSubscriptionAndroid] finishTransaction failed:", e);
      } finally {
        setIsPurchasing(false);
      }
    },
    onPurchaseError: () => {
      setIsPurchasing(false);
    },
  });

  const purchase = useCallback(
    async (googleProductId: string, basePlanId: string) => {
      setIsPurchasing(true);
      try {
        const products = await fetchProducts({
          skus: [googleProductId],
          type: "subs",
        });
        const product = (products ?? []).find(
          (p): p is ProductSubscriptionAndroid =>
            p.platform === "android" && p.id === googleProductId,
        );
        const offer = product?.subscriptionOffers.find(
          (o) => o.basePlanIdAndroid === basePlanId,
        );
        if (!offer?.offerTokenAndroid) {
          throw new Error(
            "This plan isn't available for purchase right now.",
          );
        }

        await requestPurchase({
          request: {
            google: {
              skus: [googleProductId],
              subscriptionOffers: [
                { sku: googleProductId, offerToken: offer.offerTokenAndroid },
              ],
            },
          },
          type: "subs",
        });
      } catch (e: any) {
        setIsPurchasing(false);
        throw new Error(getApiErrorMessage(e) ?? "Purchase could not be started.");
      }
    },
    [requestPurchase],
  );

  /**
   * Same recovery-path role as iOS restore: replays confirm() for
   * whatever purchase Play Billing still has queued, covering the gap
   * where Play already charged the user but the app crashed/lost
   * connectivity before confirmWithBackend() completed.
   */
  const restore = useCallback(async () => {
    setIsRestoring(true);
    try {
      const purchases = await getAvailablePurchases();
      const token = purchases[0]?.purchaseToken;
      if (token) {
        await confirmWithBackend(token);
        return true;
      }
      return false;
    } finally {
      setIsRestoring(false);
    }
  }, [confirmWithBackend]);

  return { purchase, isPurchasing, restore, isRestoring };
}
