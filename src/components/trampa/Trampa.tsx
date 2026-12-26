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
  type TipoOpcion,
} from "@/datos/mensajes";
import { TIEMPOS_INTRO } from "./camaraTrampa";
import ChatLaptop from "./ChatLaptop";
import ChatTelefono, { type BurbujaChat } from "./ChatTelefono";
import {
  compartirEnRed,
  copiarCapturaConTexto,
  descargarCapturaConTexto,
  type DatosCompartir,
  type RedSocial,
  type ResultadoCompartir,
  type ResumenTrampa,
} from "./compartirResultado";
import {
  escenaInicial,
  infoEstado,
  NIVEL_ESTAFADO,
  NIVEL_INICIAL,
  NIVEL_SEGURO,
  type EstadoEscenaTrampa,
  type FaseIntro,
} from "./estadoTrampa";
import type { CapasPantalla, VistaPreviaTelefono } from "./Telefono3D";
import estilos from "./trampa.module.css";

const EscenaTrampa = dynamic(() => import("./EscenaTrampa"), { ssr: false });

type Props = {
  animal: AnimalId;
  alTerminar: () => void;
  independiente?: boolean;
};

type EstadoJuego = "jugando" | "ganado" | "estafado";
type EstadoPaso = "pendiente" | TipoOpcion;
type Retroalimentacion = {
  tipo: "inicio" | TipoOpcion | "pista";
  titulo: string;
  texto: string;
};

const FEEDBACK_INICIAL_PREDETERMINADO: Retroalimentacion = {
  tipo: "inicio",
  titulo: "Read carefully before replying",
  texto:
    "Grandma just received a suspicious message. Choose her reply inside the phone to keep her safe.",
};

function feedbackInicial(conversacion: ConversacionTrampa): Retroalimentacion {
  if (!conversacion.introPanel) return FEEDBACK_INICIAL_PREDETERMINADO;
  return {
    tipo: "inicio",
    titulo: conversacion.introPanel.titulo,
    texto: conversacion.introPanel.texto,
  };
}

const TECLAS_IGNORADAS = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "Meta"]);

const REDES_COMPARTIR: readonly { id: RedSocial; etiqueta: string }[] = [
  { id: "whatsapp", etiqueta: "WhatsApp" },
  { id: "instagram", etiqueta: "Instagram" },
  { id: "facebook", etiqueta: "Facebook" },
  { id: "x", etiqueta: "X" },
];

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
 * Conecta el historial de conversación con la escena 3D de la abuelita ({@link EscenaTrampa})
 * y el panel de estado de 5 niveles (Seguro, Cautela, Duda, Peligro, Estafado).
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
      animal={animal}
      nombreAnimal={datosAnimal.nombre}
      colorAnimal={datosAnimal.color}
      conversacion={conversacion}
      alTerminar={alTerminar}
      independiente={independiente}
    />
  );
}

type PropsJuego = {
  animal: AnimalId;
  nombreAnimal: string;
  colorAnimal: string;
  conversacion: ConversacionTrampa;
  alTerminar: () => void;
  independiente: boolean;
};

/**
 * Administra la secuencia inicial con pausas adaptada a cada escenario (estática -> alerta o
 * corazones -> acercamiento con situación / hombro -> zoom al celular), los 5 estados y las 4 opciones.
 */
