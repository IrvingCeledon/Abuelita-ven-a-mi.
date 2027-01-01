"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Trampa from "@/components/trampa/Trampa";
import { ANIMALES, type AnimalId } from "@/datos/animales";

/** Envuelve `Trampa` en modo independiente y vuelve al carrusel al terminar. */
export default function TrampaIndependiente() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const param = searchParams.get("animal");
  const animal: AnimalId = ANIMALES.some((a) => a.id === param) ? (param as AnimalId) : "avispa";

  return <Trampa animal={animal} independiente alTerminar={() => router.push("/carrusel")} />;
}
