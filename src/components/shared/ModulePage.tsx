import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Search, Plus, MoreHorizontal } from "lucide-react";
const descriptions: Record<string, string> = {
  Tasks: "Plan follow-ups, assign work and keep every opportunity moving.",
  Pipeline: "Track opportunities through each stage of your sales process.",
  Contacts: "Keep customer and prospect contact information organized.",
  Quotes: "Prepare quotations and manage customer approvals.",
  Invoices: "Track invoices, payment status and outstanding balances.",
  Reports: "Understand lead performance and sales activity.",
  Team: "Manage your team members and their workspace access.",
  Settings: "Configure your CRM workspace and preferences.",
};
export function ModulePage({ title }: { title: string }) {
  return (
    <>
      <Header title={title} subtitle={descriptions[title]} />
      <div className="module-content">
        <div className="page-heading-row">
          <div>
            <h1>{title}</h1>
            <p>{descriptions[title]}</p>
          </div>
          <Button>
            <Plus size={16} /> Create{" "}
            {title === "Tasks"
              ? "Task"
              : title === "Quotes"
                ? "Quote"
                : title === "Invoices"
                  ? "Invoice"
                  : title === "Team"
                    ? "Member"
                    : "New"}
          </Button>
        </div>
        <Card className="module-toolbar">
          <label className="search-field">
            <Search size={17} />
            <input placeholder={`Search ${title.toLowerCase()}...`} />
          </label>
          <button className="filter-chip">
            All <MoreHorizontal size={15} />
          </button>
        </Card>
        <Card className="module-empty">
          <div className="empty-illustration">
            <span />
          </div>
          <h2>No {title.toLowerCase()} yet</h2>
          <p>
            Your {title.toLowerCase()} will appear here. Start by creating your
            first one.
          </p>
          <Button>
            <Plus size={16} /> Create {title === "Tasks" ? "Task" : "New"}
          </Button>
        </Card>
      </div>
    </>
  );
}
