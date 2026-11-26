import type { Metadata, Viewport } from "next";
import "./globals.css";

// Camouflage: the title never reveals the covert layer.
export const metadata: Metadata = {
  title: "FocusFlow — Productivity",
  description: "Tasks, notes, calendar, habits and focus sessions in one place.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0e0d22" },
    { media: "(prefers-color-scheme: light)", color: "#f6eef0" },
  ],
};

// Apply the saved appearance before first paint so there is no light/dark flash.
const themeBoot = `try{var s=JSON.parse(localStorage.getItem("focusflow-settings")||"{}").state||{};var a=s.appearance||"dark";if(a==="system")a=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=a}catch(e){document.documentElement.dataset.theme="dark"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
