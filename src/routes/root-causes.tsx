import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FileSearch, RotateCcw } from "lucide-react";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { Progress } from "@/components/ui/progress";
import { clusterComplaints, complaintsQuery, rootCause } from "@/lib/complaints";

export const Route = createFileRoute("/root-causes")({
  head: () => pageHead("Root Cause Analysis", "Likely root causes behind recurring grievances, with supporting evidence."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: RootCauses,
});

function RootCauses() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const items = clusterComplaints(data).map((cl) => ({ cl, rc: rootCause(cl) }));
  return (
    <>
      <PageHeader title="Root Cause Analysis" subtitle="Why the same problems keep coming back" />
      <div className="space-y-5">
        {items.map(({ cl, rc }) => (
          <Panel key={cl.id}>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-primary uppercase">{cl.category} · {cl.location}</p>
                <h2 className="mt-2 flex gap-2 text-lg font-semibold"><FileSearch className="mt-1 size-4 shrink-0 text-primary" />{rc.cause}</h2>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Confidence</span><span>{rc.confidence}%</span></div>
                  <Progress value={rc.confidence} />
                </div>
                {rc.reopened && <p className="mt-3 flex items-center gap-1.5 text-xs text-warning"><RotateCcw className="size-3.5" /> Issue returned after being marked resolved</p>}
              </div>
              <div className="min-w-0">
                <p className="mb-2 text-sm font-medium">Supporting evidence ({cl.complaints.length} complaints)</p>
                <ul className="space-y-2">
                  {cl.complaints.map((c) => (
                    <li key={c.id} className="rounded-lg bg-secondary p-3 text-sm">
                      <p className="font-medium">{c.title} <span className="text-xs font-normal text-muted-foreground">· {c.complaint_date} · {c.status}</span></p>
                      <p className="mt-1 text-xs text-muted-foreground">"{c.description}"</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
