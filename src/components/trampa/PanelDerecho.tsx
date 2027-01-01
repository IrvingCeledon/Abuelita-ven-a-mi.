"use client";

import Boton from "@/components/base/Boton";
import type { ConversacionTrampa } from "@/datos/mensajes";
import type { InfoEstadoAlerta } from "./estadoTrampa";
import type { EstadoJuego, EstadoPaso, Retroalimentacion } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

type Props = {
  nombreAnimal: string;
  conversacion: ConversacionTrampa;
  alertaActual: InfoEstadoAlerta;
  estadoJuego: EstadoJuego;
  pasoIndice: number;
  estadosTrampa: Record<string, EstadoPaso>;
  feedback: Retroalimentacion;
  visible: boolean;
  pausado: boolean;
  modo?: "3d" | "plano";
  refAncla?: (nodo: HTMLDivElement | null) => void;
  alPedirPista: () => void;
  alJugarDeNuevo: () => void;
  alTerminar: () => void;
  alCompartir?: () => void;
};

/**
 * Side panel (or stacked panel in 2D mode) showing the three scam red flags,
 * step-by-step feedback (including rewind explanations), and controls.
 */
export default function PanelDerecho({
  nombreAnimal,
  conversacion,
  alertaActual,
  estadoJuego,
  pasoIndice,
  estadosTrampa,
  feedback,
  visible,
  pausado,
  modo = "3d",
  refAncla,
  alPedirPista,
  alJugarDeNuevo,
  alTerminar,
  alCompartir,
}: Props) {
  const terminado = estadoJuego !== "jugando";
  const currentInstruction =
    estadoJuego === "ganado"
      ? "The scammer was stopped."
      : estadoJuego === "completado_con_alerta"
        ? "Simulation finished — review the red flags."
        : (conversacion.introPanel?.instruccion ?? "Choose your reply inside the phone.");

  return (
    <div
      ref={refAncla}
      className={estilos.panel}
      data-tono={alertaActual.tono}
      data-alerta={alertaActual.id}
      data-visible={visible}
      data-modo={modo}
    >
      <h2 id="animal-elegido" className={estilos.titulo}>
        {nombreAnimal}
      </h2>
      <p className={estilos.instruccion}>{currentInstruction}</p>

      <p className="sr-only" aria-live="polite">
        {`Status: ${alertaActual.etiqueta}.`}
      </p>

      <ol className={estilos.listaTrampas} aria-label="Conversation sections">
        {conversacion.pasos.map((paso, i) => {
          const estado = estadosTrampa[paso.id] ?? "pendiente";
          const isCurrent = !terminado && i === pasoIndice;
          const revealedAtEnd = terminado && estado === "pendiente";
          const icon =
            estado === "jaque"
              ? "★"
              : estado === "pass"
                ? "✓"
                : estado === "rebobinado"
                  ? "↺"
                  : estado === "death" || estado === "fail"
                    ? "!"
                    : i + 1;
          const statusLabel =
            estado === "jaque"
              ? "Red flag spotted"
              : estado === "pass"
                ? "Good reply"
                : estado === "rebobinado"
                  ? "Rewound"
                  : estado === "death"
                    ? "Rewound"
                    : estado === "fail"
                      ? "Risky reply"
                      : revealedAtEnd
                        ? "Red flag"
                        : "";
          return (
            <li
              key={paso.id}
              className={estilos.itemTrampa}
              data-estado={estado}
              data-actual={isCurrent}
              data-revelada={revealedAtEnd}
            >
              <span className={estilos.iconoTrampa} aria-hidden="true">
                {icon}
              </span>
              <span className={estilos.nombreTrampa}>
                {!terminado && estado === "pendiente" ? `Section ${i + 1}` : paso.senal}
              </span>
              {statusLabel && <span className={estilos.etiquetaEstado}>{statusLabel}</span>}
            </li>
          );
        })}
      </ol>

      <div className={estilos.feedback} data-tipo={feedback.tipo} aria-live="polite">
        <p className={estilos.feedbackTitulo}>
          {(feedback.tipo === "pista" || feedback.tipo === "pass" || feedback.tipo === "jaque") && (
            <span className={estilos.badgeAmigable} aria-hidden="true">
              {feedback.tipo === "jaque" ? "★" : feedback.tipo === "pass" ? "✓" : "✦"}
            </span>
          )}
          {feedback.tipo === "rebobinado" && (
            <span className={estilos.badgeRebobinado} aria-hidden="true">
              ↺
            </span>
          )}
          {(feedback.tipo === "fail" || feedback.tipo === "death") && (
            <span className={estilos.badgeCauteloso} aria-hidden="true">
              !
            </span>
          )}
          <span>{feedback.titulo}</span>
        </p>
        <p className={estilos.feedbackTexto}>{feedback.texto}</p>
        {feedback.detalle && <p className={estilos.feedbackDetalle}>{feedback.detalle}</p>}
      </div>

      {terminado && <p className={estilos.accionFinal}>{conversacion.accion}</p>}

      <div className={estilos.controles}>
        {terminado ? (
          <>
            {alCompartir && <Boton onClick={alCompartir}>Show it to someone</Boton>}
            <button type="button" className={estilos.botonSecundario} onClick={alJugarDeNuevo}>
              {estadoJuego === "completado_con_alerta" ? "Try again" : "Play again"}
            </button>
            <button type="button" className={estilos.botonSecundario} onClick={alTerminar}>
              See the other animals
            </button>
          </>
        ) : (
          <button
            type="button"
            className={estilos.botonSecundario}
            disabled={pausado}
            onClick={alPedirPista}
          >
            Give me a hint
          </button>
        )}
      </div>
    </div>
  );
}
