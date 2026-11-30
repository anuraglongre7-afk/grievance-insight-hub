import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Brain } from "lucide-react";
import { PageHeader, Panel, StatusBadge, pageHead } from "@/components/AppShell";
import { clusterComplaints, complaintsQuery } from "@/lib/complaints";

export const Route = createFileRoute("/analysis")({
  head: () => pageHead("AI Analysis", "Similar complaints grouped into recurring patterns."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Analysis,
});

function Analysis() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const clusters = clusterComplaints(data);
  return (
    <>
      <PageHeader title="AI Pattern Analysis" subtitle={`${clusters.length} recurring patterns detected across ${data.length} complaints by matching wording, category and location`} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {clusters.map((cl, i) => (
          <Panel key={cl.id}>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <div className="grid size-9 place-items-center rounded-lg bg-primary/15"><Brain className="size-4 text-primary" /></div>
              <div className="min-w-0">
                <h2 className="truncate font-semibold">Pattern #{i + 1}: {cl.category} in {cl.location}</h2>
                <p className="truncate text-xs text-muted-foreground">{cl.department}</p>
              </div>
              <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">{cl.complaints.length} reports</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cl.keywords.map((k) => <span key={k} className="rounded-md bg-accent px-2 py-0.5 text-xs text-accent-foreground">#{k}</span>)}
            </div>
            <ol className="mt-4 space-y-2 border-l border-border pl-4">
              {cl.complaints.map((c) => (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
                  <span className="min-w-0 truncate"><span className="text-muted-foreground">{c.complaint_date}</span> · {c.title}</span>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ol>
          </Panel>
        ))}
      </div>
    </>
  );
}
