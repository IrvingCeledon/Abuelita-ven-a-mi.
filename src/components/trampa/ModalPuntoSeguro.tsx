"use client";

import { useEffect, useRef } from "react";
import type { RecuperacionTrampa } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

type Props = {
  recuperacion: RecuperacionTrampa;
  alContinuar: () => void;
};

/**
 * Learning and safe-point recovery dialog shown when a reply triggers a trap.
 * Focuses the primary button on mount, restores focus on unmount, and captures Escape
 * before parent listeners (such as Detalle/Carrusel) without blocking browser shortcuts.
 */
export default function ModalPuntoSeguro({ recuperacion, alContinuar }: Props) {
  const botonContinuarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    botonContinuarRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      alContinuar();
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [alContinuar]);

  const buttonLabel = recuperacion.esUltimaSeccion
    ? "Finish and review red flags"
    : "Continue from safe point";

  return (
    <div className={estilos.modalFondo}>
      <div
        className={estilos.modalTarjeta}
        role="dialog"
        aria-modal="true"
        aria-labelledby="punto-seguro-titulo"
        aria-describedby="punto-seguro-descripcion"
      >
        <p className={estilos.modalSenal}>Red flag: {recuperacion.senal}</p>
        <h3 id="punto-seguro-titulo" className={estilos.modalTitulo}>
          {recuperacion.titulo}
        </h3>
        <div id="punto-seguro-descripcion" className={estilos.modalCuerpo}>
          <p className={estilos.modalTexto}>{recuperacion.quePaso}</p>
          <p className={estilos.modalExplicacion}>{recuperacion.explicacionSenal}</p>
          {recuperacion.respuestaSegura && (
            <div className={estilos.modalCita}>
              <p className={estilos.modalCitaEtiqueta}>A safer reply here:</p>
              <p className={estilos.modalCitaTexto}>“{recuperacion.respuestaSegura}”</p>
            </div>
          )}
        </div>
        <div className={estilos.modalAcciones}>
          <button
            ref={botonContinuarRef}
            type="button"
            className={estilos.modalBoton}
            onClick={alContinuar}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
