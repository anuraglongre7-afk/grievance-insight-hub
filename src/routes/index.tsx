import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, Files, Repeat } from "lucide-react";
import { PageHeader, Panel, StatusBadge, pageHead } from "@/components/AppShell";
import { complaintsQuery, stats } from "@/lib/complaints";

export const Route = createFileRoute("/")({
  head: () => pageHead("Dashboard", "Overview of total, pending, resolved and repeat grievances."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const s = stats(data);
  const cards = [
    { label: "Total Complaints", value: s.total, icon: Files, tone: "text-primary" },
    { label: "Pending", value: s.pending, icon: Clock, tone: "text-warning" },
    { label: "Resolved", value: s.resolved, icon: CheckCircle2, tone: "text-success" },
    { label: "Repeat Complaints", value: s.repeat, icon: Repeat, tone: "text-destructive" },
  ];
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Real-time view of citizen grievances and recurring issues"
        action={<Link to="/submit" className="inline-flex items-center justify-center rounded-lg bg-gradient-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow">New complaint</Link>}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <Panel key={label}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{label}</p>
              <Icon className={`size-5 ${tone}`} />
            </div>
            <p className="mt-3 text-4xl font-bold tracking-tight">{value}</p>
          </Panel>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel>
          <h2 className="mb-4 font-semibold">Recent complaints</h2>
          <ul className="divide-y divide-border">
            {data.slice(0, 6).map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.category} · {c.location} · {c.complaint_date}</p>
                </div>
                <StatusBadge status={c.status} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-destructive" /> Top recurring issues</h2>
          <ul className="space-y-3">
            {s.clusters.slice(0, 5).map((cl) => (
              <li key={cl.id} className="rounded-lg bg-secondary p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <p className="truncate text-sm font-medium">{cl.category} · {cl.location}</p>
                  <span className="text-sm font-bold text-primary">{cl.complaints.length}×</span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{cl.complaints[0]?.title}</p>
              </li>
            ))}
          </ul>
          <Link to="/analysis" className="mt-4 inline-block text-sm text-primary hover:underline">View AI analysis →</Link>
        </Panel>
      </div>
    </>
  );
}
