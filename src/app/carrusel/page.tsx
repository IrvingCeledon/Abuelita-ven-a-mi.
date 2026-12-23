import type { Metadata } from "next";
import { Big_Shoulders, Figtree } from "next/font/google";
import Carrusel from "@/components/carrusel/Carrusel";

const titulo = Big_Shoulders({ variable: "--fuente-titulo", subsets: ["latin"], weight: "900" });
const texto = Figtree({ variable: "--fuente-texto", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "The five animals | Museum of Scams",
};

export default function PaginaCarrusel() {
  return (
    <main className={`${titulo.variable} ${texto.variable}`}>
      <Carrusel />
    </main>
  );
}
