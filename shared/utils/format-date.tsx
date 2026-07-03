import { format } from "date-fns";

interface FormattedDateProps {
  date?: string | Date | null;
}

export function FormattedDate({ date }: FormattedDateProps) {
  if (!date) return <>—</>;

  return <>{format(new Date(date), "dd MMMM yyyy")}</>;
}

export function FormattedDateTime({ date }: { date?: string | Date | null }) {
  if (!date) return <>—</>;

  return <>{format(new Date(date), "d MMM yyyy, HH:mm")}</>;
}
