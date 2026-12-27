import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "CREWSPACE — One space. Infinite possibilities.";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#141311",
          color: "#f4f1ee",
          padding: "65px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              background: "#c8453a",
            }}
          />
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: 5 }}>
            CREWSPACE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <span style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>
            One space.
          </span>
          <span
            style={{
              fontSize: 76,
              fontWeight: 700,
              color: "#f7796a",
              lineHeight: 1.1,
            }}
          >
            Infinite possibilities.
          </span>
          <span style={{ fontSize: 25, color: "#a7a4a0" }}>
            Projects · Tasks · Calendar · Team Collaboration
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #45413d",
            paddingTop: 22,
            fontSize: 19,
            color: "#a7a4a0",
          }}
        >
          <span>CREWSPACE</span>
          <span>getcrewspace.onrender.com</span>
        </div>
      </div>
    ),
    { ...size }
  );
}