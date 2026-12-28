"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ListTodo,
  Settings,
  ReceiptText,
  X,
  PanelLeftClose,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toggleSidebar, setMobileSidebar } from "@/store/slices/uiSlice";

const mainNav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Tasks", href: "/tasks", icon: ListTodo },
  { label: "Quotes", href: "/quotes", icon: ReceiptText },
  { label: "Settings", href: "/settings", icon: Settings },
];
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { sidebarCollapsed, mobileSidebarOpen } = useAppSelector((s) => s.ui);
  return (
    <>
      {mobileSidebarOpen && (
        <button
          aria-label="Close menu overlay"
          className="mobile-overlay"
          onClick={() => dispatch(setMobileSidebar(false))}
        />
      )}
      <aside
        className={`sidebar ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${mobileSidebarOpen ? "sidebar-mobile-open" : ""}`}
      >
        <div className="brand-row">
          <Link href="/dashboard" className="brand-mark" aria-label="CRM home">
            <span>PVJ</span>
          </Link>
          <button
            className="icon-button mobile-close"
            onClick={() => dispatch(setMobileSidebar(false))}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="side-nav">
          {mainNav.map(({ label, href, icon: Icon }) => {
            const active =
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                title={sidebarCollapsed ? label : undefined}
                onClick={() => dispatch(setMobileSidebar(false))}
                className={`nav-link ${active ? "active" : ""}`}
              >
                <Icon size={19} strokeWidth={2} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <button
          className="nav-link sidebar-signout"
          onClick={() => {
            sessionStorage.removeItem("pvj.session");
            router.replace("/login");
          }}
        >
          <LogOut size={19} />
          <span>Sign out</span>
        </button>
        <button
          className="collapse-button"
          onClick={() => dispatch(toggleSidebar())}
          aria-label="Collapse sidebar"
        >
          <PanelLeftClose size={17} />
        </button>
      </aside>
    </>
  );
}
