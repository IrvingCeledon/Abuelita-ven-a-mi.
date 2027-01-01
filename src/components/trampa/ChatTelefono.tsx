"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { OpcionRespuesta, TipoOpcion } from "@/datos/mensajes";
import type { EstadoAlerta } from "./estadoTrampa";
import type { EstadoJuego } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

/** One visible bubble inside the simulated messaging history. */
export type BurbujaChat = {
  id: string;
  autor: "estafador" | "usuario" | "sistema";
  texto: string;
  hora?: string;
  resultado?: TipoOpcion;
  /** Marks a safer reply inserted automatically after rewinding a risky choice. */
  corregida?: boolean;
};

type Props = {
  contacto: string;
  subtitulo: string;
  avatar?: string;
  horaBarra?: string;
  colorAcento?: string;
  mensajes: BurbujaChat[];
  opciones: OpcionRespuesta[];
  estadoJuego: EstadoJuego;
  escribiendo: boolean;
  pausado?: boolean;
  pendienteRebobinado?: boolean;
  rebobinando?: boolean;
  modo?: "3d" | "plano";
  estadoAlerta: EstadoAlerta;
  mostrarOpciones: boolean;
  textoGrande: boolean;
  sinMovimiento: boolean;
  alCambiarTextoGrande: () => void;
  alElegir: (opcion: OpcionRespuesta) => void;
  alIniciarRebobinado?: () => void;
  alSaltarRebobinado?: () => void;
};

/**
 * Emulación de una app de mensajería renderizada sobre la pantalla de `mobil.glb`.
 * Incluye botón `A+` para llevar el tamaño de texto del chat hasta 20 px, historial con
 * desplazamiento automático y las cuatro opciones de respuesta por sección.
 */
export default function ChatTelefono({
  contacto,
  subtitulo,
  avatar = "?",
  horaBarra = "2:16 PM",
  colorAcento = "#D9AA55",
  mensajes,
  opciones,
  estadoJuego,
  escribiendo,
  pausado = false,
  pendienteRebobinado = false,
  rebobinando = false,
  modo = "3d",
  estadoAlerta,
  mostrarOpciones,
  textoGrande,
  sinMovimiento,
  alCambiarTextoGrande,
  alElegir,
  alIniciarRebobinado,
  alSaltarRebobinado,
}: Props) {
  const hiloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hilo = hiloRef.current;
    if (!hilo) return;
    hilo.scrollTo({
      top: hilo.scrollHeight,
      behavior: sinMovimiento ? "auto" : "smooth",
    });
  }, [mensajes, escribiendo, sinMovimiento, textoGrande]);

  const terminado = estadoJuego !== "jugando";
  // Keep the status bar clock aligned with the latest timestamped message in the thread.
  const latestTime = [...mensajes].reverse().find((m) => m.hora)?.hora ?? horaBarra;
  const estadoContacto =
    estadoJuego === "completado_con_alerta"
      ? "Session ended"
      : estadoJuego === "ganado"
        ? "Disconnected"
        : escribiendo
          ? "typing…"
          : subtitulo;

  return (
    <div
      className={estilos.telefonoPantalla}
      style={{ "--acento-chat": colorAcento } as CSSProperties}
      data-modo={modo}
      data-alerta={estadoAlerta}
      data-grande={textoGrande}
      aria-label="Simulated messaging app conversation"
    >
      <div className={estilos.barraEstado} aria-hidden="true">
        <span>{latestTime}</span>
        <span className={estilos.barraIconos}>5G · 84%</span>
      </div>

      <header className={estilos.chatEncabezado}>
        <div className={estilos.avatar} aria-hidden="true">
          {avatar}
        </div>
        <div className={estilos.contactoDatos}>
          <p className={estilos.contactoNombre}>{contacto}</p>
          <p className={estilos.contactoEstado} data-escribiendo={escribiendo}>
            {estadoContacto}
          </p>
        </div>
        <button
          type="button"
          className={estilos.botonFuente}
          aria-pressed={textoGrande}
          aria-label={textoGrande ? "Use standard text size" : "Increase text size"}
          onClick={alCambiarTextoGrande}
        >
          {textoGrande ? "A−" : "A+"}
        </button>
      </header>

      <div ref={hiloRef} className={estilos.hilo} data-trampa-scroll="true">
        {mensajes.map((mensaje) => {
          if (mensaje.autor === "sistema") {
            return (
              <p key={mensaje.id} className={estilos.burbujaSistema}>
                {mensaje.texto}
              </p>
            );
          }
          return (
            <div
              key={mensaje.id}
              className={estilos.burbuja}
              data-autor={mensaje.autor}
              data-resultado={mensaje.resultado}
              data-corregida={mensaje.corregida ? "true" : undefined}
            >
              <p className={estilos.burbujaTexto}>{mensaje.texto}</p>
              <div className={estilos.burbujaPie}>
                {mensaje.corregida ? (
                  <span className={estilos.etiquetaCorregida}>↺ Safer reply</span>
                ) : (
                  <>
                    {mensaje.resultado === "jaque" && (
                      <span className={estilos.etiquetaAcierto}>★ Red flag spotted</span>
                    )}
                    {mensaje.resultado === "pass" && (
                      <span className={estilos.etiquetaProgreso}>✓ Good reply</span>
                    )}
                    {mensaje.resultado === "fail" && (
                      <span className={estilos.etiquetaError}>! Risky reply</span>
                    )}
                    {mensaje.resultado === "death" && (
                      <span className={estilos.etiquetaError}>! Paused to review</span>
                    )}
                  </>
                )}
                {mensaje.hora && <span className={estilos.hora}>{mensaje.hora}</span>}
              </div>
            </div>
          );
        })}

        {escribiendo && (
          <div className={estilos.burbuja} data-autor="estafador" aria-label="Typing">
            <p className={estilos.escribiendoPuntos}>• • •</p>
          </div>
        )}
      </div>

      <div
        className={estilos.bandejaOpciones}
        data-trampa-scroll="true"
        data-visible={mostrarOpciones}
        inert={!mostrarOpciones}
      >
        {terminado ? (
          <p className={estilos.chatTerminado} data-resultado={estadoJuego}>
            {estadoJuego === "ganado"
              ? "Conversation ended · You stayed safe"
              : "Simulation finished · Review the red flags"}
          </p>
        ) : pendienteRebobinado ? (
          <div className={estilos.avisoRebobinar}>
            <p className={estilos.textoRebobinar}>
              See how the scammer reacted? Rewind this message and try a safer reply.
            </p>
            <button
              type="button"
              className={estilos.botonRebobinarChat}
              onClick={alIniciarRebobinado}
            >
              ↺ Rewind and try a safer reply
            </button>
          </div>
        ) : (
          <>
            <p className={estilos.tituloOpciones}>Choose how to reply:</p>
            <div className={estilos.listaOpciones}>
              {opciones.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  className={estilos.opcionBoton}
                  disabled={escribiendo || pausado}
                  onClick={() => alElegir(opcion)}
                >
                  <span>{opcion.texto}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {modo === "plano" && rebobinando && (
        <div className={estilos.capaEstaticaPlana} role="status" aria-live="polite">
          <p className={estilos.etiquetaRebobinando}>↺ Rewinding…</p>
          {alSaltarRebobinado && (
            <button
              type="button"
              className={estilos.botonSaltarPlano}
              aria-keyshortcuts="S"
              onClick={alSaltarRebobinado}
            >
              <span>Skip</span>
              <kbd className={estilos.teclaAtajo}>S</kbd>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
