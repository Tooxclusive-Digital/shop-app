import { usePermissionCheck } from "@/shared/hooks/use-permission-check";

export function useBillingPermissions(permissions: readonly string[]) {
  return usePermissionCheck(permissions, {
    canReadInvoices: "billing.invoices.read",
    canCreateFromOrder: "billing.invoices.createFromOrder",
    canUpdateDraft: "billing.invoices.updateDraft",
    canIssue: "billing.invoices.issue",
    canReadPayments: "payments.read",
    canWritePayments: "payments.write",
    canReadTaxes: "billing.taxes.read",
    canCreateTax: "billing.taxes.create",
    canUpdateTax: "billing.taxes.update",
    canDeleteTax: "billing.taxes.delete",
  } as const);
}
