import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Complaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  location: string;
  complaint_date: string;
  status: string;
  created_at: string;
  visibility?: string;
};

export const STATUSES = ["Pending", "In Progress", "Resolved"];

export const CATEGORIES = ["Electricity", "Water Supply", "Sanitation", "Roads", "Healthcare", "Transport", "Administration"];
export const DEPARTMENTS = ["Public Works", "Power Distribution", "Water Board", "Municipal Sanitation", "Health Department", "Transport Department", "Social Welfare", "Citizen Services"];

export const complaintsQuery = queryOptions({
  queryKey: ["complaints"],
  queryFn: async (): Promise<Complaint[]> => {
    const { data, error } = await supabase.from("complaints").select("*").eq("visibility", "public").order("complaint_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});

const STOP = new Set("a an the and or of to in on at for is are was were be been has have had it its this that with from by as our my we i not no again near very after days day week weeks month months two multiple main every daily due despite all only one there".split(" "));

export function tokens(c: Pick<Complaint, "title" | "description">): Set<string> {
  return new Set(
    `${c.title} ${c.description}`.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => w.replace(/(ing|es|s)$/, "")),
  );
}

export function similarity(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  a.forEach((w) => { if (b.has(w)) inter++; });
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export type Cluster = {
  id: string;
  complaints: Complaint[];
  category: string;
  location: string;
  department: string;
  keywords: string[];
  score: number;
};

/** Groups complaints of the same category and location whose wording overlaps. */
export function clusterComplaints(list: Complaint[], threshold = 0.12): Cluster[] {
  const toks = list.map(tokens);
  const parent = list.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i] ?? i)));
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!;
      if (a.category === b.category && a.location === b.location && similarity(toks[i]!, toks[j]!) >= threshold)
        parent[find(i)] = find(j);
    }
  const groups = new Map<number, number[]>();
  list.forEach((_, i) => { const r = find(i); groups.set(r, [...(groups.get(r) ?? []), i]); });
  return [...groups.values()].filter((g) => g.length >= 2).map((idx) => {
    const cs = idx.map((i) => list[i]!).sort((a, b) => a.complaint_date.localeCompare(b.complaint_date));
    const freq = new Map<string, number>();
    idx.forEach((i) => toks[i]!.forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1)));
    const keywords = [...freq.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);
    const first = cs[0]!;
    return { id: first.id, complaints: cs, category: first.category, location: first.location, department: first.department, keywords, score: cs.length };
  }).sort((a, b) => b.score - a.score);
}

export function stats(list: Complaint[]) {
  const clusters = clusterComplaints(list);
  return {
    total: list.length,
    pending: list.filter((c) => c.status !== "Resolved").length,
    resolved: list.filter((c) => c.status === "Resolved").length,
    repeat: clusters.reduce((s, c) => s + c.complaints.length - 1, 0),
    clusters,
  };
}

type Rule = { match: string[]; cause: string; actions: string[] };
const RULES: Record<string, Rule[]> = {
  Electricity: [
    { match: ["transformer", "overload", "power", "outage", "cut", "trip"], cause: "Overloaded or ageing transformer serving more households than its rated capacity", actions: ["Commission a load audit and upgrade the transformer capacity", "Schedule quarterly preventive maintenance of distribution equipment", "Publish planned outage notices to residents in advance"] },
    { match: ["streetlight", "light", "dark", "flicker"], cause: "Low-quality repairs and missing preventive maintenance of streetlight fixtures and wiring", actions: ["Replace failing fixtures with LED units under a warranty contract", "Introduce monthly night-time inspection rounds", "Verify each repair before closing the complaint"] },
  ],
  "Water Supply": [
    { match: ["leak", "pipeline", "muddy", "dirty", "contaminat", "smell"], cause: "Leaking ageing pipeline allowing contamination into the supply network", actions: ["Replace the damaged pipeline section instead of temporary patching", "Run weekly water quality tests and publish results", "Set up a rapid leak-response team with a 24-hour target"] },
    { match: ["pressure"], cause: "Insufficient pumping capacity for upper floors at peak hours", actions: ["Install booster pumps and stagger supply timings"] },
  ],
  Sanitation: [
    { match: ["garbage", "waste", "bin", "collect", "truck"], cause: "Irregular collection routes and insufficient bin capacity near high-footfall areas", actions: ["GPS-track collection trucks and publish route schedules", "Add higher-capacity bins near markets", "Penalise contractors for missed pickups"] },
    { match: ["drain", "sewage", "block", "overflow"], cause: "Drains not desilted before monsoon, causing recurring blockages", actions: ["Desilt drains before every rainy season", "Install grates to stop solid waste entering drains"] },
  ],
  Roads: [
    { match: ["pothole", "road", "rain", "damage", "repair"], cause: "Temporary patchwork that fails under rain due to poor drainage and low-grade materials", actions: ["Use durable resurfacing material with a contractor defect-liability period", "Fix roadside drainage so water does not pool on the surface", "Inspect repaired spots 30 days after work"] },
  ],
  Healthcare: [
    { match: ["doctor", "wait", "opd", "shortage"], cause: "Shortage of doctors and no appointment system at the OPD", actions: ["Fill vacant doctor posts and add rotating shifts", "Launch token-based online appointment booking"] },
  ],
  Administration: [
    { match: ["pension", "delay", "verification", "credit"], cause: "Manual verification backlog delaying monthly disbursement", actions: ["Digitise document verification with status tracking", "Set a service-level deadline and auto-escalate overdue cases"] },
  ],
  Transport: [{ match: ["bus", "schedule"], cause: "Fleet shortage and no real-time tracking on the route", actions: ["Add buses at peak hours and publish live tracking"] }],
};

export function rootCause(cluster: Cluster) {
  const words = new Set(cluster.complaints.flatMap((c) => [...tokens(c)]));
  const rules = RULES[cluster.category] ?? [];
  let best: Rule | undefined;
  let bestHits = 0;
  for (const r of rules) {
    const hits = r.match.filter((m) => [...words].some((w) => w.startsWith(m))).length;
    if (hits > bestHits) { best = r; bestHits = hits; }
  }
  const confidence = Math.min(95, 45 + bestHits * 8 + cluster.complaints.length * 6);
  return {
    cause: best?.cause ?? `Unresolved systemic issue in ${cluster.department} handling of ${cluster.category.toLowerCase()} complaints`,
    actions: best?.actions ?? ["Assign a dedicated officer to review the recurring issue", "Track resolution quality, not just closure"],
    confidence,
    reopened: cluster.complaints.some((c, i) => i > 0 && cluster.complaints.slice(0, i).some((p) => p.status === "Resolved")),
  };
}

export function countBy(list: Complaint[], key: "category" | "location" | "department" | "status") {
  const m = new Map<string, number>();
  list.forEach((c) => m.set(c[key], (m.get(c[key]) ?? 0) + 1));
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
