"use client";
import "@livekit/components-styles";
import { LiveKitRoom, PreJoin, VideoConference } from "@livekit/components-react";
import type { LocalUserChoices } from "@livekit/components-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function Room({ meetingId, name }: { meetingId: string; name: string }) {
  const router = useRouter();
  const [choices, setChoices] = useState<LocalUserChoices | null>(null);
  const [conn, setConn] = useState<{ token: string; url: string } | null>(null);
  const [error, setError] = useState("");
  const join = async (v: LocalUserChoices) => {
    setError("");
    const r = await fetch(`/api/meetings/${meetingId}/token`).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r?.ok || !j?.token) return setError(j?.error ?? "Could not join the meeting.");
    setChoices(v); setConn(j);
  };
  if (conn && choices)
    return (
      <div data-lk-theme="default" style={{ height: "80vh" }}>
        <LiveKitRoom token={conn.token} serverUrl={conn.url} connect options={{ singlePeerConnection: false }} video={choices.videoEnabled ? { deviceId: choices.videoDeviceId } : false} audio={choices.audioEnabled ? { deviceId: choices.audioDeviceId } : false} onDisconnected={() => router.push("/meetings")}>
          <VideoConference />
        </LiveKitRoom>
      </div>
    );
  return <div data-lk-theme="default"><PreJoin defaults={{ username: name }} onSubmit={join} onError={(e) => setError(e.message)} /><p className="error" role="alert">{error}</p></div>;
}
