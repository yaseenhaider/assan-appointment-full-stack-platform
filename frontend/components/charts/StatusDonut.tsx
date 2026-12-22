import { DonutChart, STATUS_COLORS } from "./DonutChart";
import type { StatusBreakdown } from "@/shared/types";

export function StatusDonut({ breakdown }: { breakdown: StatusBreakdown }) {
  return (
    <DonutChart
      centerLabel="Appointments"
      segments={(Object.keys(breakdown) as (keyof StatusBreakdown)[]).map((status) => ({
        label: status,
        value: breakdown[status],
        color: STATUS_COLORS[status],
      }))}
    />
  );
}
