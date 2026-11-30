import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BarChart3, Brain, FileSearch, LayoutDashboard, ListChecks, Lock, PlusCircle, ShieldCheck } from "lucide-react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/submit", label: "Submit Complaint", icon: PlusCircle },
  { to: "/complaints", label: "Complaints", icon: ListChecks },
  { to: "/analysis", label: "AI Analysis", icon: Brain },
  { to: "/root-causes", label: "Root Causes", icon: FileSearch },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/prevention", label: "Prevention", icon: ShieldCheck },
  { to: "/admin", label: "Admin", icon: Lock },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-primary shadow-glow">
            <Brain className="size-5 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold tracking-tight">GrievanceIQ</p>
            <p className="truncate text-xs text-muted-foreground">Grievance Intelligence</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="mb-8 grid grid-cols-1 gap-4 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const cls = status === "Resolved" ? "bg-success/15 text-success" : status === "In Progress" ? "bg-warning/15 text-warning" : "bg-primary/15 text-primary";
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{status}</span>;
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border bg-card p-5 ${className}`}>{children}</div>;
}

export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · GrievanceIQ` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · GrievanceIQ` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
