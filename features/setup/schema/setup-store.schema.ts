import { z } from "zod";

export const SetupStoreSchema = z.object({
  name: z.string().min(1, "Store name is required").max(120),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug must be lowercase and hyphenated (e.g. "my-store")',
    ),
  domain: z.string().min(1, "Store URL is required"),
  // stores.defaultCurrency is a free-text column (any ISO 4217 code works
  // end-to-end) — derived from the primary-market picker, not user-typed.
  defaultCurrency: z.string().min(1).optional(),
  companySize: z.enum(["solo", "2-10", "11-50", "51-200", "200+"]).optional(),
  industry: z.string().min(2).max(64).optional(),
  useCase: z
    .enum(["online-store", "catalog", "booking", "subscriptions"])
    .optional(),
  supportedCurrencies: z.array(z.enum(["GBP", "USD", "CAD"])).optional(),
});

export type SetupStoreFormValues = z.infer<typeof SetupStoreSchema>;
