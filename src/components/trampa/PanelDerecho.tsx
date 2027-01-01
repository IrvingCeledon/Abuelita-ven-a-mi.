"use client";

import Boton from "@/components/base/Boton";
import type { ConversacionTrampa } from "@/datos/mensajes";
import type { RedSocial, ResultadoCompartir } from "./compartirResultado";
import type { InfoEstadoAlerta } from "./estadoTrampa";
import type { EstadoJuego, EstadoPaso, Retroalimentacion } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

const REDES_COMPARTIR: readonly { id: RedSocial; etiqueta: string }[] = [
  { id: "whatsapp", etiqueta: "WhatsApp" },
  { id: "instagram", etiqueta: "Instagram" },
  { id: "facebook", etiqueta: "Facebook" },
  { id: "x", etiqueta: "X" },
];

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
  mostrarCompartir: boolean;
  compartiendo: boolean;
  avisoCompartir: ResultadoCompartir | null;
  refAncla?: (nodo: HTMLDivElement | null) => void;
  alPedirPista: () => void;
  alJugarDeNuevo: () => void;
  alTerminar: () => void;
  alAlternarCompartir: () => void;
  alCopiarCaptura: () => void;
  alGuardarCaptura: () => void;
  alCompartirEnRed: (red: RedSocial) => void;
};

/**
 * Panel lateral (o inferior en modo 2D) con el estado de alerta, las tres señales de la estafa,
 * la retroalimentación paso a paso y los controles para pistas, reinicio y compartir.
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
  mostrarCompartir,
  compartiendo,
  avisoCompartir,
  refAncla,
  alPedirPista,
  alJugarDeNuevo,
  alTerminar,
  alAlternarCompartir,
  alCopiarCaptura,
  alGuardarCaptura,
  alCompartirEnRed,
}: Props) {
  const terminado = estadoJuego !== "jugando";
  const instruccionActual =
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
      <p className={estilos.instruccion}>{instruccionActual}</p>

      <p className="sr-only" aria-live="polite">
        {`Status: ${alertaActual.etiqueta}.`}
      </p>

      <ol className={estilos.listaTrampas} aria-label="Conversation sections">
        {conversacion.pasos.map((paso, i) => {
          const estado = estadosTrampa[paso.id] ?? "pendiente";
          const esActual = !terminado && i === pasoIndice;
          const reveladaAlFinal = terminado && estado === "pendiente";
          const icono =
            estado === "jaque"
              ? "★"
              : estado === "pass"
                ? "✓"
                : estado === "death"
                  ? "✕"
                  : estado === "fail"
                    ? "!"
                    : i + 1;
          const etiqueta =
            estado === "jaque"
              ? "Checkmate"
              : estado === "pass"
                ? "Passed"
                : estado === "death"
                  ? "Reviewed"
                  : estado === "fail"
                    ? "Missed"
                    : reveladaAlFinal
                      ? "Red flag"
                      : "";
          return (
            <li
              key={paso.id}
              className={estilos.itemTrampa}
              data-estado={estado}
              data-actual={esActual}
              data-revelada={reveladaAlFinal}
            >
              <span className={estilos.iconoTrampa} aria-hidden="true">
                {icono}
              </span>
              <span className={estilos.nombreTrampa}>
                {!terminado && estado === "pendiente" ? `Section ${i + 1}` : paso.senal}
              </span>
              {etiqueta && <span className={estilos.etiquetaEstado}>{etiqueta}</span>}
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
          {(feedback.tipo === "fail" || feedback.tipo === "death") && (
            <span className={estilos.badgeCauteloso} aria-hidden="true">
              !
            </span>
          )}
          <span>{feedback.titulo}</span>
        </p>
        <p className={estilos.feedbackTexto}>{feedback.texto}</p>
      </div>

      {terminado && <p className={estilos.accionFinal}>{conversacion.accion}</p>}

      <div className={estilos.controles}>
        {terminado ? (
          <>
            <Boton onClick={alAlternarCompartir}>Show it to someone</Boton>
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

      {terminado && mostrarCompartir && (
        <div className={estilos.cajaCompartir}>
          <p className={estilos.compartirTitulo}>Share your result</p>
          <div className={estilos.compartirBotones}>
            <button
              type="button"
              className={estilos.botonCopiar}
              disabled={compartiendo}
              onClick={alCopiarCaptura}
            >
              Copy to clipboard
            </button>
            <button
              type="button"
              className={estilos.botonRed}
              disabled={compartiendo}
              onClick={alGuardarCaptura}
            >
              Save image
            </button>
            {REDES_COMPARTIR.map((red) => (
              <button
                key={red.id}
                type="button"
                className={estilos.botonRed}
                disabled={compartiendo}
                onClick={() => alCompartirEnRed(red.id)}
              >
                {red.etiqueta}
              </button>
            ))}
          </div>
          {avisoCompartir && (
            <p className={estilos.estadoCompartir} aria-live="polite">
              <span>{avisoCompartir.mensaje}</span>
              {avisoCompartir.enlaceAlternativo && (
                <>
                  {" "}
                  <a
                    href={avisoCompartir.enlaceAlternativo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={estilos.enlaceCompartir}
                  >
                    {avisoCompartir.enlaceAlternativo.etiqueta}
                  </a>
                </>
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
