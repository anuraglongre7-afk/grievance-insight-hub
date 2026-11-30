import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Clock, Eye, FileText, Loader2, Repeat, Search, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, StatusBadge, pageHead } from "@/components/AppShell";
import { CategoryDonut } from "@/components/CategoryDonut";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES, DEPARTMENTS, STATUSES, countBy, rootCause, stats, type Complaint } from "@/lib/complaints";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Admin Panel", "Manage complaints and review grievance intelligence."),
  component: AdminPage,
});

const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)" } };
const axis = { stroke: "var(--muted-foreground)", fontSize: 11 };
const selectCls = "h-9 rounded-md border border-input bg-background px-2 text-sm";
type Patch = { status?: string; visibility?: string; department?: string };

function AdminPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const role = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin").maybeSingle();
      if (error) throw new Error(error.message);
      return { isAdmin: !!data, email: u.user.email ?? "" };
    },
  });
  const list = useQuery({
    queryKey: ["admin-complaints"],
    enabled: !!role.data?.isAdmin,
    queryFn: async (): Promise<Complaint[]> => {
      const { data, error } = await supabase.from("complaints").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-complaints"] }); qc.invalidateQueries({ queryKey: ["complaints"] }); };
  const update = useMutation({
    mutationFn: async (v: { id: string; patch: Patch }) => {
      const { error } = await supabase.from("complaints").update(v.patch).eq("id", v.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Complaint updated"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("complaints").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Complaint deleted"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  const signOutBtn = <Button variant="outline" onClick={signOut}>Sign out</Button>;

  if (role.isLoading) return <Loading text="Checking access…" />;
  if (role.isError) return <ErrorBox text={`Couldn't check admin access: ${role.error.message}`} />;
  if (!role.data?.isAdmin) {
    return (
      <>
        <PageHeader title="Admin" subtitle={`Signed in as ${role.data?.email ?? ""}`} action={signOutBtn} />
        <Panel><p className="text-sm text-muted-foreground">This account doesn't have admin access. Ask the app owner to grant it.</p></Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Admin Panel" subtitle={`Signed in as ${role.data.email}`} action={signOutBtn} />
      {list.isLoading ? <Loading text="Loading complaints…" /> : list.isError ? <ErrorBox text={list.error.message} /> : (
        <Tabs defaultValue="overview">
          <TabsList className="mb-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="manage">Complaints</TabsTrigger>
            <TabsTrigger value="intel">Intelligence</TabsTrigger>
          </TabsList>
          <TabsContent value="overview"><Overview data={list.data ?? []} /></TabsContent>
          <TabsContent value="manage">
            <Manage data={list.data ?? []} busy={update.isPending}
              onUpdate={(id, patch) => update.mutate({ id, patch })}
              onDelete={(id) => { if (confirm("Delete this complaint permanently?")) remove.mutate(id); }} />
          </TabsContent>
          <TabsContent value="intel"><Intel data={list.data ?? []} /></TabsContent>
        </Tabs>
      )}
    </>
  );
}

function Loading({ text }: { text: string }) {
  return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />{text}</p>;
}
function ErrorBox({ text }: { text: string }) {
  return <Panel><p className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" />{text}</p></Panel>;
}

function Overview({ data }: { data: Complaint[] }) {
  const s = stats(data);
  const cards = [
    { label: "Total complaints", value: s.total, icon: FileText },
    { label: "Pending", value: s.pending, icon: Clock },
    { label: "Resolved", value: s.resolved, icon: CheckCircle2 },
    { label: "Repeated", value: s.repeat, icon: Repeat },
  ];
  const byDept = countBy(data, "department");
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <Panel key={label}>
            <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><Icon className="size-4 text-primary" /></div>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </Panel>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-semibold">Complaints by department</h2>
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={byDept} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke="var(--border)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="name" width={130} {...axis} />
                <Tooltip {...tip} cursor={{ fill: "var(--accent)" }} />
                <Bar dataKey="value" name="Complaints" fill="var(--chart-1)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel><CategoryDonut data={countBy(data, "category")} /></Panel>
      </div>
    </div>
  );
}

function Manage({ data, busy, onUpdate, onDelete }: { data: Complaint[]; busy: boolean; onUpdate: (id: string, p: Patch) => void; onDelete: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [dept, setDept] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => data.filter((c) =>
    (!q || `${c.title} ${c.description} ${c.location}`.toLowerCase().includes(q.toLowerCase())) &&
    (!cat || c.category === cat) && (!status || c.status === status) && (!dept || c.department === dept)), [data, q, cat, status, dept]);
  const open = data.find((c) => c.id === openId);
  return (
    <>
      <Panel className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search complaints" placeholder="Search title, description or location" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select aria-label="Filter by category" className={selectCls} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Filter by status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Filter by department" className={selectCls} value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPARTMENTS.map((c) => <option key={c}>{c}</option>)}</select>
      </Panel>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Complaint</th><th className="p-3">Department</th><th className="p-3">Status</th><th className="p-3">Visibility</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-border/60 last:border-0">
                <td className="max-w-xs p-3"><p className="truncate font-medium">{c.title}</p><p className="truncate text-xs text-muted-foreground">{c.category} · {c.location} · {c.complaint_date}</p></td>
                <td className="p-3"><select aria-label={`Department for ${c.title}`} className={selectCls} value={c.department} disabled={busy} onChange={(e) => onUpdate(c.id, { department: e.target.value })}>
                  {[...new Set([c.department, ...DEPARTMENTS])].map((d) => <option key={d}>{d}</option>)}</select></td>
                <td className="p-3"><select aria-label={`Status for ${c.title}`} className={selectCls} value={c.status} disabled={busy} onChange={(e) => onUpdate(c.id, { status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
                <td className="p-3"><select aria-label={`Visibility for ${c.title}`} className={selectCls} value={c.visibility ?? "public"} disabled={busy} onChange={(e) => onUpdate(c.id, { visibility: e.target.value })}>
                  <option value="public">Public</option><option value="internal">Hidden</option></select></td>
                <td className="p-3 text-right whitespace-nowrap">
                  <Button size="icon" variant="ghost" aria-label={`View ${c.title}`} onClick={() => setOpenId(c.id)}><Eye className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${c.title}`} onClick={() => onDelete(c.id)}><Trash2 className="size-4" /></Button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No complaints match these filters.</td></tr>}
          </tbody>
        </table>
      </Panel>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent>
          {open && (<>
            <DialogHeader><DialogTitle>{open.title}</DialogTitle><DialogDescription>{open.category} · {open.location} · {open.complaint_date}</DialogDescription></DialogHeader>
            <p className="text-sm leading-relaxed">{open.description}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={open.status} /><span className="text-muted-foreground">Assigned to {open.department}</span>
              {open.visibility === "internal" && <span className="text-muted-foreground">· Hidden from public</span>}</div>
          </>)}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Intel({ data }: { data: Complaint[] }) {
  const clusters = stats(data).clusters;
  if (clusters.length === 0) return <Panel><p className="text-sm text-muted-foreground">No recurring complaints detected yet.</p></Panel>;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {clusters.map((cl) => {
        const rc = rootCause(cl);
        return (
          <Panel key={cl.id}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <h3 className="truncate font-semibold">{cl.category} · {cl.location}</h3>
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">{cl.complaints.length} repeats</span>
            </div>
            <p className="mt-3 text-xs uppercase text-muted-foreground">Possible root cause · {rc.confidence}% confidence</p>
            <p className="mt-1 text-sm">{rc.cause}</p>
            <p className="mt-3 text-xs uppercase text-muted-foreground">Evidence</p>
            <ul className="mt-1 space-y-1 text-sm">{cl.complaints.map((c) => <li key={c.id} className="truncate text-muted-foreground">{c.complaint_date} — {c.title} ({c.status})</li>)}</ul>
            <p className="mt-3 text-xs uppercase text-muted-foreground">Prevention</p>
            <ul className="mt-1 space-y-1 text-sm">{rc.actions.map((a) => <li key={a} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />{a}</li>)}</ul>
          </Panel>
        );
      })}
    </div>
  );
}
