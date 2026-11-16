// features/subscriptions/hooks/use-purchase-subscription-android.web.ts

/**
 * The web build (the public demo) has no in-app purchase: see
 * use-purchase-subscription-ios.web.ts. Same shape as the phone hook.
 */
export function usePurchaseSubscriptionAndroid(
  _options: { onConfirmError?: (error: unknown) => void } = {},
) {
  return {
    purchase: async (
      _googleProductId: string,
      _basePlanId: string,
    ): Promise<void> => {
      throw new Error("Plans can't be bought in the demo.");
    },
    isPurchasing: false,
    restore: async (): Promise<boolean> => false,
    isRestoring: false,
  };
}
