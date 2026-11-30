import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { clusterComplaints, complaintsQuery, rootCause } from "@/lib/complaints";

export const Route = createFileRoute("/prevention")({
  head: () => pageHead("Prevention Recommendations", "Practical actions to stop repeat complaints."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Prevention,
});

function Prevention() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const items = clusterComplaints(data).map((cl) => {
    const open = cl.complaints.filter((c) => c.status !== "Resolved").length;
    const priority = cl.complaints.length >= 3 && open >= 2 ? "High" : open >= 1 ? "Medium" : "Low";
    return { cl, rc: rootCause(cl), priority, open };
  });
  const tone = { High: "bg-destructive/15 text-destructive", Medium: "bg-warning/15 text-warning", Low: "bg-success/15 text-success" } as const;
  return (
    <>
      <PageHeader title="Prevention Recommendations" subtitle="Fix the cause once, instead of closing the same complaint again" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {items.map(({ cl, rc, priority, open }) => (
          <Panel key={cl.id} className="flex flex-col">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <ShieldCheck className="size-5 text-primary" />
              <h2 className="truncate font-semibold">{cl.category} · {cl.location}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[priority as keyof typeof tone]}`}>{priority} priority</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Owner: {cl.department} · {cl.complaints.length} repeat reports · {open} still open</p>
            <ul className="mt-4 space-y-2">
              {rc.actions.map((a) => (
                <li key={a} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />{a}</li>
              ))}
            </ul>
            <p className="mt-auto pt-4 text-xs text-muted-foreground">Expected impact: could prevent about {cl.complaints.length - 1} repeat complaints per cycle.</p>
          </Panel>
        ))}
      </div>
    </>
  );
}