function JuegoConversacion({
  animal,
  nombreAnimal,
  colorAnimal,
  conversacion,
  alTerminar,
  independiente,
}: PropsJuego) {
  const sinMovimiento = useSinMovimiento();
  const esSerpiente = animal === "serpiente";
  const esRata = animal === "rata";
  const esCafeteria = esSerpiente || esRata;
  const usaLaptop = conversacion.dispositivo === "laptop";
  const [contenedorPortal, setContenedorPortal] = useState<Element | null>(null);
  const [faseIntro, setFaseIntro] = useState<FaseIntro>(sinMovimiento ? "jugando" : "estatica");
  const [leyendaLista, setLeyendaLista] = useState(false);
  const [pasoIndice, setPasoIndice] = useState(0);
  const [estadosTrampa, setEstadosTrampa] = useState<Record<string, EstadoPaso>>({});
  const [mensajes, setMensajes] = useState<BurbujaChat[]>(() => mensajesIniciales(conversacion));
  /** Empieza en Safe (0) y cambia a Caution (1) al recibir la alerta (avispa) o abrir el chat (serpiente). */
  const [nivelEstado, setNivelEstado] = useState(sinMovimiento ? NIVEL_INICIAL : NIVEL_SEGURO);
  const [estadoJuego, setEstadoJuego] = useState<EstadoJuego>("jugando");
  const [escribiendo, setEscribiendo] = useState(false);
  const [textoGrande, setTextoGrande] = useState(false);
  const [mostrarCompartir, setMostrarCompartir] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState<ResultadoCompartir | null>(null);
  const [feedback, setFeedback] = useState<Retroalimentacion>(() => feedbackInicial(conversacion));

  const escenaRef = useRef<EstadoEscenaTrampa>(escenaInicial(colorAnimal, sinMovimiento));
  const capasPantalla = useRef<CapasPantalla>({ externo: null, camara: null, objeto: null });
  const capa3DRef = useRef<HTMLDivElement>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contadorId = useRef(0);

  const alertaActual = infoEstado(nivelEstado);
  const totalTrampas = conversacion.pasos.length;
  const pasoActual = conversacion.pasos[Math.min(pasoIndice, totalTrampas - 1)];
  const jugandoActivo = faseIntro === "jugando";
  const esperandoAvance = (faseIntro === "alerta" && leyendaLista) || faseIntro === "hombro";
  /** Muestra el botón Skip animado durante cada cambio de pantalla (animal->abuelita, abuelita->hombro, hombro->zoom). */
  const enTransicion =
    faseIntro === "estatica" ||
    faseIntro === "calma" ||
    faseIntro === "viajeHombro" ||
    faseIntro === "viajeZoom";

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  useEffect(() => {
    escenaRef.current.nivelMeta = nivelEstado;
    escenaRef.current.sinMovimiento = sinMovimiento;
    if (sinMovimiento) {
      escenaRef.current.fase = "jugando";
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.camaraAvance = 2;
      escenaRef.current.pulsoError = 0;
      escenaRef.current.alertaPulso = 0;
    }
  }, [nivelEstado, sinMovimiento]);

  /**
   * Al despejar la estática (`calma`), espera un instante en `Safe` y luego dispara el primer aviso:
   * - En `avispa`: alerta amenazante, cara sorprendida y cambio inmediato a `Caution`.
   * - En `serpiente`: brotan los corazones y notificación cálida sobre la persona aún en `Safe`.
   */
  useEffect(() => {
    if (faseIntro !== "calma") return;
    const tAlerta = setTimeout(() => {
      const nivelAlAlertar = esSerpiente ? NIVEL_SEGURO : NIVEL_INICIAL;
      setNivelEstado(nivelAlAlertar);
      setFaseIntro("alerta");
      escenaRef.current.fase = "alerta";
      escenaRef.current.nivelMeta = nivelAlAlertar;
      escenaRef.current.reaccion = esSerpiente ? "normal" : "sorpresa";
      escenaRef.current.alertaPulso = 1;
      escenaRef.current.pulsoError = esSerpiente ? 0 : 0.65;
    }, TIEMPOS_INTRO.calma * 1000);
    return () => clearTimeout(tAlerta);
  }, [faseIntro, esSerpiente]);

  /** Tras el primer aviso/corazones, muestra la leyenda para presionar cualquier tecla o botón. */
  useEffect(() => {
    if (faseIntro !== "alerta") return;
    const tLeyenda = setTimeout(() => {
      setLeyendaLista(true);
    }, TIEMPOS_INTRO.esperaLeyendaAlerta * 1000);
    return () => clearTimeout(tLeyenda);
  }, [faseIntro]);

  /**
   * Avanza o acelera la animación al presionar cualquier tecla o clic:
   * - Durante estática o calma -> salta directo a la alerta / corazones.
   * - En alerta -> avanza hacia la segunda vista (hombro en avispa, zoom a la persona en serpiente).
   * - Viajando -> llega directo a la pausa intermedia.
   * - En pausa intermedia -> inicia el cambio de escena / zoom hacia el celular.
   * - Haciendo zoom -> entra directo al juego.
   */
  const avanzarIntro = useCallback(() => {
    if (faseIntro === "estatica" || faseIntro === "calma") {
      const nivelAlAlertar = esSerpiente ? NIVEL_SEGURO : NIVEL_INICIAL;
      setNivelEstado(nivelAlAlertar);
      setFaseIntro("alerta");
      setLeyendaLista(true);
      escenaRef.current.fase = "alerta";
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.nivelMeta = nivelAlAlertar;
      escenaRef.current.reaccion = esSerpiente ? "normal" : "sorpresa";
      escenaRef.current.alertaPulso = 1;
      escenaRef.current.pulsoError = esSerpiente ? 0 : 0.55;
      return;
    }
    if (faseIntro === "alerta") {
      setLeyendaLista(false);
      setFaseIntro("viajeHombro");
      escenaRef.current.fase = "viajeHombro";
      return;
    }
    if (faseIntro === "viajeHombro") {
      setFaseIntro("hombro");
      escenaRef.current.fase = "hombro";
      escenaRef.current.camaraAvance = 1;
      return;
    }
    if (faseIntro === "hombro") {
      setFaseIntro("viajeZoom");
      escenaRef.current.fase = "viajeZoom";
      if (esSerpiente) {
        setNivelEstado(NIVEL_INICIAL);
        escenaRef.current.nivelMeta = NIVEL_INICIAL;
      }
      return;
    }
    if (faseIntro === "viajeZoom") {
      setNivelEstado(NIVEL_INICIAL);
      setFaseIntro("jugando");
      escenaRef.current.fase = "jugando";
      escenaRef.current.nivelMeta = NIVEL_INICIAL;
      escenaRef.current.camaraAvance = 2;
    }
  }, [faseIntro, esSerpiente]);

  /**
   * Escucha el teclado durante toda la intro:
   * - Tecla `S` (atajo del botón `Skip`) y cualquier otra tecla (salvo Escape/Tab/modificadores)
   *   brincan al siguiente paso de la secuencia:
   *   estática -> abuela recibe mensaje -> panorámica del hombro -> zoom al teléfono con opciones.
   */
  useEffect(() => {
    if (jugandoActivo) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (TECLAS_IGNORADAS.has(e.key)) return;
      e.preventDefault();
      avanzarIntro();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [jugandoActivo, avanzarIntro]);

  const alMontarAncla = useCallback(
    (nodo: HTMLDivElement | null) => {
      if (independiente) return;
      const grupo = nodo?.closest('[role="group"]') ?? null;
      setContenedorPortal((actual) => (actual === grupo ? actual : grupo));
    },
    [independiente],
  );

  const alCambiarFase = useCallback((nuevaFase: FaseIntro) => {
    setFaseIntro(nuevaFase);
  }, []);

  /**
   * Procesa las 4 opciones según las reglas del juego:
   * - `jaque`: atrapa al estafador y termina la trampa de inmediato en cualquier sección.
   * - `pass`: restaura 1 punto (hacia Seguro) y avanza de sección; llegar a Seguro no termina la trampa.
   * - `fail`: quita 1 punto (hacia Estafado) y cambia de sección; llegar a Estafado termina la trampa.
   * - `death`: respuesta fatal, termina la trampa al instante con victoria del estafador.
   */
  const alElegirOpcion = (opcion: OpcionRespuesta) => {
    if (!jugandoActivo || estadoJuego !== "jugando" || escribiendo) return;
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
      escenaRef.current.reaccion = "jaque";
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
      setEstadoJuego("estafado");
      escenaRef.current.reaccion = "estafado";
      if (!sinMovimiento) escenaRef.current.pulsoError = 1;
      setFeedback({
        tipo: "death",
        titulo: "Scammed — fatal mistake",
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
          {
            id: `estafado-${turno}`,
            autor: "sistema",
            texto: conversacion.cierreEstafado,
          },
        ]);
        setEscribiendo(false);
      }, demora);
      return;
    }

    if (opcion.tipo === "fail") {
      const nuevoNivel = Math.min(NIVEL_ESTAFADO, nivelEstado + 1);
      const fueEstafado = nuevoNivel >= NIVEL_ESTAFADO;

      setNivelEstado(nuevoNivel);
      escenaRef.current.reaccion = fueEstafado ? "estafado" : "error";
      if (!sinMovimiento) escenaRef.current.pulsoError = 1;

      if (fueEstafado) {
        setEstadoJuego("estafado");
        setFeedback({
          tipo: "fail",
          titulo: "The trap closed in",
          texto: opcion.comentario,
        });
      } else if (esUltima) {
        setEstadoJuego("ganado");
        setFeedback({
          tipo: "fail",
          titulo: "Close call",
          texto: opcion.comentario,
        });
      } else {
        setFeedback({
          tipo: "fail",
          titulo: "Careful — they’re pulling you in",
          texto: opcion.comentario,
        });
      }

      const demora = sinMovimiento ? 0 : 480;
      setEscribiendo(demora > 0);
      temporizador.current = setTimeout(() => {
        if (fueEstafado) {
          setMensajes((prev) => [
            ...prev,
            {
              id: `reaccion-${pasoActual.id}-${turno}`,
              autor: "estafador",
              texto: opcion.respuestaEstafador,
              hora: pasoActual.hora,
            },
            {
              id: `estafado-${turno}`,
              autor: "sistema",
              texto: conversacion.cierreEstafado,
            },
          ]);
        } else if (esUltima) {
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
      return;
    }

    // opcion.tipo === "pass": restaura 1 punto de vida y pasa a la siguiente sección.
    // Llegar a Seguro (0) con `pass` NO termina la trampa; continúa mientras haya secciones.
    const nuevoNivel = Math.max(NIVEL_SEGURO, nivelEstado - 1);

    setNivelEstado(nuevoNivel);
    escenaRef.current.reaccion = "alivio";

    if (esUltima) {
      setEstadoJuego("ganado");
      setFeedback({
        tipo: "pass",
        titulo: conversacion.introPanel?.victoriaPasoFinal ?? "You kept grandma safe",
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
  };

  /** Muestra una pista suave para la sección actual sin cambiar el estado. */
  const pedirPista = () => {
    if (estadoJuego !== "jugando") return;
    setFeedback({ tipo: "pista", titulo: "Hint", texto: pasoActual.pista });
  };

  /** Reinicia la conversación en estado Cautela, ya enfocados en el celular. */
  const jugarDeNuevo = () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    setPasoIndice(0);
    setEstadosTrampa({});
    setMensajes(mensajesIniciales(conversacion));
    setNivelEstado(NIVEL_INICIAL);
    setEstadoJuego("jugando");
    setEscribiendo(false);
    setMostrarCompartir(false);
    setCompartiendo(false);
    setAvisoCompartir(null);
    setFeedback(feedbackInicial(conversacion));
    setLeyendaLista(false);
    setFaseIntro("jugando");
    escenaRef.current.fase = "jugando";
    escenaRef.current.nivelMeta = NIVEL_INICIAL;
    escenaRef.current.reaccion = "sorpresa";
    escenaRef.current.pulsoError = 0;
    escenaRef.current.alertaPulso = 0;
    escenaRef.current.estaticaAvance = 1;
    escenaRef.current.camaraAvance = 2;
  };

  /** Reúne el estado final y la referencia al lienzo 3D para generar la captura compartible. */
  const obtenerDatosCompartir = (): DatosCompartir => {
    const trampas: ResumenTrampa[] = conversacion.pasos.map((paso) => ({
      senal: paso.senal,
      estado: estadosTrampa[paso.id] ?? "pendiente",
    }));
    return {
      animal,
      nombreAnimal,
      colorAnimal,
      resultado: estadoJuego === "ganado" ? "ganado" : "estafado",
      estadoFinal: alertaActual.id,
      etiquetaEstado: alertaActual.etiqueta,
      trampas,
      lienzo3D: capa3DRef.current?.querySelector("canvas") ?? null,
    };
  };

  const ejecutarCompartir = async (accion: () => Promise<ResultadoCompartir>) => {
    if (compartiendo) return;
    setCompartiendo(true);
    try {
      const resultado = await accion();
      setAvisoCompartir(resultado);
    } finally {
      setCompartiendo(false);
    }
  };

  const alCopiarCaptura = () =>
    ejecutarCompartir(() => copiarCapturaConTexto(obtenerDatosCompartir()));

  const alGuardarCaptura = () =>
    ejecutarCompartir(() => descargarCapturaConTexto(obtenerDatosCompartir()));

  const alCompartirEnRed = (red: RedSocial) =>
    ejecutarCompartir(() => compartirEnRed(red, obtenerDatosCompartir()));

  const terminado = estadoJuego !== "jugando";
  const tono = alertaActual.tono;
  const mostrarRespaldoVolver = tono === "oscuro" && faseIntro !== "estatica";
  const primerPaso = conversacion.pasos[0];
  const vistaPreviaTelefono: VistaPreviaTelefono = {
    contacto: conversacion.contacto,
    subtitulo: conversacion.subtitulo,
    avatar: conversacion.avatar ?? "?",
    colorAcento: colorAnimal,
    primerMensaje: primerPaso.mensajeEstafador,
    hora: primerPaso.hora,
  };
  const textosIntro = conversacion.escenaIntro;
  const tituloAlerta = textosIntro?.tituloAlerta ?? "New message";
  const subtituloAlerta = textosIntro?.subtituloAlerta ?? conversacion.subtitulo;
  const textoAvanzarAlerta = textosIntro?.avanzarAlerta ?? "Press any button to start";
  const textoAvanzarZoom = textosIntro?.avanzarZoom ?? "Press any key to look at the phone";

  const capa3D = (
    <div
      ref={capa3DRef}
      className={estilos.escenaFondo}
      data-tono={tono}
      data-alerta={alertaActual.id}
      data-respaldo-volver={mostrarRespaldoVolver}
      onClick={(e) => {
        if (jugandoActivo) return;
        const objetivo = e.target as HTMLElement | null;
        if (objetivo?.closest("a, button")) return;
        avanzarIntro();
      }}
    >
      {!independiente && <div className={estilos.respaldoVolver} aria-hidden="true" />}
      <EscenaTrampa
        escena={escenaRef}
        animal={animal}
        vistaPrevia={vistaPreviaTelefono}
        capasPantalla={capasPantalla}
        independiente={independiente}
        alCambiarFase={alCambiarFase}
      />
      {esCafeteria && (
        <div
          className={estilos.veloLectura}
          data-visible={jugandoActivo}
          data-tono={tono}
          aria-hidden="true"
        />
      )}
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
            {usaLaptop ? (
              <ChatLaptop
                contacto={conversacion.contacto}
                subtitulo={conversacion.subtitulo}
                avatar={conversacion.avatar}
                colorAcento={colorAnimal}
                contextoForo={conversacion.contextoForo}
                mensajes={mensajes}
                opciones={pasoActual.opciones}
                estadoJuego={estadoJuego}
                escribiendo={escribiendo}
                estadoAlerta={alertaActual.id}
                mostrarOpciones={jugandoActivo}
                textoGrande={textoGrande}
                sinMovimiento={sinMovimiento}
                alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
                alElegir={alElegirOpcion}
              />
            ) : (
              <ChatTelefono
                contacto={conversacion.contacto}
                subtitulo={conversacion.subtitulo}
                avatar={conversacion.avatar}
                horaBarra={conversacion.horaBarra}
                colorAcento={colorAnimal}
                mensajes={mensajes}
                opciones={pasoActual.opciones}
                estadoJuego={estadoJuego}
                escribiendo={escribiendo}
                estadoAlerta={alertaActual.id}
                mostrarOpciones={jugandoActivo}
                textoGrande={textoGrande}
                sinMovimiento={sinMovimiento}
                alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
                alElegir={alElegirOpcion}
              />
            )}
          </div>
        </div>
      </div>

      {/* Aviso visual inicial cuando entra el primer mensaje (alerta en avispa, corazón en serpiente, virus en rata) */}
      {faseIntro === "alerta" && (
        <div
          className={estilos.avisoAlerta}
          data-estilo={esSerpiente ? "romance" : esRata ? "virus" : "alerta"}
          role="status"
          aria-live="assertive"
        >
          <span className={estilos.iconoAlerta} aria-hidden="true">
            {esSerpiente ? "♥" : esRata ? "⚠" : "!"}
          </span>
          <div className={estilos.textoAlerta}>
            <p className={estilos.tituloAlerta}>{tituloAlerta}</p>
            <p className={estilos.subtituloAlerta}>{subtituloAlerta}</p>
          </div>
        </div>
      )}

      {/* Breve descripción de la situación al hacer zoom a la persona en la cafetería */}
      {faseIntro === "hombro" && textosIntro?.situacionTexto && (
        <div className={estilos.tarjetaSituacion} role="status" aria-live="polite">
          {textosIntro.situacionTitulo && (
            <p className={estilos.tituloSituacion}>{textosIntro.situacionTitulo}</p>
          )}
          <p className={estilos.textoSituacion}>{textosIntro.situacionTexto}</p>
        </div>
      )}

      {/* Leyendas interactivas en las pausas */}
      {esperandoAvance && (
        <button
          type="button"
          data-avanzar="true"
          className={estilos.leyendaAvanzar}
          onClick={(e) => {
            e.stopPropagation();
            avanzarIntro();
          }}
        >
          {faseIntro === "alerta" ? textoAvanzarAlerta : textoAvanzarZoom}
        </button>
      )}

      {/* Botón Skip con ícono animado que brinca a la siguiente animación/vista (atajo: S) */}
      {enTransicion && (
        <button
          key={faseIntro}
          type="button"
          data-avanzar="skip"
          className={estilos.botonSaltar}
          aria-keyshortcuts="S"
          onClick={(e) => {
            e.stopPropagation();
            avanzarIntro();
          }}
        >
          <svg
            className={estilos.iconoSaltar}
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline className={estilos.flechaSaltarUno} points="5 6 11 12 5 18" />
            <polyline className={estilos.flechaSaltarDos} points="13 6 19 12 13 18" />
          </svg>
          <span>Skip</span>
          <kbd className={estilos.teclaAtajo}>S</kbd>
        </button>
      )}
    </div>
  );

  const panelDerecho = (
    <div
      ref={alMontarAncla}
      className={estilos.panel}
      data-tono={tono}
      data-alerta={alertaActual.id}
      data-visible={jugandoActivo}
    >
      <h2 id="animal-elegido" className={estilos.titulo}>
        {nombreAnimal}
      </h2>
      <p className={estilos.instruccion}>
        {estadoJuego === "ganado"
          ? "The scammer was stopped."
          : estadoJuego === "estafado"
            ? `${nombreAnimal} won this time.`
            : (conversacion.introPanel?.instruccion ?? "Choose grandma’s reply inside the phone.")}
      </p>

      <p className="sr-only" aria-live="polite">
        {`Atmosphere: ${alertaActual.etiqueta}.`}
      </p>

      <ol className={estilos.listaTrampas} aria-label="Conversation sections">
        {conversacion.pasos.map((paso, i) => {
          const estado = estadosTrampa[paso.id] ?? "pendiente";
          const esActual = !terminado && i === pasoIndice;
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
                  ? "Fatal"
                  : estado === "fail"
                    ? "Missed"
                    : "";
          return (
            <li
              key={paso.id}
              className={estilos.itemTrampa}
              data-estado={estado}
              data-actual={esActual}
            >
              <span className={estilos.iconoTrampa} aria-hidden="true">
                {icono}
              </span>
              <span className={estilos.nombreTrampa}>
                {estado === "pendiente" ? `Section ${i + 1}` : paso.senal}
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

  if (independiente) {
    return (
      <section
        className={estilos.pantallaSola}
        data-tono={tono}
        data-alerta={alertaActual.id}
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
