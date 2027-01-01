"use client";

import { useEffect, useRef } from "react";
import type { RecuperacionTrampa } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

type Props = {
  recuperacion: RecuperacionTrampa;
  alContinuar: () => void;
};

/**
 * Tarjeta modal de aprendizaje y recuperación a punto seguro cuando una respuesta cae en la trampa.
 * Accesible con teclado: enfoca el botón principal al abrir, restaura el foco al cerrar y acepta
 * `Escape` sin bloquear atajos del navegador.
 */
export default function ModalPuntoSeguro({ recuperacion, alContinuar }: Props) {
  const botonContinuarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const focoPrevio = document.activeElement as HTMLElement | null;
    botonContinuarRef.current?.focus({ preventScroll: true });

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      alContinuar();
    };
    window.addEventListener("keydown", alTeclear);

    return () => {
      window.removeEventListener("keydown", alTeclear);
      if (focoPrevio && focoPrevio.isConnected) {
        focoPrevio.focus({ preventScroll: true });
      }
    };
  }, [alContinuar]);

  const textoBoton = recuperacion.esUltimaSeccion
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
            {textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
