import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import type { MoreItem } from "../data/more-sections";

/** A More/drawer item's icon: Feather, or MaterialCommunityIcons when the
 * item asks for it (for icons Feather doesn't have, like Payout's coins). */
export function MoreItemIcon({
  item,
  size,
  color,
}: {
  item: Pick<MoreItem, "icon" | "iconSet">;
  size: number;
  color: string;
}) {
  return item.iconSet === "mci" ? (
    <MaterialCommunityIcons name={item.icon as any} size={size} color={color} />
  ) : (
    <Feather name={item.icon as any} size={size} color={color} />
  );
}
