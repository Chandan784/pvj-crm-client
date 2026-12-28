"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  Mail,
  Copy,
  MessageCircle,
  Plus,
  Send,
  FileText,
  CalendarDays,
  Tag,
  SlidersHorizontal,
  PhoneCall,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addLeadNote,
  addLeadTag,
  fetchEnquiries,
  removeLeadTag,
  setLeadCustomFields,
  setLeadAssignment,
  setLeadRemarks,
  setLeadSource,
  updateEnquiryStatus,
  updateLead,
} from "@/store/slices/leadsSlice";
import { addTask } from "@/store/slices/tasksSlice";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
const statuses = [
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
] as const;
export function LeadDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const leadsStatus = useAppSelector((s) => s.leads.status);
  const lead = useAppSelector((s) =>
    s.leads.items.find((item) => item.id === params.id),
  );
  useEffect(() => {
    if (leadsStatus === "idle") {
      dispatch(fetchEnquiries());
    }
  }, [dispatch, leadsStatus]);
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<"activity" | "calls">("activity");
  const [remarks, setRemarks] = useState(lead?.remarks ?? "");
  const [callSummary, setCallSummary] = useState("");
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("Today");
  const [taskAssignee, setTaskAssignee] = useState("Vikram");
  const [customFieldName, setCustomFieldName] = useState("");
  const [customFieldValue, setCustomFieldValue] = useState("");
  const [quotations, setQuotations] = useState<
    Array<{
      id: number;
      title?: string;
      status?: string;
      total_amount?: string;
    }>
  >([]);
  useEffect(() => {
    if (!params.id) return;
    let active = true;
    fetch(
      `https://api.primevistajourney.com/api/crm/leads/${params.id}/quotations`,
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (active && Array.isArray(result?.data)) setQuotations(result.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [params.id]);
  if (!lead)
    return (
      <div className="not-found">
        <h2>Lead not found</h2>
        <Button onClick={() => router.push("/leads")}>Back to leads</Button>
      </div>
    );
  const addNote = async () => {
    if (!note.trim()) return;
    const createdAt = new Date().toLocaleString();
    const newNote = {
      id: crypto.randomUUID(),
      text: note.trim(),
      author: "You",
      createdAt,
    };
    dispatch(addLeadNote({ id: lead.id, text: note.trim() }));
    await dispatch(
      updateLead({ ...lead, notes: [newNote, ...lead.notes] }),
    ).unwrap();
    setNote("");
    toast.success("Note added");
  };
  const copy = (value: string) => {
    navigator.clipboard.writeText(value);
    toast.success("Copied to clipboard");
  };
  return (
    <div className="detail-page">
      <div className="detail-topbar">
        <button className="back-link" onClick={() => router.push("/leads")}>
          <ArrowLeft size={16} /> Back to leads
        </button>
        <div className="header-actions">
          <button
            className="feedback-button"
            onClick={() => toast.info("Thanks! Feedback form opened")}
          >
            ☆ Feedback
          </button>
          <button
            className="icon-button"
            onClick={() =>
              toast.info("Lead options are available in the side panel")
            }
            aria-label="Lead options"
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>
      <h1 className="detail-title">{lead.name}</h1>
      <div className="detail-grid">
        <div className="detail-main">
          <Card className="form-response">
            <div className="section-card-heading">
              <b>Form Response</b>
              <span className="count-pill">5 fields</span>
              <span className="source-pill">{lead.source}</span>
              <button
                className="subtle-button"
                onClick={async () => {
                  const name = window.prompt("Name", lead.name)?.trim();
                  if (!name) return;
                  const phone =
                    window.prompt("Phone", lead.phone)?.trim() ?? lead.phone;
                  const email =
                    window.prompt("Email", lead.email)?.trim() ?? lead.email;
                  const company =
                    window.prompt("Destination", lead.company ?? "")?.trim() ??
                    lead.company;
                  await dispatch(
                    updateLead({ ...lead, name, phone, email, company }),
                  ).unwrap();
                  toast.success("Lead details updated");
                }}
              >
                <Pencil size={13} /> Edit
              </button>
            </div>
            <div className="form-response-fields">
              <div>
                <span>Name</span>
                <b>{lead.name}</b>
              </div>
              <div>
                <span>Phone</span>
                <b>{lead.phone}</b>
              </div>
              <div>
                <span>Email</span>
                <b>{lead.email || "-"}</b>
              </div>
              <div>
                <span>Destination</span>
                <b>{lead.company || "-"}</b>
              </div>
              <div>
                <span>Remarks</span>
                <b>{lead.remarks || "-"}</b>
              </div>
            </div>
          </Card>
          <Card className="notes-card">
            <div className="section-card-heading">
              <h2>
                <FileText size={17} /> Notes{" "}
                <span className="count-pill">{lead.notes.length}</span>
              </h2>
            </div>
            <div className="segmented-tabs">
              <button
                className={tab === "activity" ? "selected" : ""}
                onClick={() => setTab("activity")}
              >
                <FileText size={14} /> Note
              </button>
              <button
                className={tab === "calls" ? "selected" : ""}
                onClick={() => setTab("calls")}
              >
                <PhoneCall size={14} /> Log Call
              </button>
            </div>
            {tab === "activity" ? (
              <>
                <textarea
                  className="note-input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note about this lead..."
                />
                <div className="note-actions">
                  <Button onClick={addNote} disabled={!note.trim()}>
                    <Send size={14} /> Add Note
                  </Button>
                </div>
              </>
            ) : (
              <>
                <textarea
                  className="note-input"
                  value={callSummary}
                  onChange={(e) => setCallSummary(e.target.value)}
                  placeholder="Log call outcome and follow-up..."
                />
                <div className="note-actions">
                  <Button
                    onClick={() => {
                      if (!callSummary.trim()) return;
                      const createdAt = new Date().toLocaleString();
                      const callNote = {
                        id: crypto.randomUUID(),
                        text: `Call log: ${callSummary.trim()}`,
                        author: "You",
                        createdAt,
                      };
                      dispatch(
                        addLeadNote({
                          id: lead.id,
                          text: `Call log: ${callSummary.trim()}`,
                        }),
                      );
                      void dispatch(
                        updateLead({
                          ...lead,
                          notes: [callNote, ...lead.notes],
                        }),
                      );
                      setCallSummary("");
                      setTab("activity");
                      toast.success("Call logged");
                    }}
                    disabled={!callSummary.trim()}
                  >
                    <PhoneCall size={14} /> Log Call
                  </Button>
                </div>
              </>
            )}
            <div className="notes-list">
              {lead.notes.map((item) => (
                <div className="note-item" key={item.id}>
                  <span className="avatar avatar-dark">
                    {item.author.charAt(0)}
                  </span>
                  <div>
                    <b>{item.author}</b>
                    <small>{item.createdAt}</small>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="activity-card">
            <div className="section-card-heading">
              <h2>
                <CalendarDays size={17} /> Activity{" "}
                <span className="count-pill">{lead.activity.length}</span>
              </h2>
              <button className="subtle-button" onClick={() => setTab("calls")}>
                Call Log
              </button>
            </div>
            <div className="timeline">
              {lead.activity.map((item) => (
                <div className="timeline-item" key={item.id}>
                  <span className={`timeline-icon timeline-${item.kind}`}>
                    {item.kind === "task"
                      ? "◷"
                      : item.kind === "status"
                        ? "↔"
                        : item.kind === "assignment"
                          ? "♙"
                          : "▤"}
                  </span>
                  <div>
                    <b>{item.title}</b>
                    <p>{item.detail}</p>
                    <small>{item.createdAt}</small>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <aside className="detail-side">
          <Card className="contact-card">
            <div className="contact-heading">
              <span className="avatar avatar-large avatar-dark">
                {lead.name.charAt(0)}
              </span>
              <div>
                <b>{lead.name}</b>
                <small>{lead.date}, 11:39 am</small>
                <small>Updated recently</small>
              </div>
            </div>
            <div className="contact-line">
              <Phone size={16} />
              <span>{lead.phone}</span>
              <button onClick={() => copy(lead.phone)} aria-label="Copy phone">
                <Copy size={15} />
              </button>
              <a
                className="whatsapp-button"
                href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={16} />
              </a>
            </div>
            <div className="contact-line">
              <Mail size={16} />
              <span className="truncate">{lead.email}</span>
              <button onClick={() => copy(lead.email)} aria-label="Copy email">
                <Copy size={15} />
              </button>
            </div>
          </Card>
          <Card>
            <div className="side-card-heading">
              <b>QUOTATIONS</b>
              <div>
                <Button
                  size="small"
                  onClick={() => router.push(`/quotes?leadId=${lead.id}`)}
                >
                  <Plus size={14} /> Quote
                </Button>
              </div>
            </div>
            {quotations.length === 0 ? (
              <p className="empty-small">No quotations yet.</p>
            ) : (
              <div className="lead-quotations">
                {quotations.map((quotation) => (
                  <button
                    key={quotation.id}
                    onClick={() =>
                      router.push(
                        `/quotes?leadId=${lead.id}&quotationId=${quotation.id}`,
                      )
                    }
                  >
                    <span>
                      <b>#{quotation.id}</b>
                      <small>{quotation.status || "DRAFT"}</small>
                    </span>
                    {quotation.title || "Quotation"}
                  </button>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <div className="side-label">SOURCE</div>
            <select
              className="status-select"
              value={lead.source}
              onChange={async (e) => {
                const source = e.target.value as (typeof lead)["source"];
                dispatch(setLeadSource({ id: lead.id, source }));
                await dispatch(updateLead({ ...lead, source })).unwrap();
                toast.success("Source updated");
              }}
            >
              {[
                "Meta Form",
                "Website",
                "Referral",
                "Google Ads",
                "Instagram",
                "Manual",
                "Manual/Other",
              ].map((source) => (
                <option key={source}>{source}</option>
              ))}
            </select>
            <div className="side-label">STATUS</div>
            <select
              className="status-select"
              value={lead.status}
              onChange={async (e) => {
                try {
                  await dispatch(
                    updateEnquiryStatus({
                      id: lead.id,
                      status: e.target.value as (typeof statuses)[number],
                    }),
                  ).unwrap();
                  toast.success("Lead status updated");
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Failed to update lead status",
                  );
                }
              }}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <div className="side-label assigned-label">ASSIGNED TO</div>
            <div className="assigned-person">
              <span className="avatar avatar-small">
                {lead.assignedTo.charAt(0)}
              </span>
              <select
                value={lead.assignedTo}
                onChange={async (e) => {
                  const assignedTo = e.target.value;
                  dispatch(
                    setLeadAssignment({
                      id: lead.id,
                      assignedTo,
                    }),
                  );
                  await dispatch(updateLead({ ...lead, assignedTo })).unwrap();
                  toast.success("Assignee updated");
                }}
              >
                {["Unassigned", "Vikram", "Ravi", "Ananya"].map((person) => (
                  <option key={person}>{person}</option>
                ))}
              </select>
            </div>
          </Card>
          <Card>
            <div className="side-card-heading">
              <b>
                <CalendarDays size={15} /> TASKS
              </b>
              <button
                className="icon-button"
                onClick={() => setTaskOpen(true)}
                aria-label="Create task"
              >
                <Plus size={17} />
              </button>
            </div>
            <label className="task-line">
              <input type="checkbox" /> Follow up
            </label>
            <small className="task-meta">17 Dec, 10:00 am · Ravi</small>
          </Card>
          <Card>
            <div className="side-label">
              <Tag size={14} /> TAG
            </div>
            <div className="tag-list">
              {lead.tags.map((tag) => (
                <button
                  className="tag"
                  key={tag}
                  title={`Remove ${tag}`}
                  onClick={() => dispatch(removeLeadTag({ id: lead.id, tag }))}
                >
                  {tag}
                </button>
              ))}
              <button
                onClick={() => {
                  const tag = window.prompt("Tag name");
                  if (tag?.trim())
                    dispatch(addLeadTag({ id: lead.id, tag: tag.trim() }));
                }}
              >
                + Add tag
              </button>
            </div>
          </Card>
          <Card>
            <div className="side-label">REMARKS</div>
            <textarea
              className="remark-input"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Quick remark about this lead..."
            />
            <Button
              size="small"
              onClick={async () => {
                dispatch(setLeadRemarks({ id: lead.id, remarks }));
                await dispatch(updateLead({ ...lead, remarks })).unwrap();
                toast.success("Remarks saved");
              }}
            >
              Save remark
            </Button>
          </Card>
          <Card>
            <div className="side-label">
              <SlidersHorizontal size={14} /> CUSTOM FIELDS
            </div>
            {Object.entries(lead.customFields ?? {}).map(([key, value]) => (
              <div className="custom-field-row" key={key}>
                <b>{key}</b>
                <span>{value}</span>
              </div>
            ))}
            <input
              className="text-input"
              value={customFieldName}
              onChange={(e) => setCustomFieldName(e.target.value)}
              placeholder="Field name"
            />
            <input
              className="text-input"
              value={customFieldValue}
              onChange={(e) => setCustomFieldValue(e.target.value)}
              placeholder="Value"
            />
            <div className="custom-field-actions">
              <button
                onClick={async () => {
                  if (!customFieldName.trim()) return;
                  const customFields = {
                    ...(lead.customFields ?? {}),
                    [customFieldName.trim()]: customFieldValue,
                  };
                  dispatch(setLeadCustomFields({ id: lead.id, customFields }));
                  await dispatch(
                    updateLead({ ...lead, customFields }),
                  ).unwrap();
                  setCustomFieldName("");
                  setCustomFieldValue("");
                  toast.success("Custom field saved");
                }}
              >
                Save field
              </button>
            </div>
          </Card>
        </aside>
      </div>
      <Modal
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        title="Create task"
      >
        <div className="modal-form">
          <label>
            Task title
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task title..."
            />
          </label>
          <label>
            Due
            <select
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
            >
              {[
                "Today",
                "Tomorrow",
                "In 2 days",
                "Next week",
                "Next month",
              ].map((due) => (
                <option key={due}>{due}</option>
              ))}
            </select>
          </label>
          <label>
            Assignee
            <select
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
            >
              {["Vikram", "Ravi", "Ananya"].map((person) => (
                <option key={person}>{person}</option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setTaskOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!taskTitle.trim()) {
                  toast.error("Enter a task title");
                  return;
                }
                dispatch(
                  addTask({
                    id: crypto.randomUUID(),
                    title: taskTitle.trim(),
                    leadId: lead.id,
                    due: taskDue,
                    assignee: taskAssignee,
                    completed: false,
                    priority: "Medium",
                  }),
                );
                setTaskTitle("");
                setTaskOpen(false);
                toast.success("Task created");
              }}
            >
              Save
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
