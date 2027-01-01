"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ConversacionTrampa,
  OpcionRespuesta,
  PasoConversacion,
  TipoOpcion,
} from "@/datos/mensajes";
import type { BurbujaChat } from "./ChatTelefono";
import {
  infoEstado,
  NIVEL_ESTAFADO,
  NIVEL_INICIAL,
  NIVEL_SEGURO,
  type ReaccionAbuelita,
} from "./estadoTrampa";

export type EstadoJuego = "jugando" | "ganado" | "completado_con_alerta";
export type EstadoPaso = "pendiente" | TipoOpcion;

export type Retroalimentacion = {
  tipo: "inicio" | TipoOpcion | "pista";
  titulo: string;
  texto: string;
};

/** Estado pausado de aprendizaje al caer en una trampa (`death`, `NIVEL_ESTAFADO` o fallo en el paso final). */
export type RecuperacionTrampa = {
  tipo: "fail" | "death";
  titulo: string;
  quePaso: string;
  senal: string;
  explicacionSenal: string;
  respuestaSegura: string;
  esUltimaSeccion: boolean;
};

const FEEDBACK_INICIAL_PREDETERMINADO: Retroalimentacion = {
  tipo: "inicio",
  titulo: "Read carefully before replying",
  texto: "You just received a suspicious message. Choose your reply inside the phone to stay safe.",
};

function feedbackInicial(conversacion: ConversacionTrampa): Retroalimentacion {
  if (!conversacion.introPanel) return FEEDBACK_INICIAL_PREDETERMINADO;
  return {
    tipo: "inicio",
    titulo: conversacion.introPanel.titulo,
    texto: conversacion.introPanel.texto,
  };
}

/** Construye la lista inicial de burbujas con el primer mensaje del estafador. */
function mensajesIniciales(conversacion: ConversacionTrampa): BurbujaChat[] {
  const primero = conversacion.pasos[0];
  return [
    {
      id: `estafador-${primero.id}`,
      autor: "estafador",
      texto: primero.mensajeEstafador,
      hora: primero.hora,
    },
  ];
}

/** Obtiene la mejor respuesta segura de la sección actual para mostrarla en la tarjeta de aprendizaje. */
function obtenerRespuestaSegura(paso: PasoConversacion): string {
  const mejor =
    paso.opciones.find((opcion) => opcion.tipo === "jaque") ??
    paso.opciones.find((opcion) => opcion.tipo === "pass");
  return mejor?.texto ?? "";
}

type OpcionesHook = {
  conversacion: ConversacionTrampa;
  activo: boolean;
  sinMovimiento: boolean;
  nivelInicial: number;
  alCambiarReaccion?: (reaccion: ReaccionAbuelita, pulsoError?: number) => void;
};

/**
 * Máquina de estados del juego "Encuentra la trampa".
 *
 * Mantiene el sistema de 5 niveles de alerta (`seguro` a `estafado`) y pausa la simulación
 * con una tarjeta de aprendizaje y recuperación a punto seguro cuando el usuario cae en una
 * respuesta fatal (`death`), llega a `NIVEL_ESTAFADO`, o falla en la última sección.
 */
