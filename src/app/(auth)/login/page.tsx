"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LockKeyhole, Mail, ShieldCheck } from "lucide-react";

interface LocalMember {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Manager" | "Employee";
  password?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    const api = await fetch(
      "https://api.primevistajourney.com/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      },
    )
      .then(async (response) => {
        if (!response.ok) return null;
        try {
          return await response.json();
        } catch {
          return null;
        }
      })
      .catch(() => null);

    const members = JSON.parse(
      localStorage.getItem("crm.team") ?? "[]",
    ) as LocalMember[];
    const localMember =
      normalizedEmail === "admin@pvj.com" && password === "admin123"
        ? {
            id: "admin",
            name: "PVJ Admin",
            email: "admin@pvj.com",
            role: "Admin" as const,
          }
        : members.find(
            (member) =>
              member.email.toLowerCase() === normalizedEmail &&
              member.password === password,
          );

    const authenticated = api?.data ?? api?.user ?? api;
    const user =
      authenticated?.email || authenticated?.name ? authenticated : localMember;
    if (!user) {
      toast.error("Invalid email or password");
      setLoading(false);
      return;
    }
    const sessionUser = {
      id: user.id ?? localMember?.id ?? "api-user",
      name: user.name ?? localMember?.name ?? "PVJ User",
      email: user.email ?? normalizedEmail,
      role: user.role ?? localMember?.role ?? "Employee",
    };
    const token =
      api?.token ?? api?.data?.token ?? `pvj-local-${crypto.randomUUID()}`;
    sessionStorage.setItem(
      "pvj.session",
      JSON.stringify({ token, user: sessionUser }),
    );
    toast.success(`Welcome, ${sessionUser.name}`);
    router.replace("/dashboard");
  };

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={signIn}>
        <div className="login-logo">
          <ShieldCheck size={29} />
          <span>PVJ</span>
        </div>
        <h1>Prime Vista Journey CRM</h1>
        <p>Secure workspace sign-in</p>
        <label>
          Email address
          <span>
            <Mail size={16} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </span>
        </label>
        <label>
          Password
          <span>
            <LockKeyhole size={16} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </span>
        </label>
        <button
          className="button button-primary login-submit"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <small>Demo admin: admin@pvj.com / admin123</small>
      </form>
    </main>
  );
}
