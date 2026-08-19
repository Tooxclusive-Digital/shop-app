import { PaymentMethodType, PaymentProvider } from "../types/payment-method.type";

export type PaymentMethodFieldType = "text" | "secret";

export type PaymentMethodField = {
  name: string;
  label: string;
  type: PaymentMethodFieldType;
  required?: boolean;
  optional?: boolean;
  placeholder?: string;
  multiline?: boolean;
};

export type PaymentMethodConfigDef = {
  key: string;
  label: string;
  description?: string;
  category: "online" | "manual";
  method: PaymentMethodType;
  provider: PaymentProvider | null;
  /** Feather icon glyph, used as a fallback when iconUrl/brandIcon isn't set. */
  icon: string;
  /** Remote brand-logo image URL (Paystack, Stripe, Fincra, POS terminal). */
  iconUrl?: string;
  /** FontAwesome brand glyph name + color, used for WhatsApp. */
  brandIcon?: { name: string; color: string };
  fields: PaymentMethodField[];
  /** Whether this method has a Settings form at all. */
  hasSettings: boolean;
  /** No working backend integration yet — shown for roadmap visibility but
   * can't be enabled or configured, so nobody saves real API keys against
   * a gateway that would fail silently at checkout. */
  comingSoon?: boolean;
};

export const PAYMENT_METHODS: PaymentMethodConfigDef[] = [
  {
    key: "bank_transfer",
    label: "Bank Transfer",
    description: "Let customers pay by transferring to your bank account.",
    category: "manual",
    method: PaymentMethodType.bank_transfer,
    provider: null,
    icon: "briefcase",
    hasSettings: true,
    fields: [
      {
        name: "bankName",
        label: "Bank Name",
        type: "text",
        required: true,
        placeholder: "e.g. GTBank",
      },
      {
        name: "accountName",
        label: "Account Name",
        type: "text",
        required: true,
        placeholder: "Account holder name",
      },
      {
        name: "accountNumber",
        label: "Account Number",
        type: "text",
        required: true,
        placeholder: "0123456789",
      },
      {
        name: "sortCode",
        label: "Sort Code",
        type: "text",
        optional: true,
        placeholder: "e.g. 04-00-04 (UK/Ireland banks)",
      },
      {
        name: "instructions",
        label: "Instructions",
        type: "text",
        optional: true,
        multiline: true,
        placeholder: "Additional instructions for customers (optional)",
      },
    ],
  },
  {
    key: "cash",
    label: "Cash",
    description: "Accept cash on delivery or in-person.",
    category: "manual",
    method: PaymentMethodType.cash,
    provider: null,
    icon: "briefcase",
    hasSettings: false,
    fields: [],
  },
  {
    key: "pos",
    label: "POS",
    description: "Accept card payments via a point-of-sale terminal.",
    category: "manual",
    method: PaymentMethodType.pos,
    provider: null,
    icon: "file-text",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/pos-terminal_8560971.png",
    hasSettings: false,
    fields: [],
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    description: "Let customers check out via WhatsApp — you confirm payment manually.",
    category: "online",
    method: PaymentMethodType.whatsapp,
    provider: null,
    icon: "message-circle",
    brandIcon: { name: "whatsapp", color: "#25d366" },
    hasSettings: true,
    fields: [
      {
        name: "phoneNumber",
        label: "WhatsApp Number",
        type: "text",
        required: true,
        placeholder: "+2348012345678",
      },
    ],
  },
  {
    key: "paystack",
    label: "Paystack",
    description: "Accept card, bank, and USSD payments via Paystack.",
    category: "online",
    method: PaymentMethodType.gateway,
    provider: PaymentProvider.paystack,
    icon: "credit-card",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/images.png",
    hasSettings: true,
    fields: [
      {
        name: "publicKey",
        label: "Public Key",
        type: "text",
        required: true,
        placeholder: "pk_live_...",
      },
      {
        name: "secretKey",
        label: "Secret Key",
        type: "secret",
        required: true,
        placeholder: "sk_live_...",
      },
    ],
  },
  {
    key: "stripe",
    label: "Stripe",
    description: "Accept card payments worldwide via Stripe.",
    category: "online",
    method: PaymentMethodType.gateway,
    provider: PaymentProvider.stripe,
    icon: "dollar-sign",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/0x0.png",
    hasSettings: true,
    comingSoon: true,
    fields: [
      {
        name: "publishableKey",
        label: "Publishable Key",
        type: "text",
        required: true,
        placeholder: "pk_live_...",
      },
      {
        name: "secretKey",
        label: "Secret Key",
        type: "secret",
        required: true,
        placeholder: "sk_live_...",
      },
      {
        name: "webhookSecret",
        label: "Webhook Secret",
        type: "secret",
        optional: true,
        placeholder: "whsec_...",
      },
    ],
  },
  {
    key: "fincra",
    label: "Fincra",
    description: "Accept payments across Africa via Fincra.",
    category: "online",
    method: PaymentMethodType.gateway,
    provider: PaymentProvider.fincra,
    icon: "globe",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/images (1).png",
    hasSettings: true,
    comingSoon: true,
    fields: [
      {
        name: "publicKey",
        label: "Public Key",
        type: "text",
        required: true,
        placeholder: "Public key",
      },
      {
        name: "secretKey",
        label: "Secret Key",
        type: "secret",
        required: true,
        placeholder: "Secret key",
      },
      {
        name: "businessId",
        label: "Business ID",
        type: "text",
        optional: true,
        placeholder: "Business ID",
      },
      {
        name: "webhookSecret",
        label: "Webhook Secret",
        type: "secret",
        optional: true,
        placeholder: "Webhook secret",
      },
    ],
  },
];
