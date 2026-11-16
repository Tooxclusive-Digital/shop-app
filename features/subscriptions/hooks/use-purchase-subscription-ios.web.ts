// features/subscriptions/hooks/use-purchase-subscription-ios.web.ts

/**
 * The web build (the public demo) has no in-app purchase: expo-iap has no
 * web module, and useIAP's connection attempt throws there as soon as a
 * billing screen opens. Same shape as the phone hook, so the screens are
 * unchanged; buying fails with a message they show, as any failure.
 */
export function usePurchaseSubscriptionIOS(
  _options: { onConfirmError?: (error: unknown) => void } = {},
) {
  return {
    purchase: async (_appleProductId: string): Promise<void> => {
      throw new Error("Plans can't be bought in the demo.");
    },
    isPurchasing: false,
    restore: async (): Promise<boolean> => false,
    isRestoring: false,
  };
}
