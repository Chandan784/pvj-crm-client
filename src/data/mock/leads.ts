import type { Lead, Task } from "../../types";

export const initialLeads: Lead[] = [
  {
    id: "lead-001", name: "Vikram", phone: "+91 93102 95635",
    email: "info.primevistajourney@gmail.com", source: "Meta Form",
    status: "Qualified", assignedTo: "Vikram", date: "15 Dec 2026",
    company: "Prime Vista Journey", remarks: "Interested in website development",
    tags: ["Website", "Hot Lead"],
    notes: [
      { id: "n1", text: "gehgtgdf", author: "Vikram", createdAt: "15 Dec 2026, 11:47 am" },
      { id: "n2", text: "Follow up about yrequirements", author: "Vikram", createdAt: "15 Dec 2026, 11:43 am" }
    ],
    activity: [
      { id: "a1", title: "Task added: Follow up", detail: "Due 17 Dec, 10:00 · for Ravi", createdAt: "15 Dec 2026, 12:25 pm", kind: "task" },
      { id: "a2", title: "Co-owner set to Ravi", detail: "Vikram", createdAt: "15 Dec 2026, 12:22 pm", kind: "assignment" },
      { id: "a3", title: "Status changed from Contacted → Qualified", detail: "Vikram", createdAt: "15 Dec 2026, 11:47 am", kind: "status" },
      { id: "a4", title: "Note added", detail: "Follow up about requirements", createdAt: "15 Dec 2026, 11:43 am", kind: "note" }
    ]
  },
  {
    id: "lead-002", name: "Ananya Das", phone: "+91 98765 43210",
    email: "ananya@example.com", source: "Website", status: "New",
    assignedTo: "Ravi", date: "16 Dec 2026", company: "Das Wellness",
    tags: ["New"], notes: [], activity: []
  },
  {
    id: "lead-003", name: "Rahul Sharma", phone: "+91 91234 56789",
    email: "rahul@example.com", source: "Referral", status: "Contacted",
    assignedTo: "Vikram", date: "14 Dec 2026", company: "RS Consulting",
    tags: ["Follow-up"], notes: [], activity: []
  }
];

export const initialTasks: Task[] = [
  { id: "task-1", title: "Follow up", leadId: "lead-001", due: "17 Dec, 10:00 am", assignee: "Ravi", completed: false, priority: "High" },
  { id: "task-2", title: "Send proposal", leadId: "lead-003", due: "18 Dec, 02:00 pm", assignee: "Vikram", completed: false, priority: "Medium" }
];
