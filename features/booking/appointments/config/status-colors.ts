import { Colors } from "@/shared/constants/colors";
import type { AppointmentStatus } from "../types/appointment.type";

// Mirrors the admin schedule calendar's EVENT_CHIP_CLASSES — soft colored
// chips cycled by status so the grid reads at a glance, using this app's
// existing status-badge palette rather than inventing a new one.
export const STATUS_CHIP_COLORS: Record<
  string,
  { bg: string; text: string }
> = {
  pending: { bg: Colors.pendingBg, text: Colors.pendingText },
  confirmed: { bg: Colors.paidBg, text: Colors.paidText },
  completed: { bg: Colors.infoLight, text: Colors.info },
  cancelled: { bg: Colors.cancelledBg, text: Colors.cancelledText },
  no_show: { bg: Colors.errorLight, text: Colors.error },
};

export const DEFAULT_CHIP_COLOR = { bg: Colors.primaryLight, text: Colors.primary };

export function chipColorFor(status: string) {
  return STATUS_CHIP_COLORS[status] ?? DEFAULT_CHIP_COLOR;
}

export function statusLabel(status: AppointmentStatus | string): string {
  if (status === "no_show") return "No-show";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
