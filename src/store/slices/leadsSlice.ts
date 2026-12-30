import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { initialLeads } from "@/data/mock/leads";
import type { Lead, LeadStatus } from "../../types";

interface Enquiry {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  country_code?: string | null;
  source?: string | null;
  destination?: string | null;
  travelDate?: string | null;
  travelers?: number | null;
  budget?: number | null;
  message?: string | null;
  remarks?: string | null;
  status?: string | null;
  assigned_to?: string | null;
  subtag?: string | null;
  lead_date?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
  updatedAt?: string | null;
  updated_at?: string | null;
  custom_fields?: Record<string, string> | null;
}

interface LeadsState {
  items: Lead[];
  search: string;
  statusFilter: string;
  sourceFilter: string;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.primevistajourney.com";
const LEADS_API_URL =
  process.env.NEXT_PUBLIC_LEADS_API_URL ?? `${API_URL}/api/crm/leads`;

const statusMap: Record<string, LeadStatus> = {
  NEW: "New",
  "NOT CONTACTED": "Not Contacted",
  "ATTEMPTED CONTACT": "Attempted Contact",
  CONTACTED: "Contacted",
  "PRE-QUALIFIED": "Pre-Qualified",
  QUALIFIED: "Qualified",
  PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation",
  CONVERTED: "Converted",
  "NOT QUALIFIED": "Not Qualified",
  NOT_QUALIFIED: "Not Qualified",
  DISQUALIFIED: "Disqualified",
  JUNK: "Junk",
  LOST: "Lost",
};

const mapStatus = (status: string | null): LeadStatus =>
  statusMap[(status ?? "NEW").trim().toUpperCase()] ?? "New";

const mapEnquiryToLead = (enquiry: Enquiry): Lead => ({
  id: String(enquiry.id),
  name: enquiry.name,
  phone: enquiry.phone,
  email: enquiry.email ?? "",
  source: (enquiry.source === "Google"
    ? "Google Ads"
    : (enquiry.source ?? "Website")) as Lead["source"],
  status: mapStatus(enquiry.status ?? "NEW"),
  assignedTo: enquiry.assigned_to ?? "Unassigned",
  date: new Date(
    enquiry.lead_date ?? enquiry.created_at ?? enquiry.createdAt ?? "",
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }),
  company: enquiry.destination ?? undefined,
  remarks: enquiry.remarks ?? enquiry.message ?? undefined,
  customFields: enquiry.custom_fields ?? {},
  tags: [
    enquiry.subtag,
    enquiry.destination,
    ...(enquiry.travelers ? [`${enquiry.travelers} travelers`] : []),
  ].filter((tag): tag is string => Boolean(tag)),
  notes: [],
  activity: [],
});

export const fetchEnquiries = createAsyncThunk(
  "leads/fetchEnquiries",
  async () => {
    try {
      const response = await fetch(LEADS_API_URL);
      if (!response.ok) throw new Error(`API returned ${response.status}`);
      const result = (await response.json()) as {
        success: boolean;
        data: Enquiry[];
      };
      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("The enquiries API returned an invalid response");
      }
      const apiLeads = result.data.map(mapEnquiryToLead);
      return apiLeads.length > 0 ? apiLeads : initialLeads;
    } catch {
      return initialLeads;
    }
  },
);

export const updateEnquiryStatus = createAsyncThunk(
  "leads/updateEnquiryStatus",
  async ({ id, status }: { id: string; status: LeadStatus }) => {
    if (id.startsWith("local-") || id.startsWith("lead-")) {
      return { id, status };
    }
    const apiStatus =
      status === "Not Qualified"
        ? "NOT_QUALIFIED"
        : status.trim().toUpperCase().replaceAll(" ", "_");
    const response = await fetch(`${LEADS_API_URL}/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: apiStatus }),
    });
    if (!response.ok) {
      throw new Error(`Failed to update lead status (${response.status})`);
    }
    return { id, status };
  },
);

export interface NewEnquiry {
  name: string;
  phone: string;
  email?: string;
  destination?: string;
  travelDate?: string;
  travelers?: number;
  budget?: number;
  message?: string;
  status?: string;
  source?: string;
  assignedTo?: string;
  time?: string;
}

export const updateLead = createAsyncThunk(
  "leads/updateLead",
  async (lead: Lead) => {
    if (lead.id.startsWith("local-") || lead.id.startsWith("lead-")) {
      return lead;
    }
    const response = await fetch(`${LEADS_API_URL}/${lead.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        country_code: "+91",
        source: lead.source,
        status: lead.status,
        subtag: lead.tags.join(", "),
        remarks: lead.remarks ?? "",
        assigned_to: lead.assignedTo,
        lead_date: lead.date,
        custom_fields: lead.customFields ?? {},
        notes: lead.notes,
      }),
    });
    if (!response.ok) {
      throw new Error(`Failed to update lead (${response.status})`);
    }
    return lead;
  },
);

