import type { Metadata } from "next";
import Carrusel from "@/components/carrusel/Carrusel";

export const metadata: Metadata = {
  title: "The five animals | Museum of Scams",
};

export default function PaginaCarrusel() {
  return (
    <main>
      <Carrusel />
    </main>
  );
}
