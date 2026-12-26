import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "CREWSPACE", short_name: "CREWSPACE", description: "One space. Infinite possibilities.", start_url: "/", display: "standalone", background_color: "#292B2E", theme_color: "#292B2E", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
