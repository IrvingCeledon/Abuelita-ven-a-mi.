"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Boton from "@/components/base/Boton";
import Flecha from "@/components/base/Flecha";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import { ANIMALES, type AnimalId } from "@/datos/animales";
import {
  obtenerConversacion,
  type ConversacionTrampa,
  type OpcionRespuesta,
} from "@/datos/mensajes";
import ChatTelefono, { type BurbujaChat } from "./ChatTelefono";
import {
  copiarResultadoAlPortapapeles,
  copiarSoloTexto,
  type DatosCompartir,
  type ResumenTrampa,
} from "./compartirResultado";
import {
  calcularClima,
  categoriaClima,
  escenaInicial,
  MAX_PELIGRO,
  type EstadoEscenaTrampa,
} from "./estadoTrampa";
import type { CapasPantalla } from "./Telefono3D";
import estilos from "./trampa.module.css";

const EscenaTrampa = dynamic(() => import("./EscenaTrampa"), { ssr: false });

type Props = {
  animal: AnimalId;
  alTerminar: () => void;
  independiente?: boolean;
};

type EstadoJuego = "jugando" | "ganado" | "estafado";
type EstadoTrampa = "pendiente" | "progreso" | "jaque";
type Retroalimentacion = {
  tipo: "inicio" | "progreso" | "jaque" | "error" | "pista";
  titulo: string;
  texto: string;
};

const FEEDBACK_INICIAL: Retroalimentacion = {
  tipo: "inicio",
  titulo: "Read carefully before replying",
  texto:
    "Each message has 4 replies. Careful replies lower danger; risky ones raise it. Reaching 3 danger means the scam worked.",
};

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

/**
 * El juego "Encuentra la trampa".
 *
 * Lo abre `Detalle.tsx` al presionar "Show me the message" y también funciona solo en `/trampa`.
 * Conecta el historial de conversación con la escena 3D ({@link EscenaTrampa}) y con el panel
 * de compartir al terminar ({@link copiarResultadoAlPortapapeles}).
 *
 * ! No cambies los nombres de `animal` y `alTerminar`: así lo llama el carrusel.
 */
export default function Trampa({ animal, alTerminar, independiente = false }: Props) {
  const datosAnimal = ANIMALES.find(({ id }) => id === animal);
  const conversacion = obtenerConversacion(animal);

  if (!datosAnimal || !conversacion) {
    return (
      <>
        <h2 id="animal-elegido">Coming soon</h2>
        <p style={{ marginBottom: "2rem" }}>{datosAnimal?.nombre}’s message will be here.</p>
        <Boton onClick={alTerminar}>See the other animals</Boton>
      </>
    );
  }

  return (
    <JuegoConversacion
      key={animal}
      nombreAnimal={datosAnimal.nombre}
      colorAnimal={datosAnimal.color}
      conversacion={conversacion}
      alTerminar={alTerminar}
      independiente={independiente}
    />
  );
}

type PropsJuego = {
  nombreAnimal: string;
  colorAnimal: string;
  conversacion: ConversacionTrampa;
  alTerminar: () => void;
  independiente: boolean;
};

/**
 * Administra las 3 secciones de la conversación, el peligro acumulado (0 a 3),
 * el tamaño de letra del chat, el puente 3D y las acciones para compartir el resultado.
 */
