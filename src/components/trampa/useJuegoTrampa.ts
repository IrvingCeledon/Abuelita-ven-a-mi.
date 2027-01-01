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
export type EstadoPaso = "pendiente" | TipoOpcion | "rebobinado";
export type FaseRebobinado = "ninguna" | "consecuencia" | "estatica";

export type Retroalimentacion = {
  tipo: "inicio" | TipoOpcion | "pista" | "rebobinado";
  titulo: string;
  texto: string;
  /** Optional second paragraph explaining why a rewound safer reply protects the visitor. */
  detalle?: string;
};

type RebobinadoPendiente = {
  idUsuario: string;
  idEstafador: string;
  opcionElegida: OpcionRespuesta;
  paso: PasoConversacion;
  pasoIndice: number;
  esUltima: boolean;
  turno: number;
};

const DURACION_CONSECUENCIA_MS = 700;
const DURACION_ESTATICA_MS = 1050;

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

/**
 * Picks the safer reply inserted after rewinding a risky turn:
 * - Steps 1 and 2 use `pass` so the scammer's bridge reply leads naturally into the next step.
 * - Step 3 uses `jaque` so the conversation closes cleanly.
 */
function obtenerOpcionCorregida(paso: PasoConversacion, esUltima: boolean): OpcionRespuesta {
  if (esUltima) {
    return (
      paso.opciones.find((opcion) => opcion.tipo === "jaque") ??
      paso.opciones.find((opcion) => opcion.tipo === "pass") ??
      paso.opciones[0]
    );
  }
  return (
    paso.opciones.find((opcion) => opcion.tipo === "pass") ??
    paso.opciones.find((opcion) => opcion.tipo === "jaque") ??
    paso.opciones[0]
  );
}

type OpcionesHook = {
  conversacion: ConversacionTrampa;
  activo: boolean;
  sinMovimiento: boolean;
  nivelInicial: number;
  alCambiarReaccion?: (reaccion: ReaccionAbuelita, pulsoError?: number) => void;
  alIniciarRebobinado?: () => void;
  alFinalizarRebobinado?: () => void;
};

/**
 * State machine for the "Spot the trap" simulation.
 * Keeps the 5 alert levels and uses a skippable diegetic rewind when a reply triggers
 * `death`, reaches `NIVEL_ESTAFADO`, or picks `fail` on the final step.
 */
