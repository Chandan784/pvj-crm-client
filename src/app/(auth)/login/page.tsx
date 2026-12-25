"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LockKeyhole, Mail } from "lucide-react";
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("vikram@example.com");
  const [password, setPassword] = useState("");
  return (
    <main className="login-screen">
      <form
        className="login-card"
        onSubmit={(e) => {
          e.preventDefault();
          toast.success("Demo sign-in");
          router.push("/dashboard");
        }}
      >
        <div className="brand-mark login-brand">
          <span>F</span>
        </div>
        <h1>Welcome back</h1>
        <p>Sign in to your CRM workspace</p>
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
              placeholder="Enter your password"
            />
          </span>
        </label>
        <button className="button button-primary login-submit">Sign in</button>
        <small>
          Frontend demo only. Authentication will be connected to your separate
          backend.
        </small>
      </form>
    </main>
  );
}
