import { describe, expect, it } from "vitest";
import { clusterComplaints, stats, type Complaint } from "@/lib/complaints";

const c = (id: string, title: string, description: string, location = "A", status = "Pending"): Complaint => ({
  id, title, description, category: "Roads", department: "PW", location, complaint_date: `2026-01-0${id}`, status, created_at: "",
});

describe("repeat complaint detection", () => {
  const list = [
    c("1", "Pothole near school", "Deep pothole outside school gate", "A", "Resolved"),
    c("2", "Pothole reappeared near school", "Pothole outside school came back after rain"),
    c("3", "Pothole near school", "Deep pothole outside school gate", "B"),
  ];
  it("groups similar complaints only in the same location", () => {
    const cl = clusterComplaints(list);
    expect(cl).toHaveLength(1);
    expect(cl[0]!.complaints.map((x) => x.id)).toEqual(["1", "2"]);
  });
  it("counts every complaint after the first in a group as a repeat", () => {
    expect(stats(list)).toMatchObject({ total: 3, resolved: 1, pending: 2, repeat: 1 });
  });
});
