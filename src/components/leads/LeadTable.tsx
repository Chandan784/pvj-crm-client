"use client";
import Link from "next/link";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpDown,
  Columns3,
  Download,
  Plus,
  RefreshCw,
  Search,
  Upload,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createEnquiry,
  fetchEnquiries,
  setSearch,
  setSourceFilter,
  setStatusFilter,
  deleteLead,
} from "@/store/slices/leadsSlice";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type Column = "source" | "remarks" | "phone" | "status" | "assigned" | "date";

const columnLabels: Record<Column, string> = {
  source: "Source",
  remarks: "Remarks",
  phone: "Phone",
  status: "Status",
  assigned: "Assigned",
  date: "Date",
};

export function LeadTable() {
  const dispatch = useAppDispatch();
  const { items, search, statusFilter, sourceFilter, status, error } =
    useAppSelector((s) => s.leads);
  const [sortAscending, setSortAscending] = useState(true);
  const [hiddenColumns, setHiddenColumns] = useState<Column[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [assignedFilter, setAssignedFilter] = useState("All assignees");
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLead, setNewLead] = useState({
    name: "",
    phone: "",
    email: "",
    destination: "",
    message: "",
    source: "Manual/Other",
    status: "New",
    assignedTo: "Unassigned",
    date: new Date().toISOString().slice(0, 10),
    time: "10:30",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "idle") dispatch(fetchEnquiries());
  }, [dispatch, status]);

  const filtered = useMemo(() => {
    const result = items.filter((lead) => {
      return (
        `${lead.name} ${lead.email} ${lead.phone} ${lead.company ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (statusFilter === "All statuses" || lead.status === statusFilter) &&
        (sourceFilter === "All sources" || lead.source === sourceFilter) &&
        (assignedFilter === "All assignees" ||
          lead.assignedTo === assignedFilter)
      );
    });
    return [...result].sort((a, b) =>
      sortAscending
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name),
    );
  }, [
    items,
    search,
    statusFilter,
    sourceFilter,
    assignedFilter,
    sortAscending,
  ]);

  const toggleColumn = (column: Column) => {
    setHiddenColumns((current) =>
      current.includes(column)
        ? current.filter((item) => item !== column)
        : [...current, column],
    );
  };

  const toggleSelected = (id: string) => {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const toggleAll = () => {
    setSelected((current) =>
      current.length === filtered.length ? [] : filtered.map((lead) => lead.id),
    );
  };

  const exportCsv = () => {
    const rows = filtered.map((lead) => [
      lead.name,
      lead.email,
      lead.phone,
      lead.source,
      lead.status,
      lead.assignedTo,
      lead.date,
    ]);
    const csv = [
      ["Name", "Email", "Phone", "Source", "Status", "Assigned", "Date"],
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "leads.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const parseCsv = (text: string) =>
    text
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .filter(Boolean)
      .map((line) => {
        const [name, phone, email = "", destination = "", message = ""] = line
          .split(",")
          .map((value) => value.replace(/^"|"$/g, "").trim());
        return { name, phone, email, destination, message };
      })
      .filter((lead) => lead.name && lead.phone);

  const uploadCsv = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const leads = parseCsv(await file.text());
    if (!leads.length) {
      toast.error("No valid leads found in CSV");
      return;
    }
    let created = 0;
    for (const lead of leads) {
      try {
        await dispatch(createEnquiry(lead)).unwrap();
        created += 1;
      } catch {
        // Continue importing the remaining valid rows.
      }
    }
    toast.success(`Imported ${created} of ${leads.length} leads`);
    event.target.value = "";
  };

  const createLead = async () => {
    if (!newLead.name.trim() || !newLead.phone.trim()) {
      toast.error("Name and phone are required");
      return;
    }
    try {
      await dispatch(createEnquiry(newLead)).unwrap();
      setNewLeadOpen(false);
      setNewLead({
        name: "",
        phone: "",
        email: "",
        destination: "",
        message: "",
        source: "Manual/Other",
        status: "New",
        assignedTo: "Unassigned",
        date: new Date().toISOString().slice(0, 10),
        time: "10:30",
      });
      toast.success("Lead created");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create lead",
      );
    }
  };

  return (
    <div className="leads-page">
      <div className="page-heading-row">
        <div>
          <h1>Leads</h1>
          <p>Manage and track your incoming enquiries</p>
        </div>
        <div className="heading-actions">
          <span className="muted-total">{items.length} total</span>
          <Button onClick={() => setNewLeadOpen(true)}>
            <Plus size={16} /> New Lead
          </Button>
        </div>
      </div>
      <div className="filter-row">
        <label className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => dispatch(setSearch(e.target.value))}
            placeholder="Search leads..."
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => dispatch(setStatusFilter(e.target.value))}
        >
          <option>All statuses</option>
          {[
            "New",
            "Not Contacted",
            "Attempted Contact",
            "Contacted",
            "Pre-Qualified",
            "Qualified",
            "Proposal",
            "Negotiation",
            "Converted",
            "Not Qualified",
            "Disqualified",
            "Junk",
            "Lost",
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => dispatch(setSourceFilter(e.target.value))}
        >
          <option>All sources</option>
          {[
            "Meta Form",
            "Website",
            "Referral",
            "Google Ads",
            "Instagram",
            "Manual",
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={assignedFilter}
          onChange={(e) => setAssignedFilter(e.target.value)}
        >
          <option>All assignees</option>
          {["Unassigned", "Vikram", "Ravi", "Ananya"].map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
        <button
          className="filter-chip"
          onClick={() => dispatch(fetchEnquiries())}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <div className="table-toolbar">
        <div className="toolbar-left">
          <details>
            <summary className="filter-chip">
              <Columns3 size={15} /> Columns
            </summary>
            <div className="columns-menu">
              {(Object.keys(columnLabels) as Column[]).map((column) => (
                <label key={column}>
                  <input
                    type="checkbox"
                    checked={!hiddenColumns.includes(column)}
                    onChange={() => toggleColumn(column)}
                  />
                  {columnLabels[column]}
                </label>
              ))}
            </div>
          </details>
          <button
            className="filter-chip"
            onClick={() => setSortAscending((current) => !current)}
          >
            <ArrowUpDown size={15} /> Sort {sortAscending ? "A–Z" : "Z–A"}
          </button>
        </div>
        <div className="toolbar-right">
          {selected.length > 0 && (
            <span className="muted-total">{selected.length} selected</span>
          )}
          <button className="filter-chip" onClick={exportCsv}>
            <Download size={15} /> Export
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={uploadCsv}
          />
          <button
            className="filter-chip"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} /> Bulk Upload
          </button>
        </div>
      </div>
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={
                      filtered.length > 0 && selected.length === filtered.length
                    }
                    onChange={toggleAll}
                  />
                </th>
                <th>Lead</th>
                {!hiddenColumns.includes("source") && <th>Source</th>}
                {!hiddenColumns.includes("remarks") && <th>Remarks</th>}
                {!hiddenColumns.includes("phone") && <th>Phone</th>}
                {!hiddenColumns.includes("status") && <th>Status</th>}
                {!hiddenColumns.includes("assigned") && <th>Assigned</th>}
                {!hiddenColumns.includes("date") && <th>Date</th>}
                <th aria-label="Open lead" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${lead.name}`}
                      checked={selected.includes(lead.id)}
                      onChange={() => toggleSelected(lead.id)}
                    />
                  </td>
                  <td>
                    <Link href={`/leads/${lead.id}`} className="lead-cell">
                      <span className="avatar avatar-dark">
                        {lead.name.charAt(0)}
                      </span>
                      <span>
                        <b>{lead.name}</b>
                        <small>{lead.email}</small>
                      </span>
                    </Link>
                  </td>
                  {!hiddenColumns.includes("source") && (
                    <td>
                      <span className="source-pill">{lead.source}</span>
                    </td>
                  )}
                  {!hiddenColumns.includes("remarks") && (
                    <td className="muted-cell">
                      {lead.remarks ?? "Add remark..."}
                    </td>
                  )}
                  {!hiddenColumns.includes("phone") && <td>{lead.phone}</td>}
                  {!hiddenColumns.includes("status") && (
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                  )}
                  {!hiddenColumns.includes("assigned") && (
                    <td>
                      <span className="assigned-cell">
                        <span className="avatar avatar-small">
                          {lead.assignedTo.charAt(0)}
                        </span>
                        {lead.assignedTo}
                      </span>
                    </td>
                  )}
                  {!hiddenColumns.includes("date") && (
                    <td className="muted-cell">{lead.date}</td>
                  )}
                  <td>
                    <Link
                      href={`/leads/${lead.id}`}
                      className="icon-button row-open-button"
                      aria-label={`Open ${lead.name}`}
                      title={`Open ${lead.name}`}
                    >
                      <ArrowRight size={17} />
                    </Link>
                    <button
                      className="icon-button row-delete-button"
                      aria-label={`Delete ${lead.name}`}
                      title={`Delete ${lead.name}`}
                      onClick={async () => {
                        if (!window.confirm(`Delete ${lead.name}?`)) return;
                        try {
                          await dispatch(deleteLead(lead.id)).unwrap();
                          toast.success("Lead deleted");
                        } catch (error) {
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Failed to delete lead",
                          );
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {status === "loading" && (
                <tr>
                  <td colSpan={9} className="empty-state">
                    Loading enquiries...
                  </td>
                </tr>
              )}
              {status === "failed" && (
                <tr>
                  <td colSpan={9} className="empty-state">
                    {error ?? "Failed to load enquiries."}
                  </td>
                </tr>
              )}
              {status === "succeeded" && filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="empty-state">
                    No leads match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          Showing {filtered.length} of {items.length} leads
          <span>
            1–{filtered.length} of {items.length}
          </span>
        </div>
      </div>
      <Modal
        open={newLeadOpen}
        onClose={() => setNewLeadOpen(false)}
        title="New lead"
      >
        <div className="modal-form new-lead-form">
          <div className="modal-form-grid">
            <label>
              Name *
              <input
                value={newLead.name}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    name: e.target.value,
                  }))
                }
                placeholder="Lead name"
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={newLead.email}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    email: e.target.value,
                  }))
                }
                placeholder="Leave blank if no email"
              />
            </label>
          </div>
          <div className="modal-form-grid">
            <label>
              Phone *
              <input
                value={newLead.phone}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    phone: e.target.value,
                  }))
                }
                placeholder="9876543210"
              />
            </label>
            <label>
              Source
              <select
                value={newLead.source}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    source: e.target.value,
                  }))
                }
              >
                {[
                  "Manual/Other",
                  "Meta Form",
                  "Website",
                  "Referral",
                  "Google Ads",
                  "Instagram",
                ].map((source) => (
                  <option key={source}>{source}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="modal-form-grid">
            <label>
              Status
              <select
                value={newLead.status}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    status: e.target.value,
                  }))
                }
              >
                {[
                  "New",
                  "Contacted",
                  "Attempted Contact",
                  "Qualified",
                  "Proposal",
                  "Negotiation",
                  "Converted",
                  "Not Qualified",
                  "Junk",
                ].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>
              Assign To
              <select
                value={newLead.assignedTo}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    assignedTo: e.target.value,
                  }))
                }
              >
                {["Unassigned", "Vikram", "Ravi", "Ananya"].map((person) => (
                  <option key={person}>{person}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="modal-form-grid">
            <label>
              Date
              <input
                type="date"
                value={newLead.date}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    date: e.target.value,
                  }))
                }
              />
            </label>
            <label>
              Time
              <input
                type="time"
                value={newLead.time}
                onChange={(e) =>
                  setNewLead((current) => ({
                    ...current,
                    time: e.target.value,
                  }))
                }
              />
            </label>
          </div>
          <label>
            Destination
            <input
              value={newLead.destination}
              onChange={(e) =>
                setNewLead((current) => ({
                  ...current,
                  destination: e.target.value,
                }))
              }
              placeholder="Destination"
            />
          </label>
          <label>
            Message / Notes
            <textarea
              value={newLead.message}
              onChange={(e) =>
                setNewLead((current) => ({
                  ...current,
                  message: e.target.value,
                }))
              }
              placeholder="Optional notes..."
            />
          </label>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setNewLeadOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createLead}>Create lead</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
