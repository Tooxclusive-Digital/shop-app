import { Colors } from "@/shared/constants/colors";

export const QUOTE_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  new: { label: "New", bg: Colors.paidBg, color: Colors.paidText },
  in_progress: {
    label: "In Progress",
    bg: Colors.warningLight,
    color: Colors.warning,
  },
  converted: { label: "Converted", bg: Colors.infoLight, color: Colors.info },
  archived: {
    label: "Archived",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
};
