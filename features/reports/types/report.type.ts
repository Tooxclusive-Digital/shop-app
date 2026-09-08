export type ReportGroup =
  | "sales"
  | "expenses"
  | "receivables"
  | "payments"
  | "catalog"
  | "inventory"
  | "tax";

/** Period reports take a date range; snapshots describe the present. */
export type ReportKind = "period" | "snapshot";

export type ReportDefinition = {
  key: string;
  title: string;
  description: string;
  /** What the figures are measured against, shown under the title. */
  basis?: string;
  group: ReportGroup;
  kind: ReportKind;
  /** False while a report is defined but not yet implemented. */
  available?: boolean;
};

export type ReportDatePreset = { value: string; label: string };

export type ReportCatalogue = {
  reports: ReportDefinition[];
  datePresets: ReportDatePreset[];
};

/** One line per group, so a heading explains itself on the hub. */
export const REPORT_GROUP_LABELS: Record<ReportGroup, string> = {
  sales: "Sales",
  expenses: "Expenses",
  receivables: "Receivables",
  payments: "Payments",
  inventory: "Inventory",
  catalog: "Catalog",
  tax: "Tax",
};

/** The order a merchant is most likely to want them in. */
export const REPORT_GROUP_ORDER: ReportGroup[] = [
  "sales",
  "expenses",
  "inventory",
  "receivables",
  "payments",
  "tax",
  "catalog",
];
