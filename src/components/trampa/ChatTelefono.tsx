"use client";

import { useEffect, useRef } from "react";
import type { OpcionRespuesta } from "@/datos/mensajes";
import estilos from "./trampa.module.css";

/** Una burbuja visible dentro del historial de la app de mensajería del teléfono. */
export type BurbujaChat = {
  id: string;
  autor: "estafador" | "usuario" | "sistema";
  texto: string;
  hora?: string;
  resultado?: "progreso" | "jaque" | "error";
};

type Props = {
  contacto: string;
  subtitulo: string;
  mensajes: BurbujaChat[];
  opciones: OpcionRespuesta[];
  probadas: string[];
  estadoJuego: "jugando" | "ganado" | "estafado";
  escribiendo: boolean;
  clima: "agresivo" | "neutro" | "tranquilo";
  textoGrande: boolean;
  sinMovimiento: boolean;
  alCambiarTextoGrande: () => void;
  alElegir: (opcion: OpcionRespuesta) => void;
};

/**
 * Emulación de una app de mensajería renderizada sobre la pantalla del teléfono 3D.
 * Incluye botón `A+` para llevar el tamaño de texto del chat hasta 20 px, historial con
 * desplazamiento automático y las cuatro opciones de respuesta por sección.
 */
export default function ChatTelefono({
  contacto,
  subtitulo,
  mensajes,
  opciones,
  probadas,
  estadoJuego,
  escribiendo,
  clima,
  textoGrande,
  sinMovimiento,
  alCambiarTextoGrande,
  alElegir,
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
    estadoJuego === "estafado"
      ? "Blocked you"
      : estadoJuego === "ganado"
        ? "Disconnected"
        : escribiendo
          ? "typing…"
          : subtitulo;

  return (
    <div
      className={estilos.telefonoPantalla}
      data-clima={clima}
      data-grande={textoGrande}
      aria-label="Simulated messaging app conversation"
    >
      <div className={estilos.barraEstado} aria-hidden="true">
        <span>2:16 PM</span>
        <span className={estilos.barraIconos}>5G · 84%</span>
      </div>

      <header className={estilos.chatEncabezado}>
        <div className={estilos.avatar} aria-hidden="true">
          ?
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
          aria-label={textoGrande ? "Use standard text size" : "Increase text size to 20px"}
          onClick={alCambiarTextoGrande}
        >
          {textoGrande ? "A−" : "A+"}
        </button>
      </header>

      <div ref={hiloRef} className={estilos.hilo}>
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
            >
              <p className={estilos.burbujaTexto}>{mensaje.texto}</p>
              <div className={estilos.burbujaPie}>
                {mensaje.resultado === "jaque" && (
                  <span className={estilos.etiquetaAcierto}>★ Check!</span>
                )}
                {mensaje.resultado === "progreso" && (
                  <span className={estilos.etiquetaProgreso}>✓ Careful reply</span>
                )}
                {mensaje.resultado === "error" && (
                  <span className={estilos.etiquetaError}>! Risky reply</span>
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

      <div className={estilos.bandejaOpciones}>
        {terminado ? (
          <p className={estilos.chatTerminado} data-resultado={estadoJuego}>
            {estadoJuego === "ganado"
              ? "Conversation ended · You stayed safe"
              : "Conversation ended · The scammer got what they wanted"}
          </p>
        ) : (
          <>
            <p className={estilos.tituloOpciones}>Choose how to reply:</p>
            <div className={estilos.listaOpciones}>
              {opciones.map((opcion) => {
                const yaProbada = probadas.includes(opcion.id);
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    className={estilos.opcionBoton}
                    disabled={yaProbada || escribiendo}
                    data-probada={yaProbada}
                    onClick={() => alElegir(opcion)}
                  >
                    <span>{opcion.texto}</span>
                    {yaProbada && <span className={estilos.marcaProbada}>Risky</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
