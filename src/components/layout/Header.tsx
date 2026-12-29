"use client";
import { useEffect, useState } from "react";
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
  const [greeting, setGreeting] = useState("Good morning");
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const update = () => {
      const current = new Date();
      setNow(current);
      const hour = Number(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          hourCycle: "h23",
        }).format(current),
      );
      setGreeting(
        hour < 12
          ? "Good morning"
          : hour < 17
            ? "Good afternoon"
            : hour < 21
              ? "Good evening"
              : "Good night",
      );
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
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
        <h1>{title ?? `${greeting}, Vikram`}</h1>
        <p>{subtitle ?? dateLabel}</p>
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
