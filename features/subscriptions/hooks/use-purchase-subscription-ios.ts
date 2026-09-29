// features/subscriptions/hooks/use-purchase-subscription-ios.ts
import { useCallback, useState } from "react";
import { Platform } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useIAP, getAvailablePurchases, type Purchase } from "expo-iap";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

/**
 * StoreKit charges the user client-side first, then this hook tells the
 * backend "here's the signed transaction, activate it" — one collapsed
 * step. This is the app's only in-app purchase path: Android has no
 * purchase flow at all (Play Billing is not implemented, and the former
 * Paystack checkout was removed), so plan changes there happen on the
 * web. See APPLE_IAP_PLAN.md Phase 4.
 */
type Options = {
  /**
   * StoreKit already charged the user by the time onPurchaseSuccess runs —
   * expo-iap invokes it internally, not from a call site we control, so a
   * thrown error there can't be caught by whoever called purchase(); it
   * surfaces as an uncaught promise rejection instead. This is the only
   * way the caller finds out the backend confirm actually failed (e.g. to
   * show an alert) after a real charge already went through.
   */
  onConfirmError?: (error: unknown) => void;
};

export function usePurchaseSubscriptionIOS(options: Options = {}) {
  const { onConfirmError } = options;
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const [isPurchasing, setIsPurchasing] = useState(false);

  const confirmWithBackend = useCallback(
    async (signedTransactionJWS: string) => {
      await axios.post("/api/subscriptions/apple/confirm", {
        signedTransactionJWS,
      });
      await qc.invalidateQueries({
        queryKey: ["subscriptions", "billing-summary"],
      });
    },
    [axios, qc],
  );

  const [isRestoring, setIsRestoring] = useState(false);

  const { requestPurchase, finishTransaction } = useIAP({
    onPurchaseSuccess: async (purchase: Purchase) => {
      // useIAP's purchase-updated listener is a single global event
      // stream, not scoped per hook instance — both this hook and
      // usePurchaseSubscriptionAndroid mount on every screen that
      // imports them regardless of platform, so without this guard a
      // real Android purchase fires onPurchaseSuccess here too and this
      // hook wrongly posts it to the Apple confirm endpoint (its
      // purchaseToken field is populated on both platforms in expo-iap's
      // unified Purchase type, so there's nothing else to gate on).
      if (Platform.OS !== "ios") return;

      const jws = purchase.purchaseToken;
      if (!jws) {
        setIsPurchasing(false);
        return;
      }

      try {
        await confirmWithBackend(jws);
        // Only finish the transaction — clearing it from StoreKit's queue
        // — once the backend has actually confirmed it. If confirm()
        // fails (network drop, backend error), the transaction stays
        // queued and StoreKit will redeliver it on next launch/restore,
        // which is the recovery path for exactly this gap.
        await finishTransaction({ purchase, isConsumable: false });
      } catch (e) {
        // Do not rethrow — this callback runs inside expo-iap's own
        // internal purchase-updated listener, not from purchase()'s call
        // site, so an uncaught throw here becomes an unhandled promise
        // rejection with no clean way for the UI to show an error. Route
        // it back to the caller explicitly instead.
        onConfirmError?.(e);
      } finally {
        setIsPurchasing(false);
      }
    },
    onPurchaseError: () => {
      setIsPurchasing(false);
    },
  });

  const purchase = useCallback(
    async (appleProductId: string) => {
      setIsPurchasing(true);
      try {
        await requestPurchase({
          request: { apple: { sku: appleProductId } },
          type: "subs",
        });
      } catch (e: any) {
        setIsPurchasing(false);
        // User cancelling the native sheet throws too — surfacing it as
        // an error message here since expo-iap's error object already
        // distinguishes user-cancel via onPurchaseError's error.code;
        // callers that want a silent no-op on cancel should check that
        // themselves rather than this function assuming it for them.
        throw new Error(getApiErrorMessage(e) ?? "Purchase could not be started.");
      }
    },
    [requestPurchase],
  );

  /**
   * "Restore" is not a distinct backend flow — it's the same confirm()
   * call, replayed for whatever StoreKit currently considers the active
   * entitlement. This is also the recovery path for the gap where Apple
   * already charged the user but the app crashed/lost connectivity
   * before confirmWithBackend() completed: the transaction stays queued
   * client-side and getAvailablePurchases() surfaces it again.
   */
  const restore = useCallback(async () => {
    setIsRestoring(true);
    try {
      const purchases = await getAvailablePurchases();
      const jws = purchases[0]?.purchaseToken;
      if (jws) {
        await confirmWithBackend(jws);
        return true;
      }
      return false;
    } finally {
      setIsRestoring(false);
    }
  }, [confirmWithBackend]);

  return { purchase, isPurchasing, restore, isRestoring };
}