export function useJuegoTrampa({
  conversacion,
  activo,
  sinMovimiento,
  nivelInicial,
  alCambiarReaccion,
}: OpcionesHook) {
  const [pasoIndice, setPasoIndice] = useState(0);
  const [estadosTrampa, setEstadosTrampa] = useState<Record<string, EstadoPaso>>({});
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() => mensajesIniciales(conversacion));
  const [nivelEstado, setNivelEstado] = useState(nivelInicial);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [recuperacion, setRecuperacion] = useState<RecuperacionTrampa | null>(null);
  const [feedback, setFeedback] = useState<Retroalimentacion>(() => feedbackInicial(conversacion));

  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contadorId = useRef(0);

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  const alertaActual = infoEstado(nivelEstado);
  const totalTrampas = conversacion.pasos.length;
  const pasoActual = conversacion.pasos[Math.min(pasoIndice, totalTrampas - 1)];
  const terminado = estadoJuego !== "jugando";
  const pausado = recuperacion !== null;

  const alElegirOpcion = useCallback(
    (opcion: OpcionRespuesta) => {
      if (!activo || estadoJuego !== "jugando" || escribiendo || recuperacion !== null) return;
      const turno = ++contadorId.current;
      const esUltima = pasoIndice >= totalTrampas - 1;

      setMensajes((prev) => [
        ...prev,
        {
          id: `usuario-${pasoActual.id}-${turno}`,
          autor: "usuario",
          texto: opcion.texto,
          resultado: opcion.tipo,
        },
      ]);

      setEstadosTrampa((prev) => ({ ...prev, [pasoActual.id]: opcion.tipo }));

      if (opcion.tipo === "jaque") {
        setNivelEstado(NIVEL_SEGURO);
        setEstadoJuego("ganado");
        alCambiarReaccion?.("jaque");
        setFeedback({
          tipo: "jaque",
          titulo: `Checkmate! ${pasoActual.senal}`,
          texto: `${opcion.comentario} ${pasoActual.explicacion}`,
        });

        const demora = sinMovimiento ? 0 : 480;
        setEscribiendo(demora > 0);
        temporizador.current = setTimeout(() => {
          setMensajes((prev) => [
            ...prev,
            {
              id: `cierre-estafador-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
            },
            {
              id: `cierre-sistema-${turno}`,
              autor: "sistema",
              texto: conversacion.cierreVictoria,
            },
          ]);
          setEscribiendo(false);
        }, demora);
        return;
      }

      if (opcion.tipo === "death") {
        setNivelEstado(NIVEL_ESTAFADO);
        alCambiarReaccion?.("estafado", sinMovimiento ? 0 : 1);
        setFeedback({
          tipo: "death",
          titulo: "Trap triggered — pause and review",
          texto: opcion.comentario,
        });

        const demora = sinMovimiento ? 0 : 420;
        setEscribiendo(demora > 0);
        temporizador.current = setTimeout(() => {
          setMensajes((prev) => [
            ...prev,
            {
              id: `reaccion-${pasoActual.id}-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
              hora: pasoActual.hora,
            },
          ]);
          setEscribiendo(false);
          setRecuperacion({
            tipo: "death",
            titulo: "That reply fell into the trap",
            quePaso: opcion.comentario,
            senal: pasoActual.senal,
            explicacionSenal: pasoActual.explicacion,
            respuestaSegura: obtenerRespuestaSegura(pasoActual),
            esUltimaSeccion: esUltima,
          });
        }, demora);
        return;
      }

      if (opcion.tipo === "fail") {
        const nuevoNivel = Math.min(NIVEL_ESTAFADO, nivelEstado + 1);
        const fueEstafado = nuevoNivel >= NIVEL_ESTAFADO;

        setNivelEstado(nuevoNivel);
        alCambiarReaccion?.(fueEstafado ? "estafado" : "error", sinMovimiento ? 0 : 1);

        if (fueEstafado || esUltima) {
          setFeedback({
            tipo: "fail",
            titulo: fueEstafado
              ? "The trap closed in — pause and review"
              : "Close call — pause and review",
            texto: opcion.comentario,
          });

          const demora = sinMovimiento ? 0 : 480;
          setEscribiendo(demora > 0);
          temporizador.current = setTimeout(() => {
            setMensajes((prev) => [
              ...prev,
              {
                id: `reaccion-${pasoActual.id}-${turno}`,
                autor: "estafador",
                texto: opcion.respuestaEstafador,
                hora: pasoActual.hora,
              },
            ]);
            setEscribiendo(false);
            setRecuperacion({
              tipo: "fail",
              titulo: fueEstafado
                ? "The trap closed in"
                : "Close call — that reply kept the scam going",
              quePaso: opcion.comentario,
              senal: pasoActual.senal,
              explicacionSenal: pasoActual.explicacion,
              respuestaSegura: obtenerRespuestaSegura(pasoActual),
              esUltimaSeccion: esUltima,
            });
          }, demora);
          return;
        }

        setFeedback({
          tipo: "fail",
          titulo: "Careful — they’re pulling you in",
          texto: opcion.comentario,
        });

        const demora = sinMovimiento ? 0 : 480;
        setEscribiendo(demora > 0);
        temporizador.current = setTimeout(() => {
          const siguiente = conversacion.pasos[pasoIndice + 1];
          setPasoIndice((i) => i + 1);
          setMensajes((prev) => [
            ...prev,
            {
              id: `puente-${pasoActual.id}-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
            },
            {
              id: `estafador-${siguiente.id}`,
              autor: "estafador",
              texto: siguiente.mensajeEstafador,
              hora: siguiente.hora,
            },
          ]);
          setEscribiendo(false);
        }, demora);
        return;
      }

      // opcion.tipo === "pass": restaura 1 nivel y avanza (llegar a Seguro no termina la trampa).
      const nuevoNivel = Math.max(NIVEL_SEGURO, nivelEstado - 1);
      setNivelEstado(nuevoNivel);
      alCambiarReaccion?.("alivio");

      if (esUltima) {
        setEstadoJuego("ganado");
        setFeedback({
          tipo: "pass",
          titulo: conversacion.introPanel?.victoriaPasoFinal ?? "You stayed safe",
          texto: opcion.comentario,
        });
      } else {
        setFeedback({
          tipo: "pass",
          titulo:
            nuevoNivel === NIVEL_SEGURO
              ? "Good instinct — stay sharp for what comes next"
              : "Good instinct",
          texto: opcion.comentario,
        });
      }

      const demora = sinMovimiento ? 0 : 500;
      setEscribiendo(demora > 0);
      temporizador.current = setTimeout(() => {
        if (esUltima) {
          setMensajes((prev) => [
            ...prev,
            {
              id: `cierre-estafador-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
            },
            {
              id: `cierre-sistema-${turno}`,
              autor: "sistema",
              texto: conversacion.cierreVictoria,
            },
          ]);
        } else {
          const siguiente = conversacion.pasos[pasoIndice + 1];
          setPasoIndice((i) => i + 1);
          setMensajes((prev) => [
            ...prev,
            {
              id: `puente-${pasoActual.id}-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
            },
            {
              id: `estafador-${siguiente.id}`,
              autor: "estafador",
              texto: siguiente.mensajeEstafador,
              hora: siguiente.hora,
            },
          ]);
        }
        setEscribiendo(false);
      }, demora);
    },
    [
      activo,
      estadoJuego,
      escribiendo,
      recuperacion,
      pasoIndice,
      totalTrampas,
      pasoActual,
      nivelEstado,
      sinMovimiento,
      conversacion,
      alCambiarReaccion,
    ],
  );

  /** Cierra la tarjeta de aprendizaje, vuelve a un punto seguro y continúa o concluye con calma. */
  const continuarDesdePuntoSeguro = useCallback(() => {
    if (!recuperacion) return;
    const turno = ++contadorId.current;
    const { esUltimaSeccion } = recuperacion;

    setRecuperacion(null);
    setNivelEstado(NIVEL_INICIAL);
    alCambiarReaccion?.("alivio", 0);

    if (!esUltimaSeccion) {
      const siguiente = conversacion.pasos[pasoIndice + 1];
      setPasoIndice((i) => i + 1);
      setMensajes((prev) => [
        ...prev,
        {
          id: `punto-seguro-${turno}`,
          autor: "sistema",
          texto:
            "Returned to a safe point. The scammer keeps pushing—watch for the next red flag.",
        },
        {
          id: `estafador-${siguiente.id}`,
          autor: "estafador",
          texto: siguiente.mensajeEstafador,
          hora: siguiente.hora,
        },
      ]);
      setFeedback({
        tipo: "inicio",
        titulo: "Back at a safe point",
        texto: "Stay sharp—read the next message carefully before replying.",
      });
      return;
    }

    setEstadoJuego("completado_con_alerta");
    setMensajes((prev) => [
      ...prev,
      {
        id: `cierre-alerta-${turno}`,
        autor: "sistema",
        texto:
          "Returned to a safe point. Simulation finished—review all three red flags in the panel.",
      },
    ]);
    setFeedback({
      tipo: "fail",
      titulo: "Simulation finished — review the red flags",
      texto:
        "You reached the end safely. Check all three red flags above so you can spot them in real life.",
    });
  }, [recuperacion, conversacion.pasos, pasoIndice, alCambiarReaccion]);

  /** Muestra una pista suave para la sección actual sin cambiar el estado. */
  const pedirPista = useCallback(() => {
    if (estadoJuego !== "jugando" || recuperacion !== null) return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  }, [estadoJuego, recuperacion, pasoActual.pista]);

  /** Reinicia la conversación en estado Cautela, sin repetir la intro. */
  const reiniciarJuego = useCallback(() => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setPasoIndice(0);
    setEstadosTrampa({});
    setMensajes(mensajesIniciales(conversacion));
    setNivelEstado(NIVEL_INICIAL);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setRecuperacion(null);
    setFeedback(feedbackInicial(conversacion));
  }, [conversacion]);

  return {
    pasoIndice,
    pasoActual,
    estadosTrampa,
    mensajes,
    nivelEstado,
    setNivelEstado,
    alertaActual,
    estadoJuego,
    escribiendo,
    recuperacion,
    pausado,
    terminado,
    feedback,
    alElegirOpcion,
    continuarDesdePuntoSeguro,
    pedirPista,
    reiniciarJuego,
  };
}
