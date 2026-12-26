"use client";

import { useRouter } from "next/navigation";
import Trampa from "@/components/trampa/Trampa";

/** Envuelve `Trampa` en modo independiente y vuelve al carrusel al terminar. */
export default function TrampaIndependiente() {
  const router = useRouter();
  return <Trampa animal="avispa" independiente alTerminar={() => router.push("/carrusel")} />;
}
