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

/** Recorded choices for a completed (or rewound) section so PanelDerecho can display a comparison. */
export type RegistroPaso = {
  tipoElegido: TipoOpcion;
  opcionElegidaId: string;
  opcionReemplazoId?: string;
};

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

const DURACION_ESTATICA_MS = 1000;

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
 * Selects the safer reply used after rewinding a risky turn:
 * - Steps 1 and 2 use `pass` so the scammer's reply bridges naturally to the next section.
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
 * Keeps the 5 alert levels, waits for manual rewind confirmation (`pendienteRebobinado`)
 * after a risky trap trigger, runs a skippable static rewind (`rebobinando`), and stores
 * per-section choice history (`historialPasos`) for the review accordion.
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
  const [historialPasos, setHistorialPasos] = useState<Record<string, RegistroPaso>>({});
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() => buildInitialMessages(conversacion));
  const [nivelEstado, setNivelEstado] = useState(nivelInicial);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [pendienteRebobinado, setPendienteRebobinado] = useState(false);
  const [rebobinando, setRebobinando] = useState(false);
  const [feedback, setFeedback] = useState<Retroalimentacion>(() =>
    buildInitialFeedback(conversacion),
  );

  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewindTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRewindRef = useRef<RebobinadoPendiente | null>(null);
  const turnCounter = useRef(0);

  const clearAllTimers = useCallback(() => {
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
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
  const pausado = pendienteRebobinado || rebobinando;

  /**
   * Commits the pending rewind exactly once: consumes `pendingRewindRef`, clears timers,
   * replaces the risky turn with the safer reply, records history, and advances or ends.
   */
  const completarRebobinado = useCallback(() => {
    const pending = pendingRewindRef.current;
    if (!pending) return;

    // Consume immediately so rapid Skip/S presses or timer races cannot run twice.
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

    const reemplazo = obtenerOpcionCorregida(paso, esUltima);
    const siguiente = !esUltima ? conversacion.pasos[indiceOrigen + 1] : undefined;

    setPendienteRebobinado(false);
    setRebobinando(false);
    setEstadosTrampa((prev) => ({ ...prev, [paso.id]: "rebobinado" }));
    setHistorialPasos((prev) => ({
      ...prev,
      [paso.id]: {
        tipoElegido: opcionElegida.tipo,
        opcionElegidaId: opcionElegida.id,
        opcionReemplazoId: reemplazo.id,
      },
    }));

    setMensajes((prev) => {
      const sinTurnoRiesgoso = prev.filter((m) => m.id !== idUsuario && m.id !== idEstafador);
      const nuevos: BurbujaChat[] = [
        {
          id: `rebobinado-sistema-${paso.id}-${turno}`,
          autor: "sistema",
          texto: "Rewound — trying a safer reply.",
        },
        {
          id: `corregida-usuario-${paso.id}-${turno}`,
          autor: "usuario",
          texto: reemplazo.texto,
          resultado: reemplazo.tipo,
          corregida: true,
        },
        {
          id: `corregida-estafador-${paso.id}-${turno}`,
          autor: "estafador",
          texto: reemplazo.respuestaEstafador,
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
      detalle: `${reemplazo.comentario} ${paso.explicacion}`,
    });
  }, [
    clearAllTimers,
    alFinalizarRebobinado,
    conversacion.pasos,
    conversacion.cierreVictoria,
    alCambiarReaccion,
  ]);

  /** Triggered manually by the visitor to rewind the risky reply and apply a safer one. */
  const iniciarRebobinado = useCallback(() => {
    if (!pendienteRebobinado || !pendingRewindRef.current) return;
    setPendienteRebobinado(false);

    if (sinMovimiento) {
      completarRebobinado();
      return;
    }

    setRebobinando(true);
    alIniciarRebobinado?.();
    rewindTimerRef.current = setTimeout(() => {
      rewindTimerRef.current = null;
      completarRebobinado();
    }, DURACION_ESTATICA_MS);
  }, [pendienteRebobinado, sinMovimiento, alIniciarRebobinado, completarRebobinado]);

  /** Skips the active static rewind animation immediately if one is currently playing. */
  const saltarRebobinado = useCallback(() => {
    if (!rebobinando) return;
    completarRebobinado();
  }, [rebobinando, completarRebobinado]);

  const alElegirOpcion = useCallback(
    (opcion: OpcionRespuesta) => {
      if (
        !activo ||
        estadoJuego !== "jugando" ||
        escribiendo ||
        pendienteRebobinado ||
        rebobinando
      ) {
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

      const enterPendingRewind = (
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

        setNivelEstado(nivelConsecuencia);
        alCambiarReaccion?.(reaccionConsecuencia, 0);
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
        ]);

        // Show the scammer's reaction first, then wait for the visitor to click Rewind.
        scheduleReply(420, () => {
          setMensajes((prev) => [
            ...prev,
            {
              id: idEstafador,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
              hora: pasoActual.hora,
            },
          ]);
          setPendienteRebobinado(true);
        });
      };

      if (opcion.tipo === "death") {
        enterPendingRewind(
          `usuario-${pasoActual.id}-${turno}`,
          `reaccion-${pasoActual.id}-${turno}`,
          NIVEL_ESTAFADO,
          "estafado",
          "Look at how they reacted — ready to rewind?",
        );
        return;
      }

      if (opcion.tipo === "fail") {
        const nuevoNivel = Math.min(NIVEL_ESTAFADO, nivelEstado + 1);
        const fueEstafado = nuevoNivel >= NIVEL_ESTAFADO;

        if (fueEstafado || esUltima) {
          enterPendingRewind(
            `usuario-${pasoActual.id}-${turno}`,
            `reaccion-${pasoActual.id}-${turno}`,
            nuevoNivel,
            fueEstafado ? "estafado" : "error",
            fueEstafado
              ? "The trap was closing in — ready to rewind?"
              : "Close call — ready to rewind and try a safer reply?",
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
        setHistorialPasos((prev) => ({
          ...prev,
          [pasoActual.id]: {
            tipoElegido: opcion.tipo,
            opcionElegidaId: opcion.id,
          },
        }));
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
      setHistorialPasos((prev) => ({
        ...prev,
        [pasoActual.id]: {
          tipoElegido: opcion.tipo,
          opcionElegidaId: opcion.id,
        },
      }));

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
      pendienteRebobinado,
      rebobinando,
      pasoIndice,
      totalTrampas,
      pasoActual,
      nivelEstado,
      sinMovimiento,
      conversacion,
      alCambiarReaccion,
    ],
  );

  /** Shows a calm hint for the active section without changing the alert level. */
  const pedirPista = useCallback(() => {
    if (estadoJuego !== "jugando" || pendienteRebobinado || rebobinando) return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  }, [estadoJuego, pendienteRebobinado, rebobinando, pasoActual.pista]);

  /** Resets the conversation back to Caution without replaying the 3D intro. */
  const reiniciarJuego = useCallback(() => {
    pendingRewindRef.current = null;
    clearAllTimers();
    alFinalizarRebobinado?.();
    setPasoIndice(0);
    setEstadosTrampa({});
    setHistorialPasos({});
    setMensajes(buildInitialMessages(conversacion));
    setNivelEstado(NIVEL_INICIAL);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setPendienteRebobinado(false);
    setRebobinando(false);
    setFeedback(buildInitialFeedback(conversacion));
  }, [clearAllTimers, alFinalizarRebobinado, conversacion]);

  return {
    pasoIndice,
    pasoActual,
    estadosTrampa,
    historialPasos,
    mensajes,
    nivelEstado,
    setNivelEstado,
    alertaActual,
    estadoJuego,
    escribiendo,
    pendienteRebobinado,
    rebobinando,
    pausado,
    terminado,
    feedback,
    alElegirOpcion,
    iniciarRebobinado,
    saltarRebobinado,
    pedirPista,
    reiniciarJuego,
  };
}
