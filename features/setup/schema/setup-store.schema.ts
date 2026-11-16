import { z } from "zod";

export const SetupStoreSchema = z.object({
  name: z.string().min(1, "Store name is required").max(120),
  // Made from the name (slugify), never typed, so its messages talk about
  // the name: they're shown under it.
  slug: z
    .string()
    .min(1, "Use at least one letter or number in the name")
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use at least one letter or number in the name",
    ),
  domain: z.string().min(1, "Store URL is required"),
  // stores.defaultCurrency is a free-text column (any ISO 4217 code works
  // end-to-end) — derived from the primary-market picker, not user-typed.
  defaultCurrency: z.string().min(1).optional(),
  companySize: z.enum(["solo", "2-10", "11-50", "51-200", "200+"]).optional(),
  // Optional, as on the server (up to 64 characters, no minimum). A
  // minimum here failed on a skipped industry, and Launch did nothing.
  industry: z.string().trim().max(64).optional(),
  supportedCurrencies: z.array(z.enum(["GBP", "USD", "CAD"])).optional(),
});

export type SetupStoreFormValues = z.infer<typeof SetupStoreSchema>;
