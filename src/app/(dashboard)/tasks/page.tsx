"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface CrmTask {
  id: string | number;
  title?: string;
  name?: string;
  assignee?: string;
  assigned_to?: string;
  due?: string;
  due_date?: string;
  completed?: boolean;
  lead_id?: string | number;
  lead_name?: string;
  leadName?: string;
  created_by?: string;
  description?: string;
  priority?: "Low" | "Medium" | "High";
}

const TASK_API =
  process.env.NEXT_PUBLIC_TASK_API_URL ??
  `${process.env.NEXT_PUBLIC_API_URL ?? "https://api.primevistajourney.com"}/api/crm/tasks`;

export default function TasksPage() {
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assignee, setAssignee] = useState("All");
  const [title, setTitle] = useState("");
  const [assignedTo, setAssignedTo] = useState("Vikram");
  const [leadName, setLeadName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<CrmTask["priority"]>("Medium");

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch(TASK_API);
      const result = (await response.json()) as {
        success?: boolean;
        data?: CrmTask[];
      };
      const apiTasks =
        response.ok && Array.isArray(result.data) ? result.data : [];
      const localTasks = JSON.parse(
        localStorage.getItem("pvj.tasks") ?? "[]",
      ) as CrmTask[];
      setTasks([...localTasks, ...apiTasks]);
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadTasks = async () => {
      try {
        const response = await fetch(TASK_API);
        const result = (await response.json()) as {
          success?: boolean;
          data?: CrmTask[];
        };
        if (active) {
          const apiTasks =
            response.ok && Array.isArray(result.data) ? result.data : [];
          const localTasks = JSON.parse(
            localStorage.getItem("pvj.tasks") ?? "[]",
          ) as CrmTask[];
          setTasks([...localTasks, ...apiTasks]);
        }
      } catch {
        if (active) setTasks([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadTasks();
    return () => {
      active = false;
    };
  }, []);

  const assignees = useMemo(
    () => [
      "All",
      ...new Set(
        tasks.map((task) => task.assigned_to || task.assignee).filter(Boolean),
      ),
    ],
    [tasks],
  );

  const visible = tasks.filter((task) => {
    const taskName = task.title || task.name || "";
    const taskAssignee = task.assigned_to || task.assignee || "";
    return (
      taskName.toLowerCase().includes(search.toLowerCase()) &&
      (assignee === "All" || taskAssignee === assignee)
    );
  });

  const createTask = async () => {
    if (!title.trim()) return;
    const localTask: CrmTask = {
      id: `local-${Date.now()}`,
      title: title.trim(),
      assigned_to: assignedTo,
      due: dueDate || "Today",
      lead_name: leadName || undefined,
      description: description || undefined,
      priority,
      created_by: "Vikram",
    };
    try {
      const response = await fetch(TASK_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          assigned_to: assignedTo,
          due: dueDate || "Today",
          lead_name: leadName || undefined,
          description: description || undefined,
          priority,
          created_by: "Vikram",
        }),
      });
      if (response.ok) {
        await load();
      } else {
        setTasks((current) => {
          const next = [localTask, ...current];
          localStorage.setItem(
            "pvj.tasks",
            JSON.stringify(
              next.filter((task) => String(task.id).startsWith("local-")),
            ),
          );
          return next;
        });
      }
    } catch {
      setTasks((current) => {
        const next = [localTask, ...current];
        localStorage.setItem(
          "pvj.tasks",
          JSON.stringify(
            next.filter((task) => String(task.id).startsWith("local-")),
          ),
        );
        return next;
      });
    }
    setTitle("");
    setLeadName("");
    setDueDate("");
    setDescription("");
    setPriority("Medium");
  };

  const toggleTask = async (task: CrmTask) => {
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, completed: !item.completed } : item,
      ),
    );
    try {
      await fetch(`${TASK_API}/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !task.completed }),
      });
    } catch {
      // Redux/local UI remains usable if the task API is unavailable.
    }
  };

  return (
    <>
      <Header
        title="Tasks"
        subtitle="Plan work and track ownership across the team."
      />
      <div className="tasks-page">
        <div className="page-heading-row">
          <div>
            <h1>Tasks</h1>
            <p>{tasks.filter((task) => !task.completed).length} open tasks</p>
          </div>
        </div>
        <Card className="task-composer">
          <div className="task-composer-grid">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
            />
            <input
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Related lead"
            />
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              {["Vikram", "Ravi", "Ananya"].map((person) => (
                <option key={person}>{person}</option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as CrmTask["priority"])
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task details"
            />
          </div>
          <Button onClick={createTask}>
            <Plus size={16} /> Add task
          </Button>
        </Card>
        <div className="task-toolbar">
          <label className="search-field">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
            />
          </label>
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          >
            {assignees.map((person) => (
              <option key={person as string}>{person as string}</option>
            ))}
          </select>
        </div>
        <Card className="task-list">
          {loading && <div className="empty-state">Loading tasks...</div>}
          {!loading &&
            visible.map((task) => (
              <div
                className={`task-row ${task.completed ? "completed" : ""}`}
                key={task.id}
              >
                <button
                  className="task-check"
                  onClick={() => void toggleTask(task)}
                  aria-label="Toggle task"
                >
                  {task.completed && <Check size={14} />}
                </button>
                <div>
                  <b>{task.title || task.name}</b>
                  <small>
                    {task.assigned_to || task.assignee || "Unassigned"} ·{" "}
                    {task.due || task.due_date || "No due date"}
                  </small>
                  {(task.lead_name || task.leadName || task.lead_id) && (
                    <small>
                      Lead:{" "}
                      {task.lead_name || task.leadName || `#${task.lead_id}`}
                    </small>
                  )}
                  {task.description && (
                    <p className="task-description">{task.description}</p>
                  )}
                  {task.priority && (
                    <span
                      className={`task-priority priority-${task.priority.toLowerCase()}`}
                    >
                      {task.priority}
                    </span>
                  )}
                </div>
              </div>
            ))}
          {!loading && visible.length === 0 && (
            <div className="empty-state">No tasks match this view.</div>
          )}
        </Card>
      </div>
    </>
  );
}
