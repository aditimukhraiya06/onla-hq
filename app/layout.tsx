import "./globals.css";
import Nav from "@/components/Nav";
import SwRegister from "@/components/SwRegister";

export const metadata = {
  title: "ONLA HQ",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ONLA HQ", statusBarStyle: "default" },
  icons: { icon: "/icon-192", apple: "/icon-192" },
};
export const viewport = { themeColor: "#8b5e3c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Nav />
        <main>{children}</main>
        <SwRegister />
      </body>
    </html>
  );
}
