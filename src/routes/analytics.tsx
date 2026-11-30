import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CategoryDonut } from "@/components/CategoryDonut";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { clusterComplaints, complaintsQuery, countBy } from "@/lib/complaints";

export const Route = createFileRoute("/analytics")({
  head: () => pageHead("Analytics", "Charts of complaint categories, locations and recurring issues."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Analytics,
});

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
          <CategoryDonut data={byCat} />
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
