import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { PageHeader, Panel, StatusBadge, pageHead } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { CATEGORIES, complaintsQuery } from "@/lib/complaints";

export const Route = createFileRoute("/complaints")({
  validateSearch: (s: Record<string, unknown>): { q?: string; category?: string } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" && s["category"] !== "All" ? { category: s["category"] } : {}),
  }),
  head: () => pageHead("Complaints", "Search and filter all submitted grievances."),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery),
  component: Complaints,
});

function Complaints() {
  const { data } = useSuspenseQuery(complaintsQuery);
  const { q = "", category = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.toLowerCase();
  const rows = data.filter((c) =>
    (category === "All" || c.category === category) &&
    (!term || `${c.title} ${c.description} ${c.location} ${c.department}`.toLowerCase().includes(term)));
  return (
    <>
      <PageHeader title="All Complaints" subtitle={`${rows.length} of ${data.length} complaints`} />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search complaints" className="pl-9" placeholder="Search title, description, location…" value={q}
            onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value }), replace: true })} />
        </div>
        <select aria-label="Category filter" value={category} className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, category: e.target.value }) })}>
          <option>All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {rows.map((c) => (
          <Panel key={c.id} className="p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <h3 className="min-w-0 truncate font-medium">{c.title}</h3>
              <StatusBadge status={c.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {[c.category, c.department, c.location, c.complaint_date].map((t) => <span key={t} className="rounded-md bg-secondary px-2 py-1 text-secondary-foreground">{t}</span>)}
            </div>
          </Panel>
        ))}
        {rows.length === 0 && <Panel className="text-center text-sm text-muted-foreground">No complaints match your search.</Panel>}
      </div>
    </>
  );
}
