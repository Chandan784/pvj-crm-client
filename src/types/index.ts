export type LeadStatus =
  | "New"
  | "Not Contacted"
  | "Attempted Contact"
  | "Contacted"
  | "Pre-Qualified"
  | "Qualified"
  | "Proposal"
  | "Negotiation"
  | "Converted"
  | "Not Qualified"
  | "Disqualified"
  | "Junk"
  | "Lost";
export type LeadSource =
  | "Meta Form"
  | "Website"
  | "Referral"
  | "Google Ads"
  | "Instagram"
  | "Manual"
  | "Manual/Other";
export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: LeadSource;
  status: LeadStatus;
  assignedTo: string;
  date: string;
  company?: string;
  remarks?: string;
  customFields?: Record<string, string>;
  tags: string[];
  notes: { id: string; text: string; author: string; createdAt: string }[];
  activity: {
    id: string;
    title: string;
    detail: string;
    createdAt: string;
    kind: "note" | "status" | "task" | "assignment";
  }[];
}
export interface Task {
  id: string;
  title: string;
  leadId?: string;
  due: string;
  assignee: string;
  completed: boolean;
  priority: "Low" | "Medium" | "High";
}
