"use client";
import { useEffect } from "react";
import { getUnread } from "@/app/actions";
export default function BrowserAlerts() {
  useEffect(() => {
    if (typeof Notification === "undefined") return;
    const tick = async () => {
      if (localStorage.getItem("browserAlerts") !== "on" || Notification.permission !== "granted") return;
      const since = Number(localStorage.getItem("alertSince"));
      if (!since) { localStorage.setItem("alertSince", String(Date.now())); return; }
      const list = await getUnread(since).catch(() => []);
      if (!list.length) return;
      localStorage.setItem("alertSince", String(Math.max(...list.map((n) => n.at)) + 1));
      list.forEach((n) => new Notification("CREWSPACE", { body: n.text }));
    };
    const i = setInterval(tick, 20000);
    return () => clearInterval(i);
  }, []);
  return null;
}
