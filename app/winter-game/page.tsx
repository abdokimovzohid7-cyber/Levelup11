import type { Metadata } from "next";
import WinterCourierGame from "@/app/components/WinterCourierGame";

export const metadata: Metadata = {
  title: "Yangi Yil Kuryeri 3D — LEVEL Academy",
  description:
    "Coca-Cola bayram çanasini boşqaring, Yangi Yil şirinliklarini yiğing va 1-yanvar kurslari uçun 3%–20% çegirma promokodlarini yutib oling.",
};

export default function WinterGamePage() {
  return (
    <main className="wg-page-root">
      <WinterCourierGame />
    </main>
  );
}
