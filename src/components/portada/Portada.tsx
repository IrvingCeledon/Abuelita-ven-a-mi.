"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const viaje = useRef<Viaje>({ avance: -1, sinMovimiento: false, bloqueado: false });
  const entrada = useRef<Entrada>({ camaraLista: false, adentro: false, llega: 0, cierre: 0 });
  const sinMovimiento = useSinMovimiento();
  const [momento, setMomento] = useState<"inicio" | "viaje" | "carrusel">("inicio");
  const [animalAbierto, setAnimalAbierto] = useState(false);
  const bloqueadoRef = useRef(false);
  const estuvoAbiertoRef = useRef(false);

  const sincronizarMomento = useCallback(() => {
    if (bloqueadoRef.current || !seccion.current) return;
    const { top, height } = seccion.current.getBoundingClientRect();
    const recorrido = height - window.innerHeight;
    const avance = recorrido > 0 ? -top / recorrido : 1;
    if (avance < GUION.quitarTitulo) setMomento("inicio");
    else if (avance < GUION.carruselListo) setMomento("viaje");
    else setMomento("carrusel");
  }, []);

  const alCambiarAnimalAbierto = useCallback((abierto: boolean) => {
    if (abierto) {
      bloqueadoRef.current = true;
      viaje.current.bloqueado = true;
    }
    setAnimalAbierto(abierto);
  }, []);

  /** Con cada scroll revisa si toca ver el título, el viaje o el carrusel. */
  useEffect(() => {
    sincronizarMomento();
    window.addEventListener("scroll", sincronizarMomento, { passive: true });
    window.addEventListener("resize", sincronizarMomento);
    return () => {
      window.removeEventListener("scroll", sincronizarMomento);
      window.removeEventListener("resize", sincronizarMomento);
    };
  }, [sincronizarMomento]);

  // Freeze document scroll while an animal detail or trap is open, compensating for scrollbar width.
  useEffect(() => {
    if (animalAbierto) {
      bloqueadoRef.current = true;
      viaje.current.bloqueado = true;
      estuvoAbiertoRef.current = true;

      const html = document.documentElement;
      const { body } = document;
      const prevHtmlOverflow = html.style.overflow;
      const prevBodyPaddingRight = body.style.paddingRight;

      const anchoBarra = window.innerWidth - html.clientWidth;
      // Lock only <html> so <body> never becomes a scroll container that detaches sticky elements.
      html.style.overflow = "hidden";
      if (anchoBarra > 0) {
        const paddingBase = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${paddingBase + anchoBarra}px`;
      }

      return () => {
        html.style.overflow = prevHtmlOverflow;
        body.style.paddingRight = prevBodyPaddingRight;
      };
    }

    // Re-align scroll inside the carousel band if a viewport resize happened while locked.
    if (estuvoAbiertoRef.current) {
      estuvoAbiertoRef.current = false;
      const el = seccion.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const recorrido = rect.height - window.innerHeight;
        if (recorrido > 0) {
          const avanceActual = -rect.top / recorrido;
          if (avanceActual < GUION.carruselListo || avanceActual > 1) {
            const inicioSeccion = window.scrollY + rect.top;
            const destinoY = inicioSeccion + recorrido * Math.min(1, GUION.carruselListo + 0.02);
            window.scrollTo({ top: destinoY, behavior: "instant" });
          }
        }
      }
    }

    bloqueadoRef.current = false;
    viaje.current.bloqueado = false;
    sincronizarMomento();
  }, [animalAbierto, sincronizarMomento]);

  return (
    <div ref={seccion} className={estilos.seccion}>
      <div className={estilos.vista} data-bloqueado={animalAbierto}>
        <Carrusel
          entrada={entrada}
          listo={momento === "carrusel"}
          alCambiarAbierto={alCambiarAnimalAbierto}
        >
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
