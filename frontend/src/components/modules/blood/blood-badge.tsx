import { Badge } from "@/components/ui/badge";
import { formatBloodGroup } from "@/constants";
import type { BloodGroup } from "@/types";

export default function BloodGroupBadge({
  group,
}: {
  group: BloodGroup | null | undefined;
}) {
  return (
    <Badge variant="destructive" className="font-semibold">
      {formatBloodGroup(group)}
    </Badge>
  );
}
