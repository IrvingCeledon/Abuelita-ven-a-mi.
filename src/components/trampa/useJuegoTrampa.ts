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

/** Paused learning state shown when a reply triggers a trap or ends on a risky choice. */
export type RecuperacionTrampa = {
  tipo: "fail" | "death";
  titulo: string;
  quePaso: string;
  senal: string;
  explicacionSenal: string;
  respuestaSegura: string;
  esUltimaSeccion: boolean;
};

const DEFAULT_INITIAL_FEEDBACK: Retroalimentacion = {
  tipo: "inicio",
  titulo: "Read carefully before replying",
  texto: "You just received a suspicious message. Choose your reply in the chat to stay safe.",
};

function buildInitialFeedback(conversacion: ConversacionTrampa): Retroalimentacion {
  if (!conversacion.introPanel) return DEFAULT_INITIAL_FEEDBACK;
  return {
    tipo: "inicio",
    titulo: conversacion.introPanel.titulo,
    texto: conversacion.introPanel.texto,
  };
}

/** Builds the initial chat history starting with the scammer's opening message. */
function buildInitialMessages(conversacion: ConversacionTrampa): BurbujaChat[] {
  const firstStep = conversacion.pasos[0];
  return [
    {
      id: `estafador-${firstStep.id}`,
      autor: "estafador",
      texto: firstStep.mensajeEstafador,
      hora: firstStep.hora,
    },
  ];
}

/** Picks the clearest safe reply for the current step to show inside the learning card. */
function getSafeReply(paso: PasoConversacion): string {
  const best =
    paso.opciones.find((opcion) => opcion.tipo === "jaque") ??
    paso.opciones.find((opcion) => opcion.tipo === "pass");
  return best?.texto ?? "";
}

type OpcionesHook = {
  conversacion: ConversacionTrampa;
  activo: boolean;
  sinMovimiento: boolean;
  nivelInicial: number;
  alCambiarReaccion?: (reaccion: ReaccionAbuelita, pulsoError?: number) => void;
};

/**
 * State machine for the "Spot the trap" simulation.
 * Preserves the 5 alert levels while pausing calmly with a safe-point learning card
 * whenever a reply triggers a trap or finishes on a risky option.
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
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() =>
    buildInitialMessages(conversacion),
  );
  const [nivelEstado, setNivelEstado] = useState(nivelInicial);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [recuperacion, setRecuperacion] = useState<RecuperacionTrampa | null>(null);
  const [feedback, setFeedback] = useState<Retroalimentacion>(() =>
    buildInitialFeedback(conversacion),
  );

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnCounter = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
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
      const turno = ++turnCounter.current;
      const esUltima = pasoIndice >= totalTrampas - 1;

      /** Runs immediately under reduced motion to prevent double clicks in the same tick. */
      const scheduleReply = (delayMs: number, run: () => void) => {
        if (sinMovimiento) {
          run();
          return;
        }
        setEscribiendo(true);
        timerRef.current = setTimeout(() => {
          run();
          setEscribiendo(false);
        }, delayMs);
      };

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
          titulo: `Red flag spotted: ${pasoActual.senal}`,
          texto: `${opcion.comentario} ${pasoActual.explicacion}`,
        });

        scheduleReply(480, () => {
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
        });
        return;
      }

      if (opcion.tipo === "death") {
        setNivelEstado(NIVEL_ESTAFADO);
        alCambiarReaccion?.("estafado", 0);
        setFeedback({
          tipo: "death",
          titulo: "Paused to review — risky reply",
          texto: opcion.comentario,
        });

        scheduleReply(420, () => {
          setMensajes((prev) => [
            ...prev,
            {
              id: `reaccion-${pasoActual.id}-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
              hora: pasoActual.hora,
            },
          ]);
          setRecuperacion({
            tipo: "death",
            titulo: "Let’s pause and look closely",
            quePaso: opcion.comentario,
            senal: pasoActual.senal,
            explicacionSenal: pasoActual.explicacion,
            respuestaSegura: getSafeReply(pasoActual),
            esUltimaSeccion: esUltima,
          });
        });
        return;
      }

      if (opcion.tipo === "fail") {
        const nuevoNivel = Math.min(NIVEL_ESTAFADO, nivelEstado + 1);
        const fueEstafado = nuevoNivel >= NIVEL_ESTAFADO;

        setNivelEstado(nuevoNivel);
        alCambiarReaccion?.(fueEstafado ? "estafado" : "error", 0);

        if (fueEstafado || esUltima) {
          setFeedback({
            tipo: "fail",
            titulo: fueEstafado
              ? "Paused to review — the scam was closing in"
              : "Close call — pause and review",
            texto: opcion.comentario,
          });

          scheduleReply(480, () => {
            setMensajes((prev) => [
              ...prev,
              {
                id: `reaccion-${pasoActual.id}-${turno}`,
                autor: "estafador",
                texto: opcion.respuestaEstafador,
                hora: pasoActual.hora,
              },
            ]);
            setRecuperacion({
              tipo: "fail",
              titulo: fueEstafado
                ? "Let’s pause before going further"
                : "Close call — that reply kept the chat going",
              quePaso: opcion.comentario,
              senal: pasoActual.senal,
              explicacionSenal: pasoActual.explicacion,
              respuestaSegura: getSafeReply(pasoActual),
              esUltimaSeccion: esUltima,
            });
          });
          return;
        }

        setFeedback({
          tipo: "fail",
          titulo: "Careful — they’re trying to pull you in",
          texto: opcion.comentario,
        });

        scheduleReply(480, () => {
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
        });
        return;
      }

      // Safe progress reply: lowers alert level by 1 and continues to the next section.
      const nuevoNivel = Math.max(NIVEL_SEGURO, nivelEstado - 1);
      setNivelEstado(nuevoNivel);
      alCambiarReaccion?.("alivio", 0);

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
              ? "Good reply — stay alert for the next message"
              : "Good reply",
          texto: opcion.comentario,
        });
      }

      scheduleReply(500, () => {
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
      });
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

  /** Closes the learning dialog, restores a safe alert level, and advances or finishes calmly. */
  const continuarDesdePuntoSeguro = useCallback(() => {
    if (!recuperacion) return;
    const turno = ++turnCounter.current;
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
          texto: "Returned to a safe point. Watch for the next red flag.",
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
        texto: "Read the next message calmly before choosing your reply.",
      });
      return;
    }

    setEstadoJuego("completado_con_alerta");
    setMensajes((prev) => [
      ...prev,
      {
        id: `cierre-alerta-${turno}`,
        autor: "sistema",
        texto: "Returned to a safe point. Review all three red flags in the panel.",
      },
    ]);
    setFeedback({
      tipo: "fail",
      titulo: "Simulation finished — review the red flags",
      texto: "You reached the end safely. Review all three red flags above before moving on.",
    });
  }, [recuperacion, conversacion.pasos, pasoIndice, alCambiarReaccion]);

  /** Shows a calm hint for the active section without changing the alert level. */
  const pedirPista = useCallback(() => {
    if (estadoJuego !== "jugando" || recuperacion !== null) return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  }, [estadoJuego, recuperacion, pasoActual.pista]);

  /** Resets the conversation back to Caution without replaying the 3D intro. */
  const reiniciarJuego = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPasoIndice(0);
    setEstadosTrampa({});
    setMensajes(buildInitialMessages(conversacion));
    setNivelEstado(NIVEL_INICIAL);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setRecuperacion(null);
    setFeedback(buildInitialFeedback(conversacion));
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
