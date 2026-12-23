"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import Carrusel from "@/components/carrusel/Carrusel";
import type { Entrada } from "@/components/carrusel/estado";
import estilos from "./portada.module.css";
import type { Viaje } from "./viaje";

const Escena = dynamic(() => import("./Escena"), { ssr: false });

/** Portada y carrusel en una sola escena: se entra al museo por la pantalla del estafador. */
export default function Portada() {
  const seccion = useRef<HTMLDivElement>(null);
  const viaje = useRef<Viaje>({ p: -1, sinMovimiento: false });
  const entrada = useRef<Entrada>({ adentro: false, llega: 0, cierre: 0 });
  const sinMovimiento = useSinMovimiento();
  const [momento, setMomento] = useState<"inicio" | "viaje" | "carrusel">("inicio");

  useEffect(() => {
    const alBajar = () => {
      if (!seccion.current) return;
      const { top, height } = seccion.current.getBoundingClientRect();
      const avance = -top / (height - window.innerHeight);
      setMomento(avance < 0.05 ? "inicio" : avance < 0.95 ? "viaje" : "carrusel");
    };
    alBajar();
    window.addEventListener("scroll", alBajar, { passive: true });
    window.addEventListener("resize", alBajar);
    return () => {
      window.removeEventListener("scroll", alBajar);
      window.removeEventListener("resize", alBajar);
    };
  }, []);

  return (
    <div ref={seccion} className={estilos.seccion}>
      <div className={estilos.vista}>
        <Carrusel entrada={entrada} listo={momento === "carrusel"}>
          <Escena seccion={seccion} viaje={viaje} entrada={entrada} sinMovimiento={sinMovimiento} />
        </Carrusel>
        <div className={estilos.inicio} data-visible={momento === "inicio"}>
          <p className={estilos.marca}>Museum of Scams</p>
          <h1 className={estilos.titulo}>Someone is texting your grandma.</h1>
          <p className={estilos.baja}>Scroll to see who</p>
        </div>
      </div>
    </div>
  );
}
