import { z } from "zod";

export const RegisterSchema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Please enter a valid email address."),
    companyName: z.string().min(1, "Company name is required"),
    password: z.string().min(8, "Password must be at least 8 characters."),
    passwordConfirmation: z
      .string()
      .min(8, "Password must be at least 8 characters."),
    terms: z.literal(true, {
      message: "You must accept the terms and conditions.",
    }),
    allowMarketingEmails: z.boolean().optional(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords must match.",
    path: ["passwordConfirmation"],
  });

export type RegisterValues = z.infer<typeof RegisterSchema>;
