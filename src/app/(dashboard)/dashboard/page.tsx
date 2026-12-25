"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { LeadsChart } from "@/components/dashboard/LeadsChart";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";

interface LiveLead {
  id: number;
  name: string;
  phone: string;
  source: string;
  status: string;
  lead_date: string;
  created_at: string;
}

const API_URL =
  process.env.NEXT_PUBLIC_LEADS_API_URL ??
  `${process.env.NEXT_PUBLIC_API_URL ?? "https://api.primevistajourney.com"}/api/crm/leads`;

export default function DashboardPage() {
  const [leads, setLeads] = useState<LiveLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All Time");

  useEffect(() => {
    let active = true;
    fetch(API_URL)
      .then(async (response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`);
        const result = (await response.json()) as {
          success?: boolean;
          data?: LiveLead[];
        };
        if (active) setLeads(Array.isArray(result.data) ? result.data : []);
      })
      .catch(() => {
        if (active) setLeads([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "All Time") return leads;
    const now = new Date();
    const start = new Date(now);
    if (filter === "Today") start.setHours(0, 0, 0, 0);
    else if (filter === "Yesterday") {
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return leads.filter((lead) => {
        const date = new Date(lead.lead_date ?? lead.created_at);
        return date >= start && date < end;
      });
    } else if (filter === "Last 7 days") start.setDate(start.getDate() - 7);
    else if (filter === "Last 30d" || filter === "This Month") {
      if (filter === "This Month") start.setDate(1);
      else start.setDate(start.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    }
    return leads.filter(
      (lead) => new Date(lead.lead_date ?? lead.created_at) >= start,
    );
  }, [filter, leads]);

  const qualified = filtered.filter(
    (lead) => lead.status?.toLowerCase() === "qualified",
  ).length;
  const converted = filtered.filter(
    (lead) => lead.status?.toLowerCase() === "converted",
  ).length;
  const today = new Date();
  const newToday = filtered.filter((lead) => {
    const date = new Date(lead.lead_date ?? lead.created_at);
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  }).length;

  const chartData = useMemo(() => {
    const points = new Map<string, number>();
    for (let i = 29; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      points.set(date.toISOString().slice(0, 10), 0);
    }
    filtered.forEach((lead) => {
      const date = new Date(lead.lead_date ?? lead.created_at);
      const key = date.toISOString().slice(0, 10);
      if (points.has(key)) points.set(key, (points.get(key) ?? 0) + 1);
    });
    return [...points].map(([key, count]) => ({
      day: new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      }),
      leads: count,
    }));
  }, [filtered]);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filtered.forEach((lead) =>
      counts.set(
        lead.status || "Unknown",
        (counts.get(lead.status || "Unknown") ?? 0) + 1,
      ),
    );
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [filtered]);

  return (
    <>
      <Header />
      <div className="dashboard-content">
        <div className="date-filters">
          {[
            "All Time",
            "Today",
            "Yesterday",
            "Last 7 days",
            "Last 30d",
            "This Month",
          ].map((value) => (
            <button
              key={value}
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <Card className="analytics-panel">
          {loading ? (
            <div className="empty-state">Loading live dashboard...</div>
          ) : (
            <>
              <div className="metrics-grid">
                <MetricCard
                  label="Total Leads"
                  value={String(filtered.length)}
                  icon="users"
                />
                <MetricCard
                  label="New Today"
                  value={String(newToday)}
                  icon="trend"
                  hint="Today"
                />
                <MetricCard
                  label="Qualified"
                  value={String(qualified)}
                  icon="star"
                />
                <MetricCard
                  label="Converted"
                  value={String(converted)}
                  icon="target"
                  hint={
                    filtered.length
                      ? `${Math.round((converted / filtered.length) * 100)}%`
                      : "0%"
                  }
                />
              </div>
              <div className="chart-heading">
                <b>Leads over time</b>
                <span>Last 30 Days</span>
              </div>
              <LeadsChart data={chartData} />
            </>
          )}
        </Card>
        <div className="dashboard-lower">
          <section className="recent-section">
            <div className="section-heading">
              <div>
                <h2>Recent Leads</h2>
                <p>Latest across your live pipeline</p>
              </div>
              <Link href="/leads">
                View all <ChevronRight size={15} />
              </Link>
            </div>
            <Card className="recent-card">
              <div className="recent-table-head">
                <span>LEAD</span>
                <span>STATUS</span>
                <span>SOURCE</span>
                <span>WHEN</span>
              </div>
              {filtered.slice(0, 5).map((lead) => (
                <Link
                  href={`/leads/${lead.id}`}
                  className="recent-row"
                  key={lead.id}
                >
                  <span className="recent-person">
                    <span className="avatar avatar-dark">
                      {lead.name?.[0] ?? "?"}
                    </span>
                    <span>
                      <b>{lead.name}</b>
                      <small>{lead.phone}</small>
                    </span>
                  </span>
                  <StatusBadge status={lead.status} />
                  <span className="source-pill">
                    {lead.source || "Unknown"}
                  </span>
                  <span className="muted-cell">
                    {lead.lead_date
                      ? new Date(lead.lead_date).toLocaleDateString()
                      : "-"}
                  </span>
                </Link>
              ))}
              {!loading && filtered.length === 0 && (
                <div className="empty-state">No live leads found.</div>
              )}
            </Card>
          </section>
          <aside className="dashboard-widgets">
            <Card>
              <h3>Where leads are</h3>
              <p className="widget-subtitle">By status</p>
              {statusCounts.map(([status, count]) => (
                <div className="status-summary" key={status}>
                  <span className="purple-dot" />
                  {status}
                  <b>{count}</b>
                  <small>
                    {filtered.length
                      ? Math.round((count / filtered.length) * 100)
                      : 0}
                    %
                  </small>
                </div>
              ))}
              {statusCounts.length === 0 && (
                <div className="empty-state">No status data.</div>
              )}
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}
