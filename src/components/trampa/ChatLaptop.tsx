"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { ContextoForo, OpcionRespuesta } from "@/datos/mensajes";
import type { BurbujaChat } from "./ChatTelefono";
import type { EstadoAlerta } from "./estadoTrampa";
import type { EstadoJuego } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

type Props = {
  contacto: string;
  subtitulo: string;
  avatar?: string;
  colorAcento?: string;
  contextoForo?: ContextoForo;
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
 * Emulación de una ventana de navegador en la laptop del constructor (`Laptop3D`):
 * muestra la dirección del foro de promociones, el aviso de virus que disparó su publicación
 * pidiendo ayuda y el hilo directo con el supuesto ayudante más las 4 respuestas.
 */
export default function ChatLaptop({
  contacto,
  subtitulo,
  avatar = "S",
  colorAcento = "#6FA3D8",
  contextoForo,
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
  const estadoContacto =
    estadoJuego === "completado_con_alerta"
      ? "Thread closed"
      : estadoJuego === "ganado"
        ? "Left the forum thread"
        : escribiendo
          ? "typing a reply…"
          : subtitulo;

  return (
    <div
      className={estilos.laptopPantalla}
      style={{ "--acento-chat": colorAcento } as CSSProperties}
      data-modo={modo}
      data-alerta={estadoAlerta}
      data-grande={textoGrande}
      aria-label="Simulated laptop browser forum conversation"
    >
      {/* Barra superior estilo navegador de escritorio */}
      <div className={estilos.laptopBarra}>
        <div className={estilos.laptopPuntos} aria-hidden="true">
          <span className={estilos.puntoRojo} />
          <span className={estilos.puntoAmbar} />
          <span className={estilos.puntoVerde} />
        </div>
        <span className={estilos.laptopUrl}>
          {contextoForo?.dominio ?? "deals-forum.example.com/streaming-promo"}
        </span>
        <button
          type="button"
          className={estilos.botonFuente}
          aria-pressed={textoGrande}
          aria-label={textoGrande ? "Use standard text size" : "Increase text size"}
          onClick={alCambiarTextoGrande}
        >
          {textoGrande ? "A−" : "A+"}
        </button>
      </div>

      {/* Encabezado del hilo del foro y contacto que ofreció ayuda */}
      <header className={estilos.laptopEncabezado}>
        <div className={estilos.avatar} aria-hidden="true">
          {avatar}
        </div>
        <div className={estilos.contactoDatos}>
          <p className={estilos.contactoNombre}>{contacto}</p>
          <p className={estilos.contactoEstado} data-escribiendo={escribiendo}>
            {estadoContacto}
          </p>
        </div>
        {contextoForo && (
          <span className={estilos.etiquetaVirus} aria-hidden="true">
            ⚠ Pop-up alert
          </span>
        )}
      </header>

      {/* Thread history starts with the original forum post card so it scrolls naturally with the chat. */}
      <div ref={hiloRef} className={estilos.laptopHilo} data-trampa-scroll="true">
        {contextoForo && (
          <div className={estilos.contextoForo}>
            <span className={estilos.contextoAlerta}>{contextoForo.alerta}</span>
            <span className={estilos.contextoPost}>{contextoForo.publicacionUsuario}</span>
          </div>
        )}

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

      {/* Bandeja de las 4 opciones de respuesta */}
      <div
        className={estilos.laptopBandeja}
        data-trampa-scroll="true"
        data-visible={mostrarOpciones}
        inert={!mostrarOpciones}
      >
        {terminado ? (
          <p className={estilos.chatTerminado} data-resultado={estadoJuego}>
            {estadoJuego === "ganado"
              ? "Thread closed · You stayed safe"
              : "Simulation finished · Review the red flags"}
          </p>
        ) : pendienteRebobinado ? (
          <div className={estilos.avisoRebobinar}>
            <p className={estilos.textoRebobinar}>
              See how they replied? Rewind this message and try a safer reply.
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
            <div className={estilos.laptopListaOpciones}>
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
