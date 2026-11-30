import { useState } from "react";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, type TooltipProps } from "recharts";

const COLORS = ["--donut-purple", "--donut-cyan", "--donut-blue", "--donut-orange", "--donut-pink", "--donut-green"].map((v) => `var(${v})`);
const colorAt = (i: number) => COLORS[i % COLORS.length] ?? "var(--primary)";

type Item = { name: string; value: number };

function DonutTooltip({ active, payload, total }: TooltipProps<number, string> & { total: number }) {
  const p = payload?.[0];
  if (!active || !p) return null;
  const value = Number(p.value ?? 0);
  return (
    <div className="rounded-lg border border-border bg-popover/95 px-3 py-2 text-xs shadow-glow backdrop-blur-sm">
      <div className="flex items-center gap-2 font-medium text-popover-foreground">
        <span className="size-2.5 rounded-full" style={{ background: String(p.payload?.fill ?? "") }} />
        {p.name}
      </div>
      <div className="mt-1 text-muted-foreground">
        <span className="font-semibold text-foreground">{value}</span> complaint{value === 1 ? "" : "s"} · {((value / total) * 100).toFixed(1)}%
      </div>
    </div>
  );
}

function ActiveShape(props: PieSectorDataItem) {
  const { cx, cy, innerRadius = 0, outerRadius = 0, startAngle, endAngle, fill } = props;
  return <Sector cx={cx ?? 0} cy={cy ?? 0} innerRadius={innerRadius} outerRadius={Number(outerRadius) + 8} startAngle={startAngle ?? 0} endAngle={endAngle ?? 0} fill={fill ?? "var(--primary)"} cornerRadius={8} style={{ filter: `drop-shadow(0 0 10px ${fill})` }} />;
}

export function CategoryDonut({ data }: { data: Item[] }) {
  const [active, setActive] = useState<number>();
  const items = data.map((d, i) => ({ ...d, fill: colorAt(i) }));
  const total = items.reduce((s, d) => s + d.value, 0);

  return (
    <div>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">Complaint Distribution by Category</h2>
          <p className="text-xs text-muted-foreground">Share of all complaints in each category</p>
        </div>
      </div>
      {total === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">No complaints yet.</p>
      ) : (
        <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative mx-auto aspect-square w-full max-w-80">
            <div className="pointer-events-none absolute inset-[18%] rounded-full bg-primary/10 blur-2xl" />
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={items} dataKey="value" nameKey="name"
                  innerRadius="66%" outerRadius="88%" paddingAngle={3} cornerRadius={8}
                  stroke="var(--card)" strokeWidth={2}
                  startAngle={90} endAngle={-270}
                  animationBegin={100} animationDuration={1100} animationEasing="ease-out"
                  activeIndex={active ?? -1} activeShape={ActiveShape}
                  onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(undefined)}
                >
                  {items.map((d) => <Cell key={d.name} fill={d.fill} style={{ filter: `drop-shadow(0 0 4px color-mix(in oklab, ${d.fill} 45%, transparent))`, outline: "none" }} />)}
                </Pie>
                <Tooltip content={<DonutTooltip total={total} />} wrapperStyle={{ outline: "none", zIndex: 10 }} position={{ x: 0, y: 0 }} allowEscapeViewBox={{ x: true, y: true }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-700">
              <span className="text-4xl font-bold tracking-tight">{total}</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Total complaints</span>
            </div>
          </div>
          <ul className="space-y-1.5">
            {items.map((d, i) => (
              <li
                key={d.name}
                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(undefined)}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors animate-in fade-in slide-in-from-right-2 ${active === i ? "bg-accent" : ""}`}
                style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.fill, boxShadow: `0 0 8px ${d.fill}` }} />
                  <span className="truncate">{d.name}</span>
                </span>
                <span className="flex items-baseline gap-2 tabular-nums">
                  <span className="font-semibold">{d.value}</span>
                  <span className="w-12 text-right text-xs text-muted-foreground">{((d.value / total) * 100).toFixed(1)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
