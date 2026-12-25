"use client";
import { Menu, Star, Compass, ListChecks, Bell } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { setMobileSidebar } from "@/store/slices/uiSlice";
export function Header({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  const dispatch = useAppDispatch();
  return (
    <header className="top-header">
      <button
        className="icon-button mobile-menu"
        onClick={() => dispatch(setMobileSidebar(true))}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>
      <div className="header-title">
        <h1>{title ?? "Good afternoon, Vikram"}</h1>
        <p>{subtitle ?? "Wednesday, 16 December 2026"}</p>
      </div>
      <div className="header-actions">
        <button className="feedback-button">
          <Star size={17} /> Feedback
        </button>
        <button className="icon-button desktop-only" aria-label="Explore">
          <Compass size={19} />
        </button>
        <button className="icon-button desktop-only" aria-label="Tasks">
          <ListChecks size={19} />
        </button>
        <button
          className="icon-button notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <i />
        </button>
      </div>
    </header>
  );
}
