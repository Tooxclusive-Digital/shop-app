/**
 * The shape every report returns for on-screen rendering.
 *
 * Columns travel with the rows rather than being hardcoded per report in
 * the frontend: a report's shape is decided by the query that produces
 * it, so the table can render any report without knowing which one it is.
 */

export type ReportColumnAlign = "left" | "right";

export type ReportColumn = {
  /** Matches the key on each row. Named to mirror the backend contract. */
  field: string;
  title: string;
  /** Money and counts read better right-aligned; labels left. */
  align?: ReportColumnAlign;
  /** Formatted as currency in the active store's denomination. */
  money?: boolean;
  /**
   * Renders the cell as a link to an admin record. `idField` names the
   * column on the row holding the id, so the cell can show a name while
   * linking by id. Rows with no id render as plain text.
   */
  linkTo?: { hrefBase: string; idField: string };
};

export type ReportRow = Record<string, string | number | null>;

export type ReportData = {
  columns: ReportColumn[];
  rows: ReportRow[];
  /** Optional footer row, e.g. column totals. Keyed like a row. */
  totals?: ReportRow | null;
  /** What the report covered, for the header line under the title. */
  period?: { from: string; to: string } | null;
  /** For snapshot reports: the moment the figures describe, ISO date. */
  asOf?: string | null;
  /** Shown when rows are empty, so the table can explain itself. */
  emptyMessage?: string;
  /**
   * A caveat shown above a report that does have rows — a populated
   * report can still be incomplete, and a merchant reading the total
   * needs to know what it leaves out.
   */
  note?: string;
};

export type ReportFilterState = {
  preset: string;
  from?: string;
  to?: string;
  storeId?: string;
  customerId?: string;
  locationId?: string;
};

export type ExportFormat = "csv" | "excel" | "pdf";
