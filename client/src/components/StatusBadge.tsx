import { Badge } from "@/components/ui/badge"
import { STATUSES, type ShipmentStatus } from "@/lib/api"

const COLORS: Record<ShipmentStatus, string> = {
  created: "border-slate-200 bg-slate-100 text-slate-700",
  in_transit: "border-sky-200 bg-sky-50 text-sky-700",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-700",
  returned: "border-amber-200 bg-amber-50 text-amber-800",
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  const label = STATUSES.find((item) => item.value === status)?.label ?? status
  return (
    <Badge variant="outline" className={COLORS[status]}>
      {label}
    </Badge>
  )
}
