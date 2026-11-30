import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel, pageHead } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Admin sign in", "Sign in to manage complaints in GrievanceIQ."),
  component: AuthPage,
});

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);

  async function resend() {
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin + "/auth" } });
    if (error) toast.error(error.message); else toast.success("Confirmation email sent. Open the link, then sign in.");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/auth" } });
    setBusy(false);
    if (error) {
      if (/not confirmed/i.test(error.message)) {
        setUnconfirmed(true);
        toast.error("Please confirm your email first. Check your inbox, or resend the link below.");
      } else if (/invalid login credentials/i.test(error.message)) {
        toast.error("Incorrect email or password.");
      } else toast.error(error.message);
      return;
    }
    if (mode === "up") {
      if (!data.session) {
        toast.success("Account created. Check your email to finish signing in.");
        return;
      }
      toast.success("Account created. Admin access requires approval from the app owner.");
    }
    navigate({ to: "/admin" });
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={mode === "in" ? "Admin sign in" : "Request staff account"} subtitle="Visitors don't need an account. Sign-in is only for complaint managers." />
      <Panel>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</Button>
        </form>
        {unconfirmed && (
          <Button type="button" variant="outline" className="mt-3 w-full" onClick={resend}>Resend confirmation email</Button>
        )}
        <Button type="button" variant="ghost" className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => { setMode(mode === "in" ? "up" : "in"); setUnconfirmed(false); }}>
          {mode === "in" ? "Need an account? Create one" : "Already have an account? Sign in"}
        </Button>
      </Panel>
    </div>
  );
}
