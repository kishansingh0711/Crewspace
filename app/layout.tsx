import "./globals.css";
import "./design.css";
import CookieNotice from "@/components/CookieNotice";

export const metadata = {
  title: "CREWSPACE",
  description: "One space. Infinite possibilities.",
};

const theme = `try{document.documentElement.dataset.contrast=localStorage.getItem("contrast")||"normal";document.documentElement.dataset.motion=localStorage.getItem("motion")||"on";document.documentElement.dataset.theme=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}catch(e){}`;

export default function Root({ children }: { children: React.ReactNode }) {
  const token = process.env.NEXT_PUBLIC_CF_TOKEN;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          name="google-site-verification"
          content="tmmw-U27Km4UbzWWi4sEklh836bMuvB2cV-0x4YsVx0"
        />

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