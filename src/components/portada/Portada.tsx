"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Marca from "@/components/base/Marca";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import Carrusel from "@/components/carrusel/Carrusel";
import type { Entrada } from "@/components/carrusel/estado";
import estilos from "./portada.module.css";
import { GUION, type Viaje } from "./guion";

const EscenaPortada = dynamic(() => import("./EscenaPortada"), { ssr: false });

/**
 * La página de inicio: portada y carrusel en una sola escena.
 * Se entra al museo por la pantalla del estafador, y el scroll mueve todo.
 *
 * - Pone el título y decide en qué `momento` vamos.
 * - Lo 3D está en `EscenaPortada.tsx`, y los tiempos en {@link GUION}.
 */
export default function Portada() {
  const seccion = useRef<HTMLDivElement>(null);
  const viaje = useRef<Viaje>({ avance: -1, sinMovimiento: false });
  const entrada = useRef<Entrada>({ camaraLista: false, adentro: false, llega: 0, cierre: 0 });
  const sinMovimiento = useSinMovimiento();
  const [momento, setMomento] = useState<"inicio" | "viaje" | "carrusel">("inicio");

  /** Con cada scroll revisa si toca ver el título, el viaje o el carrusel. */
  useEffect(() => {
    const alBajar = () => {
      if (!seccion.current) return;
      const { top, height } = seccion.current.getBoundingClientRect();
      const avance = -top / (height - window.innerHeight);
      if (avance < GUION.quitarTitulo) setMomento("inicio");
      else if (avance < GUION.carruselListo) setMomento("viaje");
      else setMomento("carrusel");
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
          <EscenaPortada
            seccion={seccion}
            viaje={viaje}
            entrada={entrada}
            sinMovimiento={sinMovimiento}
          />
        </Carrusel>
        <div className={estilos.inicio} data-visible={momento === "inicio"}>
          <Marca />
          <h1 className={estilos.titulo}>Someone is texting your grandma.</h1>
          <p className={estilos.baja}>Scroll to see who</p>
        </div>
      </div>
    </div>
  );
}