export const createEnquiry = createAsyncThunk(
  "leads/createEnquiry",
  async (enquiry: NewEnquiry) => {
    try {
      const response = await fetch(LEADS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(enquiry),
      });
      if (response.ok) {
        const result = (await response.json()) as
          { data?: Enquiry } | Enquiry | undefined;
        const created =
          result && "data" in result
            ? result.data
            : (result as Enquiry | undefined);
        if (created) return mapEnquiryToLead(created);
      }
    } catch {
      // Use a local lead when the API is unavailable or rejects the payload.
    }
    const now = new Date();
    return {
      id: `local-${now.getTime()}`,
      name: enquiry.name,
      phone: enquiry.phone,
      email: enquiry.email ?? "",
      source: (enquiry.source ?? "Manual/Other") as Lead["source"],
      status: mapStatus(enquiry.status ?? "NEW"),
      assignedTo: enquiry.assignedTo ?? "Unassigned",
      date: now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      company: enquiry.destination,
      remarks: enquiry.message,
      customFields: {},
      tags: [],
      notes: [],
      activity: [],
    };
  },
);

export const deleteLead = createAsyncThunk(
  "leads/deleteLead",
  async (id: string) => {
    if (!id.startsWith("local-") && !id.startsWith("lead-")) {
      const response = await fetch(`${LEADS_API_URL}/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Failed to delete lead (${response.status})`);
      }
    }
    return id;
  },
);

const initialState: LeadsState = {
  items: [],
  search: "",
  statusFilter: "All statuses",
  sourceFilter: "All sources",
  status: "idle",
  error: null,
};

const leadsSlice = createSlice({
  name: "leads",
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<string>) {
      state.statusFilter = action.payload;
    },
    setSourceFilter(state, action: PayloadAction<string>) {
      state.sourceFilter = action.payload;
    },
    addLead(state, action: PayloadAction<Lead>) {
      state.items.unshift(action.payload);
    },
    setLeadAssignment(
      state,
      action: PayloadAction<{ id: string; assignedTo: string }>,
    ) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead) lead.assignedTo = action.payload.assignedTo;
    },
    setLeadRemarks(
      state,
      action: PayloadAction<{ id: string; remarks: string }>,
    ) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead) lead.remarks = action.payload.remarks;
    },
    setLeadSource(
      state,
      action: PayloadAction<{ id: string; source: Lead["source"] }>,
    ) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead) lead.source = action.payload.source;
    },
    setLeadCustomFields(
      state,
      action: PayloadAction<{
        id: string;
        customFields: Record<string, string>;
      }>,
    ) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead) lead.customFields = action.payload.customFields;
    },
    addLeadTag(state, action: PayloadAction<{ id: string; tag: string }>) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead && !lead.tags.includes(action.payload.tag))
        lead.tags.push(action.payload.tag);
    },
    removeLeadTag(state, action: PayloadAction<{ id: string; tag: string }>) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead)
        lead.tags = lead.tags.filter((tag) => tag !== action.payload.tag);
    },
    addLeadNote(state, action: PayloadAction<{ id: string; text: string }>) {
      const lead = state.items.find((item) => item.id === action.payload.id);
      if (lead) {
        const createdAt = new Date().toLocaleString();
        lead.notes.unshift({
          id: crypto.randomUUID(),
          text: action.payload.text,
          author: "You",
          createdAt,
        });
        lead.activity.unshift({
          id: crypto.randomUUID(),
          title: "Note added",
          detail: action.payload.text,
          createdAt,
          kind: "note",
        });
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEnquiries.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchEnquiries.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
      })
      .addCase(fetchEnquiries.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load enquiries";
      })
      .addCase(updateEnquiryStatus.fulfilled, (state, action) => {
        const lead = state.items.find((item) => item.id === action.payload.id);
        if (lead) {
          const oldStatus = lead.status;
          lead.status = action.payload.status;
          lead.activity.unshift({
            id: crypto.randomUUID(),
            title: `Status changed from ${oldStatus} → ${lead.status}`,
            detail: "You",
            createdAt: new Date().toLocaleString(),
            kind: "status",
          });
        }
      })
      .addCase(createEnquiry.fulfilled, (state, action) => {
        if (action.payload) state.items.unshift(action.payload);
      })
      .addCase(deleteLead.fulfilled, (state, action) => {
        state.items = state.items.filter((lead) => lead.id !== action.payload);
      })
      .addCase(updateLead.fulfilled, (state, action) => {
        const index = state.items.findIndex(
          (item) => item.id === action.payload.id,
        );
        if (index >= 0) state.items[index] = action.payload;
      });
  },
});
export const {
  setSearch,
  setStatusFilter,
  setSourceFilter,
  addLead,
  setLeadAssignment,
  setLeadRemarks,
  setLeadSource,
  setLeadCustomFields,
  addLeadTag,
  removeLeadTag,
  addLeadNote,
} = leadsSlice.actions;
export default leadsSlice.reducer;
