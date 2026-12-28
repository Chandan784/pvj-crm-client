"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (!sessionStorage.getItem("pvj.session")) {
        router.replace("/login");
        return;
      }
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [router]);
  if (!ready) return null;
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">{children}</main>
    </div>
  );
}
