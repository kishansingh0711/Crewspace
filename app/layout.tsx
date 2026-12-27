import "./globals.css";
import "./design.css";
import CookieNotice from "@/components/CookieNotice";

export const metadata = {
  metadataBase: new URL("https://getcrewspace.onrender.com"),

  title: "CREWSPACE — One space. Infinite possibilities.",

  description:
    "CREWSPACE brings projects, tasks, calendars, files, notes and team collaboration together in one organized workspace, helping teams plan work, stay connected and manage everyday productivity from a single place.",

  verification: {
    google: "tmmw-U27Km4UbzWWi4sEklh836bMuvB2cV-0x4YsVx0",
  },

  openGraph: {
    type: "website",
    siteName: "CREWSPACE",
    title: "CREWSPACE — One space. Infinite possibilities.",
    description:
      "CREWSPACE brings projects, tasks, calendars, files, notes and team collaboration together in one organized workspace, helping teams plan work, stay connected and manage everyday productivity from a single place.",
    url: "https://getcrewspace.onrender.com/",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "CREWSPACE — One space. Infinite possibilities.",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "CREWSPACE — One space. Infinite possibilities.",
    description:
      "CREWSPACE brings projects, tasks, calendars, files, notes and team collaboration together in one organized workspace, helping teams plan work, stay connected and manage everyday productivity from a single place.",
    images: ["/opengraph-image"],
  },
};

const theme = `try{document.documentElement.dataset.contrast=localStorage.getItem("contrast")||"normal";document.documentElement.dataset.motion=localStorage.getItem("motion")||"on";document.documentElement.dataset.theme=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}catch(e){}`;

export default function Root({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = process.env.NEXT_PUBLIC_CF_TOKEN;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />

        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&family=Instrument+Sans:wght@400;500;600;700&display=swap"
        />
      </head>

      <body>
        {children}
        <CookieNotice />

        {token && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token })}
          />
        )}
      </body>
    </html>
  );
}