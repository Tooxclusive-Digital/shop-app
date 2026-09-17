import { z } from "zod";

export const RegisterSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address."),
  companyName: z.string().min(1, "Company name is required"),
  country: z.string().min(1, "Country is required"),
  // Required, not optional: it decides the bookings entitlement, so a
  // skipped answer would leave a services merchant without the feature
  // they signed up for and no way to tell. Values match the backend's
  // COMPANY_USE_CASES.
  useCase: z.enum(["online-store", "catalog", "booking", "subscriptions"], {
    message: "Tell us what you'll use this for",
  }),
  password: z.string().min(8, "Password must be at least 8 characters."),
  // No password confirmation: it guards against a typo the reset flow
  // already recovers from, at the cost of a field on every signup.
  terms: z.literal(true, {
    message: "You must accept the terms and conditions.",
  }),
  allowMarketingEmails: z.boolean().optional(),
});

export type RegisterValues = z.infer<typeof RegisterSchema>;
