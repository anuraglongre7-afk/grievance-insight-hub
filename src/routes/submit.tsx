import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, DEPARTMENTS } from "@/lib/complaints";

export const Route = createFileRoute("/submit")({
  head: () => pageHead("Submit Complaint", "Register a new grievance with category, department and location."),
  component: Submit,
});

const schema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000),
  category: z.string().min(1, "Choose a category"),
  department: z.string().min(1, "Choose a department"),
  location: z.string().trim().min(2, "Enter a location").max(120),
  complaint_date: z.string().min(1, "Pick a date"),
});

const selectCls = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function Submit() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const m = useMutation({
    mutationFn: async (v: z.infer<typeof schema>) => {
      const { error } = await supabase.from("complaints").insert(v);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["complaints"] });
      toast.success("Complaint submitted");
      navigate({ to: "/complaints" });
    },
    onError: () => setError("Could not submit the complaint. Please try again."),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    setError(undefined);
    m.mutate(parsed.data);
  }

  return (
    <>
      <PageHeader title="Submit a Complaint" subtitle="Describe the issue clearly — GrievanceIQ checks it against past complaints automatically" />
      <Panel className="max-w-3xl">
        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" placeholder="e.g. Streetlight not working near bus stop" /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={5} placeholder="What happened, since when, and how it affects you" /></div>
          <div className="space-y-2"><Label htmlFor="category">Category</Label>
            <select id="category" name="category" className={selectCls} defaultValue=""><option value="" disabled>Select category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="department">Department</Label>
            <select id="department" name="department" className={selectCls} defaultValue=""><option value="" disabled>Select department</option>{DEPARTMENTS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="location">Location</Label><Input id="location" name="location" placeholder="e.g. Sector 12" /></div>
          <div className="space-y-2"><Label htmlFor="complaint_date">Date</Label><Input id="complaint_date" name="complaint_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></div>
          {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="sm:col-span-2">
            <button type="submit" disabled={m.isPending} className="rounded-lg bg-gradient-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-glow disabled:opacity-60">
              {m.isPending ? "Submitting…" : "Submit complaint"}
            </button>
          </div>
        </form>
      </Panel>
    </>
  );
}
