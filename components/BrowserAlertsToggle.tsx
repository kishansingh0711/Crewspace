"use client";
import { useEffect, useState } from "react";
export default function BrowserAlertsToggle() {
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => setOn(localStorage.getItem("browserAlerts") === "on" && typeof Notification !== "undefined" && Notification.permission === "granted"), []);
  const enable = async () => {
    if (typeof Notification === "undefined") return setMsg("This browser does not support notifications.");
    if ((await Notification.requestPermission()) !== "granted") return setMsg("Permission was not granted. Allow notifications in your browser settings.");
    localStorage.setItem("browserAlerts", "on"); localStorage.setItem("alertSince", String(Date.now())); setOn(true); setMsg("");
  };
  const disable = () => { localStorage.setItem("browserAlerts", "off"); setOn(false); };
  return (
    <div className="stack" style={{ marginTop: 12 }}>
      <p>Browser alerts: <strong>{on ? "On" : "Off"}</strong></p>
      <button onClick={on ? disable : enable}>{on ? "Turn off browser alerts" : "Turn on browser alerts"}</button>
      <p className="muted" role="status">{msg || "Alerts appear only while a CREWSPACE tab is open in this browser."}</p>
    </div>
  );
}
