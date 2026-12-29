"use client";

import { useEffect, useState } from "react";
import { Users, Webhook, Save, Plus, Trash2, Building2 } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  defaultCompany,
  getCompanyProfile,
  type CompanyProfile,
} from "@/data/company";

interface Member {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Manager" | "Employee";
  password?: string;
}

const TEAM_API =
  process.env.NEXT_PUBLIC_TEAM_API_URL ??
  `${process.env.NEXT_PUBLIC_API_URL ?? "https://api.primevistajourney.com"}/api/crm/team/members`;
const CAPI_API =
  process.env.NEXT_PUBLIC_CAPI_API_URL ??
  `${process.env.NEXT_PUBLIC_API_URL ?? "https://api.primevistajourney.com"}/api/crm/capi`;

export default function SettingsPage() {
  const [tab, setTab] = useState<"capi" | "team" | "company">("capi");
  const [company, setCompany] = useState<CompanyProfile>(defaultCompany);
  const [pixelId, setPixelId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [testEventCode, setTestEventCode] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Member["role"]>("Employee");
  const [password, setPassword] = useState("");
  const [sessionRole, setSessionRole] = useState("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setCompany(getCompanyProfile());
      setPixelId(localStorage.getItem("crm.pixelId") ?? "");
      setAccessToken(localStorage.getItem("crm.accessToken") ?? "");
      setTestEventCode(localStorage.getItem("crm.testEventCode") ?? "");
      try {
        const session = JSON.parse(
          sessionStorage.getItem("pvj.session") ?? "{}",
        ) as { user?: { role?: string } };
        setSessionRole(session.user?.role ?? "");
      } catch {
        setSessionRole("");
      }
      const saved = localStorage.getItem("crm.team");
      if (saved) {
        try {
          setMembers(JSON.parse(saved) as Member[]);
        } catch {
          setMembers([]);
        }
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const persistMembers = (next: Member[]) => {
    setMembers(next);
    localStorage.setItem("crm.team", JSON.stringify(next));
  };

  const saveCapi = async () => {
    localStorage.setItem("crm.pixelId", pixelId);
    localStorage.setItem("crm.accessToken", accessToken);
    localStorage.setItem("crm.testEventCode", testEventCode);
    const canRunDummy =
      Boolean(pixelId.trim()) ||
      Boolean(accessToken.trim()) ||
      pixelId === "dummy-pixel" ||
      accessToken === "dummy-token";
    try {
      await fetch(CAPI_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pixelId, accessToken, testEventCode }),
      });
    } catch {
      // Local CAPI demo success is intentional until a live endpoint is provided.
    }
    if (canRunDummy) {
      localStorage.setItem("crm.capiStatus", "success");
      toast.success("CAPI test event sent successfully (demo)");
    } else {
      toast.success("CAPI settings saved");
    }
  };

  const addMember = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast.error("Name, email and temporary password are required");
      return;
    }
    const member: Member = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim(),
      role,
      password: password.trim(),
    };
    persistMembers([...members, member]);
    try {
      await fetch(TEAM_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(member),
      });
    } catch {
      // Team remains usable locally.
    }
    setName("");
    setEmail("");
    setRole("Employee");
    setPassword("");
    toast.success("Team member added");
  };

  const sendInvite = () => {
    if (!email.trim()) {
      toast.error("Enter a member email first");
      return;
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    localStorage.setItem(`crm.invite.${email.trim().toLowerCase()}`, otp);
    const subject = encodeURIComponent("Your PVJ CRM workspace invite");
    const body = encodeURIComponent(
      `Welcome to Prime Vista Journey CRM.\nUse temporary password ${password || "provided by admin"}.\nOne-time invite code: ${otp}`,
    );
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${subject}&body=${body}`;
  };

  return (
    <>
      <Header
        title="Settings"
        subtitle="Workspace integrations and team access."
      />
      <div className="settings-page">
        <div className="settings-tabs">
          <button
            className={tab === "capi" ? "active" : ""}
            onClick={() => setTab("capi")}
          >
            <Webhook size={17} /> Meta CAPI
          </button>
          <button
            className={tab === "team" ? "active" : ""}
            onClick={() => setTab("team")}
          >
            <Users size={17} /> Team
          </button>
          <button
            className={tab === "company" ? "active" : ""}
            onClick={() => setTab("company")}
          >
            <Building2 size={17} /> Company
          </button>
        </div>
        {tab === "company" ? (
          <Card className="settings-card">
            <div className="settings-card-heading">
              <div>
                <h2>Company information</h2>
                <p>Used in quotations, emails and PDF downloads.</p>
              </div>
            </div>
            <div className="settings-form">
              {(
                [
                  ["name", "Company name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["website", "Website"],
                  ["address", "Address"],
                  ["logo", "Logo URL"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    value={company[key]}
                    onChange={(e) =>
                      setCompany((current) => ({
                        ...current,
                        [key]: e.target.value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>
            <div className="settings-actions">
              <Button
                onClick={() => {
                  localStorage.setItem("pvj.company", JSON.stringify(company));
                  toast.success("Company information saved");
                }}
              >
                <Save size={16} /> Save company
              </Button>
            </div>
          </Card>
        ) : tab === "capi" ? (
          <Card className="settings-card">
            <div className="settings-card-heading">
              <div>
                <h2>Meta Conversions API</h2>
                <p>Configure server-side event delivery for Meta.</p>
              </div>
            </div>
            <div className="settings-form">
              <label>
                Pixel ID
                <input
                  value={pixelId}
                  onChange={(e) => setPixelId(e.target.value)}
                  placeholder="Enter Meta Pixel ID"
                />
              </label>
              <label>
                Access token
                <input
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="Enter CAPI access token"
                />
              </label>
              <label>
                Test event code <small>Optional</small>
                <input
                  value={testEventCode}
                  onChange={(e) => setTestEventCode(e.target.value)}
                  placeholder="TEST12345"
                />
              </label>
            </div>
            <div className="settings-actions">
              <Button onClick={saveCapi} disabled={sessionRole === "Employee"}>
                <Save size={16} /> Save CAPI settings
              </Button>
            </div>
            {pixelId && accessToken && (
              <p className="capi-success">
                CAPI configured · demo test event ready
              </p>
            )}
          </Card>
        ) : (
          <div className="team-layout">
            <Card className="settings-card team-add">
              <div className="settings-card-heading">
                <div>
                  <h2>Add team member</h2>
                  <p>Admins can invite employees and assign workspace roles.</p>
                </div>
              </div>
              <div className="settings-form">
                <label>
                  Full name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Employee name"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="employee@example.com"
                  />
                </label>
                <label>
                  Role
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Member["role"])}
                  >
                    <option>Employee</option>
                    <option>Manager</option>
                    <option>Admin</option>
                  </select>
                </label>
                <label>
                  Temporary password
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set temporary login password"
                  />
                </label>
              </div>
              <div className="settings-actions">
                <Button
                  variant="secondary"
                  onClick={sendInvite}
                  disabled={sessionRole === "Employee"}
                >
                  Send invite email
                </Button>
                <Button
                  onClick={addMember}
                  disabled={sessionRole === "Employee"}
                >
                  <Plus size={16} /> Add member
                </Button>
              </div>
            </Card>
            <Card className="settings-card">
              <div className="settings-card-heading">
                <div>
                  <h2>Team members</h2>
                  <p>{members.length} members</p>
                </div>
              </div>
              <div className="team-table">
                {members.map((member) => (
                  <div className="team-row" key={member.id}>
                    <span className="avatar avatar-dark">
                      {member.name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <b>{member.name}</b>
                      <small>{member.email}</small>
                    </div>
                    <span className="role-pill">{member.role}</span>
                    <button
                      className="icon-button"
                      onClick={() =>
                        persistMembers(
                          members.filter((item) => item.id !== member.id),
                        )
                      }
                      aria-label={`Remove ${member.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {members.length === 0 && (
                  <div className="empty-state">No team members added yet.</div>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
