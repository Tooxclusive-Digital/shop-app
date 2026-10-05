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
  category: "online" | "manual" | "international";
  method: PaymentMethodType;
  provider: PaymentProvider | null;
  /** Feather icon glyph, used as a fallback when iconUrl/brandIcon isn't set. */
  icon: string;
  /** Remote brand-logo image URL (Paystack, Stripe). */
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
  /** Onboards via Stripe Connect rather than a credentials form: the
   * merchant authorises us inside Stripe and never handles API keys. Such
   * a method has no `fields` — its card renders a connect/disconnect flow
   * instead of the config sheet. */
  connectFlow?: boolean;
  /** Taken by SalesCenta on its own Stripe account, not the merchant's: a
   * shopper paying in another currency than the store's. Nothing to
   * connect or toggle — it's on when the store offers other currencies
   * (Store Settings), so its card shows that instead. */
  international?: boolean;
  /** Renders one of two forms depending on the merchant's plan — Enterprise
   * supplies their own gateway keys, everyone else settles through ours via
   * a subaccount. The card resolves which at runtime from the server. */
  planDependent?: boolean;
};

export const PAYMENT_METHODS: PaymentMethodConfigDef[] = [
  {
    key: "bank_transfer",
    label: "Bank Transfer",
    description:
      "Let customers pay by transferring to your bank account. The account they see is managed under Bank Accounts.",
    category: "manual",
    method: PaymentMethodType.bank_transfer,
    provider: null,
    icon: "briefcase",
    // No settings form: the account shown at checkout comes from
    // bank_accounts now, not from a copy stored here. Two places to edit the
    // same numbers is exactly what let them drift — a merchant could update
    // one and leave customers being told to pay into the other.
    hasSettings: false,
    fields: [],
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
    description: "Accept card and bank payments via Paystack.",
    category: "online",
    method: PaymentMethodType.gateway,
    provider: PaymentProvider.paystack,
    icon: "credit-card",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/images.png",
    // Which form this shows is decided at runtime: Enterprise merchants keep
    // their own Paystack keys, everyone else picks a payout account and
    // transacts through our integration.
    planDependent: true,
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
    description:
      "Shoppers abroad pay by card in their own currency, through SalesCenta. You're paid your naira price, less the 1% commission.",
    category: "international",
    method: PaymentMethodType.gateway,
    provider: PaymentProvider.stripe,
    icon: "dollar-sign",
    iconUrl: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/0x0.png",
    // SalesCenta takes these payments on its own Stripe account, so there's
    // no merchant account to connect (Stripe Connect is no longer used here).
    international: true,
    hasSettings: false,
    fields: [],
  },
];
