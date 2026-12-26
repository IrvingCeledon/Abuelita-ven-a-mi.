import type { Metadata } from "next";
import TrampaIndependiente from "./TrampaIndependiente";

export const metadata: Metadata = {
  title: "Find the trap | Museum of Scams",
};

/** Ruta directa para probar el juego de la avispa sin pasar por la portada ni el carrusel. */
export default function PaginaTrampa() {
  return (
    <main>
      <TrampaIndependiente />
    </main>
  );
}
