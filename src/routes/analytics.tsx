import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { clusterComplaints, complaintsQuery, countBy } from "@/lib/complaints";

export const Route = createFileRoute("/analytics")({
  head: () => pageHead("Analytics", "Charts of complaint categories, locations and recurring issues."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Analytics,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--primary-glow)", "var(--muted-foreground)"];
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)" } };
const axis = { stroke: "var(--muted-foreground)", fontSize: 12 };

function Analytics() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const byCat = countBy(data, "category");
  const byLoc = countBy(data, "location");
  const recurring = clusterComplaints(data).map((c) => ({ name: `${c.category} · ${c.location}`, value: c.complaints.length }));
  return (
    <>
      <PageHeader title="Analytics" subtitle="Where complaints come from and what keeps recurring" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-semibold">Complaints by category</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byCat} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2} label={{ fill: "var(--foreground)", fontSize: 12 }}>
                  {byCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--card)" />)}
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            {byCat.map((c, i) => <span key={c.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{c.name}</span>)}
          </div>
        </Panel>
        <Panel>
          <h2 className="mb-4 font-semibold">Complaints by location</h2>
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={byLoc}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" interval={0} {...axis} fontSize={11} />
                <YAxis allowDecimals={false} {...axis} />
                <Tooltip {...tip} cursor={{ fill: "var(--accent)" }} />
                <Bar dataKey="value" name="Complaints" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel className="xl:col-span-2">
          <h2 className="mb-4 font-semibold">Recurring issues</h2>
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={recurring} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid stroke="var(--border)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="name" width={170} {...axis} />
                <Tooltip {...tip} cursor={{ fill: "var(--accent)" }} />
                <Bar dataKey="value" name="Reports" fill="var(--chart-3)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>
  );
}