function JuegoConversacion({
  nombreAnimal,
  colorAnimal,
  conversacion,
  alTerminar,
  independiente,
}: PropsJuego) {
  const sinMovimiento = useSinMovimiento();
  const [contenedorPortal, setContenedorPortal] = useState<Element | null>(null);
  const [pasoIndice, setPasoIndice] = useState(0);
  const [estadosTrampa, setEstadosTrampa] = useState<Record<string, EstadoTrampa>>({});
  const [probadas, setProbadas] = useState<string[]>([]);
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() => mensajesIniciales(conversacion));
  const [peligro, setPeligro] = useState(0);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [textoGrande, setTextoGrande] = useState(false);
  const [mostrarCompartir, setMostrarCompartir] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState("");
  const [feedback, setFeedback] = useState<Retroalimentacion>(FEEDBACK_INICIAL);

  const escenaRef = useRef<EstadoEscenaTrampa>(escenaInicial(colorAnimal, sinMovimiento));
  const capasPantalla = useRef<CapasPantalla>({ externo: null, camara: null, objeto: null });
  const capa3DRef = useRef<HTMLDivElement>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contadorId = useRef(0);

  const superadas = Object.values(estadosTrampa).filter((e) => e !== "pendiente").length;
  const jaques = Object.values(estadosTrampa).filter((e) => e === "jaque").length;
  const nivelClima = calcularClima(estadoJuego, peligro, superadas, jaques);
  const climaEtiqueta = categoriaClima(nivelClima);
  const totalTrampas = conversacion.pasos.length;
  const pasoActual = conversacion.pasos[Math.min(pasoIndice, totalTrampas - 1)];

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  useEffect(() => {
    escenaRef.current.climaMeta = nivelClima;
    escenaRef.current.sinMovimiento = sinMovimiento;
    if (sinMovimiento) {
      escenaRef.current.transicion = 0;
      escenaRef.current.pulsoError = 0;
    }
  }, [nivelClima, sinMovimiento]);

  const alMontarAncla = useCallback(
    (nodo: HTMLDivElement | null) => {
      if (independiente) return;
      const grupo = nodo?.closest('[role="group"]') ?? null;
      setContenedorPortal((actual) => (actual === grupo ? actual : grupo));
    },
    [independiente],
  );

  /** Procesa la respuesta elegida: aplica daño/peligro, progreso de sección o jaque al estafador. */
  const alElegirOpcion = (opcion: OpcionRespuesta) => {
    if (estadoJuego !== "jugando" || escribiendo) return;
    const turno = ++contadorId.current;

    setMensajes((prev) => [
      ...prev,
      {
        id: `usuario-${pasoActual.id}-${turno}`,
        autor: "usuario",
        texto: opcion.texto,
        resultado: opcion.tipo,
      },
    ]);

    if (opcion.tipo === "error") {
      const dano = opcion.dano ?? 1;
      const nuevoPeligro = Math.min(MAX_PELIGRO, peligro + dano);
      const fueEstafado = Boolean(opcion.estafado) || nuevoPeligro >= MAX_PELIGRO;

      setProbadas((prev) => (prev.includes(opcion.id) ? prev : [...prev, opcion.id]));
      setPeligro(nuevoPeligro);
      escenaRef.current.reaccion = "error";
      if (!sinMovimiento) escenaRef.current.pulsoError = 1;

      if (fueEstafado) {
        setEstadoJuego("estafado");
        setFeedback({
          tipo: "error",
          titulo: "You got scammed — here’s how it happened",
          texto: opcion.comentario,
        });
      } else {
        setFeedback({
          tipo: "error",
          titulo: dano > 1 ? `High risk (+${dano} danger)` : "That reply raised the danger",
          texto: opcion.comentario,
        });
      }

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
          ...(fueEstafado
            ? [
                {
                  id: `estafado-${turno}`,
                  autor: "sistema" as const,
                  texto: conversacion.cierreEstafado,
                },
              ]
            : []),
        ]);
        setEscribiendo(false);
      }, demora);
      return;
    }

    const esJaque = opcion.tipo === "jaque";
    const resultadoPaso: EstadoTrampa = esJaque ? "jaque" : "progreso";
    const alivio = esJaque ? 2 : 1;
    const esUltima = pasoIndice >= totalTrampas - 1;

    setEstadosTrampa((prev) => ({ ...prev, [pasoActual.id]: resultadoPaso }));
    setProbadas([]);
    setPeligro((actual) => Math.max(0, actual - alivio));
    escenaRef.current.reaccion = "acierto";

    if (esUltima) setEstadoJuego("ganado");
    setFeedback({
      tipo: opcion.tipo,
      titulo: esJaque
        ? `Check! Trap ${pasoIndice + 1}: ${pasoActual.senal}`
        : `Section ${pasoIndice + 1} passed · Danger −1`,
      texto: esJaque ? pasoActual.explicacion : opcion.comentario,
    });

    const demora = sinMovimiento ? 0 : 520;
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
  };

  /** Muestra una pista suave para la sección actual sin sumar peligro. */
  const pedirPista = () => {
    if (estadoJuego !== "jugando") return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  };

  /** Reinicia la conversación, el peligro y vuelve a disparar la transición de vidrio. */
  const jugarDeNuevo = () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setPasoIndice(0);
    setEstadosTrampa({});
    setProbadas([]);
    setMensajes(mensajesIniciales(conversacion));
    setPeligro(0);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setMostrarCompartir(false);
    setAvisoCompartir("");
    setFeedback(FEEDBACK_INICIAL);
    escenaRef.current.reaccion = "neutro";
    escenaRef.current.pulsoError = 0;
    if (!sinMovimiento) escenaRef.current.transicion = 1;
  };

  /** Reúne el estado final y la referencia al lienzo 3D para generar la captura compartible. */
  const obtenerDatosCompartir = (): DatosCompartir => {
    const trampas: ResumenTrampa[] = conversacion.pasos.map((paso) => ({
      senal: paso.senal,
      estado: estadosTrampa[paso.id] ?? "pendiente",
    }));
    return {
      nombreAnimal,
      colorAnimal,
      resultado: estadoJuego === "ganado" ? "ganado" : "estafado",
      peligroFinal: peligro,
      maxPeligro: MAX_PELIGRO,
      trampas,
      lienzo3D: capa3DRef.current?.querySelector("canvas") ?? null,
    };
  };

  /** Copia al portapapeles la captura PNG del estado final junto con el mensaje "Look what I got!". */
  const copiarCaptura = async () => {
    const mensaje = await copiarResultadoAlPortapapeles(obtenerDatosCompartir());
    setAvisoCompartir(mensaje);
  };

  /** Copia al portapapeles solo el resumen de texto con "Look what I got!". */
  const copiarMensaje = async () => {
    const mensaje = await copiarSoloTexto(obtenerDatosCompartir());
    setAvisoCompartir(mensaje);
  };

  const terminado = estadoJuego !== "jugando";

  const capa3D = (
    <div ref={capa3DRef} className={estilos.escenaFondo} data-clima={climaEtiqueta}>
      {!independiente && <div className={estilos.respaldoVolver} aria-hidden="true" />}
      <EscenaTrampa escena={escenaRef} capasPantalla={capasPantalla} />
      <div
        ref={(nodo) => {
          capasPantalla.current.externo = nodo;
        }}
        className={estilos.proyeccionExterna}
      >
        <div
          ref={(nodo) => {
            capasPantalla.current.camara = nodo;
          }}
          className={estilos.proyeccionCamara}
        >
          <div
            ref={(nodo) => {
              capasPantalla.current.objeto = nodo;
            }}
            className={estilos.proyeccionObjeto}
          >
            <ChatTelefono
              contacto={conversacion.contacto}
              subtitulo={conversacion.subtitulo}
              mensajes={mensajes}
              opciones={pasoActual.opciones}
              probadas={probadas}
              estadoJuego={estadoJuego}
              escribiendo={escribiendo}
              clima={climaEtiqueta}
              textoGrande={textoGrande}
              sinMovimiento={sinMovimiento}
              alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
              alElegir={alElegirOpcion}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const panelDerecho = (
    <div ref={alMontarAncla} className={estilos.panel} data-clima={climaEtiqueta}>
      <h2 id="animal-elegido" className={estilos.titulo}>
        {nombreAnimal}
      </h2>
      <p className={estilos.instruccion}>
        {estadoJuego === "ganado"
          ? "You outsmarted the scammer."
          : estadoJuego === "estafado"
            ? "The Wasp caught you this time."
            : "Reply inside the phone to spot the 3 traps."}
      </p>

      <div
        className={estilos.barraPeligro}
        aria-label={`Danger level ${peligro} of ${MAX_PELIGRO}`}
      >
        <span>
          Danger: {peligro} / {MAX_PELIGRO}
        </span>
        <span className={estilos.puntosPeligro} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className={estilos.puntoPeligro} data-activo={i < peligro} />
          ))}
        </span>
      </div>

      <ol className={estilos.listaTrampas} aria-label="Traps progress">
        {conversacion.pasos.map((paso, i) => {
          const estado = estadosTrampa[paso.id] ?? "pendiente";
          return (
            <li key={paso.id} className={estilos.itemTrampa} data-estado={estado}>
              <span className={estilos.iconoTrampa} aria-hidden="true">
                {estado === "jaque" ? "★" : estado === "progreso" ? "✓" : i + 1}
              </span>
              <span className={estilos.nombreTrampa}>
                {estado === "pendiente" ? `Trap ${i + 1} — not spotted yet` : paso.senal}
              </span>
              {estado !== "pendiente" && (
                <span className={estilos.etiquetaEstado}>
                  {estado === "jaque" ? "Check" : "Passed"}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className={estilos.feedback} data-tipo={feedback.tipo} aria-live="polite">
        <p className={estilos.feedbackTitulo}>{feedback.titulo}</p>
        <p className={estilos.feedbackTexto}>{feedback.texto}</p>
      </div>

      {terminado && <p className={estilos.accionFinal}>{conversacion.accion}</p>}

      <div className={estilos.controles}>
        {terminado ? (
          <>
            <Boton onClick={() => setMostrarCompartir((v) => !v)}>Show it to someone</Boton>
            <button type="button" className={estilos.botonSecundario} onClick={jugarDeNuevo}>
              {estadoJuego === "estafado" ? "Try again" : "Play again"}
            </button>
            <button type="button" className={estilos.botonSecundario} onClick={alTerminar}>
              See the other animals
            </button>
          </>
        ) : (
          <button type="button" className={estilos.botonSecundario} onClick={pedirPista}>
            Give me a hint
          </button>
        )}
      </div>

      {terminado && mostrarCompartir && (
        <div className={estilos.cajaCompartir}>
          <p className={estilos.compartirTitulo}>Share your result</p>
          <div className={estilos.compartirBotones}>
            <button type="button" className={estilos.botonCopiar} onClick={copiarCaptura}>
              Copy snapshot & message
            </button>
            <button type="button" className={estilos.botonRed} onClick={copiarMensaje}>
              Copy text
            </button>
            {["WhatsApp", "X", "Facebook"].map((red) => (
              <button
                key={red}
                type="button"
                className={estilos.botonRed}
                onClick={() =>
                  setAvisoCompartir(`${red} sharing is coming soon — use Copy snapshot for now.`)
                }
              >
                {red}
              </button>
            ))}
          </div>
          {avisoCompartir && (
            <p className={estilos.estadoCompartir} aria-live="polite">
              {avisoCompartir}
            </p>
          )}
        </div>
      )}
    </div>
  );

  if (independiente) {
    return (
      <section
        className={estilos.pantallaSola}
        data-clima={climaEtiqueta}
        aria-labelledby="animal-elegido"
      >
        {capa3D}
        <Link href="/carrusel" className={estilos.volverSolo}>
          <Flecha izquierda />
          Back to carousel
        </Link>
        <div className={estilos.panelSolo}>{panelDerecho}</div>
      </section>
    );
  }

  return (
    <>
      {contenedorPortal && createPortal(capa3D, contenedorPortal)}
      {panelDerecho}
    </>
  );
}