export function useJuegoTrampa({
  conversacion,
  activo,
  sinMovimiento,
  nivelInicial,
  alCambiarReaccion,
  alIniciarRebobinado,
  alFinalizarRebobinado,
}: OpcionesHook) {
  const [pasoIndice, setPasoIndice] = useState(0);
  const [estadosTrampa, setEstadosTrampa] = useState<Record<string, EstadoPaso>>({});
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() =>
    buildInitialMessages(conversacion),
  );
  const [nivelEstado, setNivelEstado] = useState(nivelInicial);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [faseRebobinado, setFaseRebobinado] = useState<FaseRebobinado>("ninguna");
  const [feedback, setFeedback] = useState<Retroalimentacion>(() =>
    buildInitialFeedback(conversacion),
  );

  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consequenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewindTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRewindRef = useRef<RebobinadoPendiente | null>(null);
  const turnCounter = useRef(0);

  const clearAllTimers = useCallback(() => {
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    if (consequenceTimerRef.current) {
      clearTimeout(consequenceTimerRef.current);
      consequenceTimerRef.current = null;
    }
    if (rewindTimerRef.current) {
      clearTimeout(rewindTimerRef.current);
      rewindTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  const alertaActual = infoEstado(nivelEstado);
  const totalTrampas = conversacion.pasos.length;
  const pasoActual = conversacion.pasos[Math.min(pasoIndice, totalTrampas - 1)];
  const terminado = estadoJuego !== "jugando";
  const rebobinando = faseRebobinado === "estatica";
  const pausado = faseRebobinado !== "ninguna";

  /**
   * Commits the pending rewind exactly once: clears timers, strips the risky turn, inserts
   * the safer reply and scammer response, updates PanelDerecho feedback, and advances or ends.
   */
  const completarRebobinado = useCallback(() => {
    const pending = pendingRewindRef.current;
    if (!pending) return;

    // Consume immediately so rapid Skip/S presses or timer races cannot duplicate messages.
    pendingRewindRef.current = null;
    clearAllTimers();
    alFinalizarRebobinado?.();

    const {
      idUsuario,
      idEstafador,
      opcionElegida,
      paso,
      pasoIndice: indiceOrigen,
      esUltima,
      turno,
    } = pending;

    const corregida = obtenerOpcionCorregida(paso, esUltima);
    const siguiente = !esUltima ? conversacion.pasos[indiceOrigen + 1] : undefined;

    setFaseRebobinado("ninguna");
    setEstadosTrampa((prev) => ({ ...prev, [paso.id]: "rebobinado" }));

    setMensajes((prev) => {
      const sinTurnoRiesgoso = prev.filter((m) => m.id !== idUsuario && m.id !== idEstafador);
      const nuevos: BurbujaChat[] = [
        {
          id: `rebobinado-sistema-${paso.id}-${turno}`,
          autor: "sistema",
          texto: "Rewound — that reply didn't happen. Trying a safer reply.",
        },
        {
          id: `corregida-usuario-${paso.id}-${turno}`,
          autor: "usuario",
          texto: corregida.texto,
          resultado: corregida.tipo,
          corregida: true,
        },
        {
          id: `corregida-estafador-${paso.id}-${turno}`,
          autor: "estafador",
          texto: corregida.respuestaEstafador,
        },
      ];

      if (siguiente) {
        nuevos.push({
          id: `estafador-${siguiente.id}`,
          autor: "estafador",
          texto: siguiente.mensajeEstafador,
          hora: siguiente.hora,
        });
      } else {
        nuevos.push({
          id: `cierre-rebobinado-${turno}`,
          autor: "sistema",
          texto: conversacion.cierreVictoria,
        });
      }

      return [...sinTurnoRiesgoso, ...nuevos];
    });

    if (siguiente) {
      setPasoIndice(indiceOrigen + 1);
      setNivelEstado(NIVEL_INICIAL);
      alCambiarReaccion?.("alivio", 0);
    } else {
      setEstadoJuego("completado_con_alerta");
      setNivelEstado(NIVEL_SEGURO);
      alCambiarReaccion?.("jaque", 0);
    }

    setFeedback({
      tipo: "rebobinado",
      titulo: `Rewound — ${paso.senal}`,
      texto: opcionElegida.comentario,
      detalle: `${corregida.comentario} ${paso.explicacion}`,
    });
  }, [
    clearAllTimers,
    alFinalizarRebobinado,
    conversacion.pasos,
    conversacion.cierreVictoria,
    alCambiarReaccion,
  ]);

  /** Skips the active static rewind immediately if one is currently playing. */
  const saltarRebobinado = useCallback(() => {
    if (faseRebobinado !== "estatica") return;
    completarRebobinado();
  }, [faseRebobinado, completarRebobinado]);

  const alElegirOpcion = useCallback(
    (opcion: OpcionRespuesta) => {
      if (!activo || estadoJuego !== "jugando" || escribiendo || faseRebobinado !== "ninguna") {
        return;
      }
      const turno = ++turnCounter.current;
      const esUltima = pasoIndice >= totalTrampas - 1;

      /** Runs immediately under reduced motion to prevent double clicks in the same tick. */
      const scheduleReply = (delayMs: number, run: () => void) => {
        if (sinMovimiento) {
          run();
          return;
        }
        setEscribiendo(true);
        replyTimerRef.current = setTimeout(() => {
          replyTimerRef.current = null;
          run();
          setEscribiendo(false);
        }, delayMs);
      };

      const startRewindSequence = (
        idUsuario: string,
        idEstafador: string,
        nivelConsecuencia: number,
        reaccionConsecuencia: ReaccionAbuelita,
        tituloConsecuencia: string,
      ) => {
        pendingRewindRef.current = {
          idUsuario,
          idEstafador,
          opcionElegida: opcion,
          paso: pasoActual,
          pasoIndice,
          esUltima,
          turno,
        };

        if (sinMovimiento) {
          completarRebobinado();
          return;
        }

        setNivelEstado(nivelConsecuencia);
        alCambiarReaccion?.(reaccionConsecuencia, 0);
        setFaseRebobinado("consecuencia");
        setFeedback({
          tipo: opcion.tipo,
          titulo: tituloConsecuencia,
          texto: opcion.comentario,
        });

        setMensajes((prev) => [
          ...prev,
          {
            id: idUsuario,
            autor: "usuario",
            texto: opcion.texto,
            resultado: opcion.tipo,
          },
          {
            id: idEstafador,
            autor: "estafador",
            texto: opcion.respuestaEstafador,
            hora: pasoActual.hora,
          },
        ]);

        consequenceTimerRef.current = setTimeout(() => {
          consequenceTimerRef.current = null;
          if (!pendingRewindRef.current) return;
          setFaseRebobinado("estatica");
          alIniciarRebobinado?.();

          rewindTimerRef.current = setTimeout(() => {
            rewindTimerRef.current = null;
            completarRebobinado();
          }, DURACION_ESTATICA_MS);
        }, DURACION_CONSECUENCIA_MS);
      };

      if (opcion.tipo === "death") {
        startRewindSequence(
          `usuario-${pasoActual.id}-${turno}`,
          `reaccion-${pasoActual.id}-${turno}`,
          NIVEL_ESTAFADO,
          "estafado",
          "Rewinding — let’s try a safer reply",
        );
        return;
      }

      if (opcion.tipo === "fail") {
        const nuevoNivel = Math.min(NIVEL_ESTAFADO, nivelEstado + 1);
        const fueEstafado = nuevoNivel >= NIVEL_ESTAFADO;

        if (fueEstafado || esUltima) {
          startRewindSequence(
            `usuario-${pasoActual.id}-${turno}`,
            `reaccion-${pasoActual.id}-${turno}`,
            nuevoNivel,
            fueEstafado ? "estafado" : "error",
            fueEstafado
              ? "Rewinding — the trap was closing in"
              : "Close call — rewinding to a safer reply",
          );
          return;
        }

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
        setNivelEstado(nuevoNivel);
        alCambiarReaccion?.("error", 0);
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
        alCambiarReaccion?.("jaque", 0);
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
      faseRebobinado,
      pasoIndice,
      totalTrampas,
      pasoActual,
      nivelEstado,
      sinMovimiento,
      conversacion,
      alCambiarReaccion,
      alIniciarRebobinado,
      completarRebobinado,
    ],
  );

  /** Shows a calm hint for the active section without changing the alert level. */
  const pedirPista = useCallback(() => {
    if (estadoJuego !== "jugando" || faseRebobinado !== "ninguna") return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  }, [estadoJuego, faseRebobinado, pasoActual.pista]);

  /** Resets the conversation back to Caution without replaying the 3D intro. */
  const reiniciarJuego = useCallback(() => {
    pendingRewindRef.current = null;
    clearAllTimers();
    alFinalizarRebobinado?.();
    setPasoIndice(0);
    setEstadosTrampa({});
    setMensajes(buildInitialMessages(conversacion));
    setNivelEstado(NIVEL_INICIAL);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setFaseRebobinado("ninguna");
    setFeedback(buildInitialFeedback(conversacion));
  }, [clearAllTimers, alFinalizarRebobinado, conversacion]);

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
    faseRebobinado,
    rebobinando,
    pausado,
    terminado,
    feedback,
    alElegirOpcion,
    saltarRebobinado,
    pedirPista,
    reiniciarJuego,
  };
}
