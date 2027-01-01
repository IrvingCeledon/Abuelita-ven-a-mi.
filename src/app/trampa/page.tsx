import type { Metadata } from "next";
import { Suspense } from "react";
import TrampaIndependiente from "./TrampaIndependiente";

export const metadata: Metadata = {
  title: "Find the trap | Museum of Scams",
};

/**
 * Ruta directa para probar las trampas sin pasar por la portada ni el carrusel.
 * Soporta `?animal=avispa`, `?animal=serpiente` o `?animal=rata` (por defecto `avispa`).
 */
export default function PaginaTrampa() {
  return (
    <main>
      <Suspense fallback={null}>
        <TrampaIndependiente />
      </Suspense>
    </main>
  );
}
