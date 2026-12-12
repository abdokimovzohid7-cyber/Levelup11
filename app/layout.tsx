import type { Metadata } from "next";
import "./globals.css";
import AppErrorBoundary from "@/app/components/AppErrorBoundary";
import FirebaseBootSync from "@/app/components/FirebaseBootSync";
import MobileBottomNav from "@/app/components/MobileBottomNav";
import WinterSnowfall from "@/app/components/WinterSnowfall";

export const metadata: Metadata = {
  title: "LEVEL Academy — Bilim sari yangi ufqlarga yöl",
  description:
    "Kompyuter savodxonligi, Office dasturlari, AI mutaxassisi va Ingliz tili böyiça zamonaviy anime-ilhomlantirilgan ta’lim platformasi.",
  openGraph: {
    title: "LEVEL Academy — Bilim sari yangi ufqlarga yöl",
    description:
      "Kompyuter savodxonligi, Office dasturlari, AI mutaxassisi va Ingliz tili böyiça zamonaviy ta’lim platformasi.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('level-academy-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <WinterSnowfall />
        <FirebaseBootSync />
        <AppErrorBoundary>
          {children}
          <MobileBottomNav />
        </AppErrorBoundary>
      </body>
    </html>
  );
}
