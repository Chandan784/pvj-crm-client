import type { ReactNode } from "react";
import type { LeadStatus } from "../../types";
const statusStyles: Record<string, string> = {
  New: "status-blue",
  Contacted: "status-amber",
  Qualified: "status-purple",
  Proposal: "status-indigo",
  Negotiation: "status-orange",
  Converted: "status-green",
  "Not Qualified": "status-gray",
  Junk: "status-red",
};
export function StatusBadge({ status }: { status: LeadStatus | string }) {
  return (
    <span className={`status-badge ${statusStyles[status] ?? "status-gray"}`}>
      <span />
      {status}
    </span>
  );
}
export function Badge({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "green" | "purple" | "gray" | "amber";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
