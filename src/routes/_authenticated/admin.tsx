import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, StatusBadge, pageHead } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { STATUSES, type Complaint } from "@/lib/complaints";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Admin", "Manage complaint status and visibility."),
  component: AdminPage,
});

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
    mutationFn: async (v: { id: string; patch: { status?: string; visibility?: string } }) => {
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
  if (role.isLoading) return <p className="text-muted-foreground">Checking access…</p>;
  if (role.isError) return <Panel><p className="text-sm text-destructive">Couldn't check admin access: {role.error.message}</p></Panel>;
  if (!role.data?.isAdmin) {
    return (
      <>
        <PageHeader title="Admin" subtitle={`Signed in as ${role.data?.email ?? ""}`} action={signOutBtn} />
        <Panel><p className="text-sm text-muted-foreground">This account doesn't have admin access yet. Ask the app owner to grant it.</p></Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Manage complaints" subtitle="Update status, hide complaints from public view, or delete them." action={signOutBtn} />
      <div className="space-y-3">
        {list.data?.map((c) => (
          <Panel key={c.id} className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><p className="truncate font-medium">{c.title}</p><StatusBadge status={c.status} /></div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{c.category} · {c.department} · {c.location}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label={`Status for ${c.title}`} className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={c.status}
                onChange={(e) => update.mutate({ id: c.id, patch: { status: e.target.value } })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select aria-label={`Visibility for ${c.title}`} className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={c.visibility ?? "public"}
                onChange={(e) => update.mutate({ id: c.id, patch: { visibility: e.target.value } })}>
                <option value="public">Public</option>
                <option value="internal">Hidden</option>
              </select>
              <Button size="icon" variant="ghost" aria-label={`Delete ${c.title}`}
                onClick={() => { if (confirm("Delete this complaint permanently?")) remove.mutate(c.id); }}>
                <Trash2 className="size-4" />
              </Button>
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
