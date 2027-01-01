"use client";

import { useState } from "react";
import Boton from "@/components/base/Boton";
import type { ConversacionTrampa, TipoOpcion } from "@/datos/mensajes";
import type { InfoEstadoAlerta } from "./estadoTrampa";
import type {
  EstadoJuego,
  EstadoPaso,
  RegistroPaso,
  Retroalimentacion,
} from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

const ROLE_LABELS: Record<TipoOpcion, string> = {
  jaque: "Stops the scam",
  pass: "Safer step",
  fail: "Risky",
  death: "Falls for trap",
};

type Props = {
  nombreAnimal: string;
  conversacion: ConversacionTrampa;
  alertaActual: InfoEstadoAlerta;
  estadoJuego: EstadoJuego;
  pasoIndice: number;
  estadosTrampa: Record<string, EstadoPaso>;
  historialPasos: Record<string, RegistroPaso>;
  feedback: Retroalimentacion;
  visible: boolean;
  pendienteRebobinado: boolean;
  pausado: boolean;
  modo?: "3d" | "plano";
  refAncla?: (nodo: HTMLDivElement | null) => void;
  alIniciarRebobinado: () => void;
  alPedirPista: () => void;
  alJugarDeNuevo: () => void;
  alTerminar: () => void;
  alCompartir?: () => void;
};

/**
 * Side panel (or stacked panel in 2D mode) showing the three scam red flags,
 * an expandable accordion to inspect all four choices per completed section,
 * step-by-step feedback, and manual rewind or replay controls.
 */
export default function PanelDerecho({
  nombreAnimal,
  conversacion,
  alertaActual,
  estadoJuego,
  pasoIndice,
  estadosTrampa,
  historialPasos,
  feedback,
  visible,
  pendienteRebobinado,
  pausado,
  modo = "3d",
  refAncla,
  alIniciarRebobinado,
  alPedirPista,
  alJugarDeNuevo,
  alTerminar,
  alCompartir,
}: Props) {
  const [seccionAbiertaId, setSeccionAbiertaId] = useState<string | null>(null);
  const terminado = estadoJuego !== "jugando";
  const tieneHistorial = Object.keys(historialPasos).length > 0;
  const abiertaEfectiva = !tieneHistorial && !terminado ? null : seccionAbiertaId;

  const currentInstruction =
    estadoJuego === "ganado"
      ? "The scammer was stopped."
      : estadoJuego === "completado_con_alerta"
        ? "Simulation finished — review the red flags."
        : pendienteRebobinado
          ? "Rewind to try a safer reply."
          : (conversacion.introPanel?.instruccion ?? "Choose your reply inside the phone.");

  const toggleSeccion = (id: string) => {
    setSeccionAbiertaId((actual) => (actual === id ? null : id));
  };

  return (
    <div
      ref={refAncla}
      className={estilos.panel}
      data-trampa-scroll="true"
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
          const registro = historialPasos[paso.id];
          const isCurrent = !terminado && i === pasoIndice;
          const esDesplegable = terminado || Boolean(registro);
          const reveladaAlFinal = terminado && !registro;
          const estaAbierta = esDesplegable && abiertaEfectiva === paso.id;
          const detalleId = `detalle-trampa-${paso.id}`;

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
                : estado === "rebobinado" || estado === "death"
                  ? "Rewound"
                  : estado === "fail"
                    ? "Risky reply"
                    : reveladaAlFinal
                      ? "Red flag"
                      : "";

          if (!esDesplegable) {
            return (
              <li
                key={paso.id}
                className={estilos.itemTrampa}
                data-estado={estado}
                data-actual={isCurrent}
              >
                <span className={estilos.iconoTrampa} aria-hidden="true">
                  {icon}
                </span>
                <span className={estilos.nombreTrampa}>{`Section ${i + 1}`}</span>
              </li>
            );
          }

          return (
            <li
              key={paso.id}
              className={estilos.itemTrampaDesplegable}
              data-estado={estado}
              data-revelada={reveladaAlFinal}
              data-abierta={estaAbierta}
            >
              <button
                type="button"
                className={estilos.botonSeccion}
                aria-expanded={estaAbierta}
                aria-controls={detalleId}
                onClick={() => toggleSeccion(paso.id)}
              >
                <span className={estilos.iconoTrampa} aria-hidden="true">
                  {icon}
                </span>
                <span className={estilos.nombreTrampa}>{paso.senal}</span>
                {statusLabel && <span className={estilos.etiquetaEstado}>{statusLabel}</span>}
                <svg
                  className={estilos.flechaAcordeon}
                  viewBox="0 0 20 20"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="5 8 10 13 15 8" />
                </svg>
              </button>

              {estaAbierta && (
                <div id={detalleId} className={estilos.acordeonContenido}>
                  <p className={estilos.acordeonExplicacion}>{paso.explicacion}</p>
                  <ul className={estilos.listaComparativa}>
                    {paso.opciones.map((opcion) => {
                      const fueElegida = registro?.opcionElegidaId === opcion.id;
                      const fueReemplazo = registro?.opcionReemplazoId === opcion.id;
                      return (
                        <li
                          key={opcion.id}
                          className={estilos.opcionComparativa}
                          data-tipo={opcion.tipo}
                          data-elegida={fueElegida ? "true" : undefined}
                          data-reemplazo={fueReemplazo ? "true" : undefined}
                        >
                          <div className={estilos.opcionCabecera}>
                            <span className={estilos.rolOpcion} data-tipo={opcion.tipo}>
                              {ROLE_LABELS[opcion.tipo]}
                            </span>
                            {fueElegida && (
                              <span className={estilos.badgeEleccion}>Your choice</span>
                            )}
                            {fueReemplazo && (
                              <span className={estilos.badgeReemplazo}>Safer reply used</span>
                            )}
                          </div>
                          <p className={estilos.opcionTextoComparativa}>“{opcion.texto}”</p>
                          <p className={estilos.opcionComentario}>{opcion.comentario}</p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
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
        ) : pendienteRebobinado ? (
          <Boton onClick={alIniciarRebobinado}>Rewind and try a safer reply</Boton>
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
