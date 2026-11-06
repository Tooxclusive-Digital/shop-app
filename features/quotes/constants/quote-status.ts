import { Colors } from "@/shared/constants/colors";

export const QUOTE_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  new: { label: "New", bg: "transparent", color: Colors.paidText },
  in_progress: {
    label: "In progress",
    bg: "transparent",
    color: Colors.warning,
  },
  converted: { label: "Converted", bg: "transparent", color: Colors.info },
  archived: {
    label: "Archived",
    bg: "transparent",
    color: Colors.cancelledText,
  },
};
