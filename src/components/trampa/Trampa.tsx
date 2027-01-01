"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Boton from "@/components/base/Boton";
import Flecha from "@/components/base/Flecha";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import { ANIMALES, type AnimalId } from "@/datos/animales";
import { obtenerConversacion, type ConversacionTrampa } from "@/datos/mensajes";
import { TIEMPOS_INTRO } from "./camaraTrampa";
import ChatLaptop from "./ChatLaptop";
import ChatTelefono from "./ChatTelefono";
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
  NIVEL_INICIAL,
  NIVEL_SEGURO,
  type EstadoEscenaTrampa,
  type FaseIntro,
  type ReaccionAbuelita,
} from "./estadoTrampa";
import ModalPuntoSeguro from "./ModalPuntoSeguro";
import PanelDerecho from "./PanelDerecho";
import type { CapasPantalla } from "./proyeccionPantalla";
import type { VistaPreviaTelefono } from "./Telefono3D";
import { useJuegoTrampa } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

const EscenaTrampa = dynamic(() => import("./EscenaTrampa"), { ssr: false });

type Props = {
  animal: AnimalId;
  alTerminar: () => void;
  independiente?: boolean;
  /** Renderiza la versión 2D fluida sin montar la escena 3D (pensada para `/message/[animal]`). */
  sin3D?: boolean;
  /** Contenedor explícito donde portalar la capa 3D; si se omite, usa `closest('[role="group"]')`. */
  contenedorPortal?: Element | null;
};

const TECLAS_IGNORADAS = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "Meta"]);

/**
 * El juego "Encuentra la trampa".
 *
 * Lo abre `Detalle.tsx` al presionar "Show me the message", funciona solo en `/trampa`
 * y soporta modo 2D (`sin3D`) sin cargar la escena 3D.
 *
 * ! No cambies los nombres de `animal` y `alTerminar`: así lo llama el carrusel.
 */
export default function Trampa({
  animal,
  alTerminar,
  independiente = false,
  sin3D = false,
  contenedorPortal,
}: Props) {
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
      key={`${animal}-${sin3D ? "plano" : "3d"}`}
      animal={animal}
      nombreAnimal={datosAnimal.nombre}
      colorAnimal={datosAnimal.color}
      conversacion={conversacion}
      alTerminar={alTerminar}
      independiente={independiente}
      sin3D={sin3D}
      contenedorPortal={contenedorPortal}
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
  sin3D: boolean;
  contenedorPortal?: Element | null;
};

/**
 * Coordina la máquina de estados del juego ({@link useJuegoTrampa}) con la vista 3D opcional
 * ({@link EscenaTrampa}), la tarjeta de punto seguro ({@link ModalPuntoSeguro}) y el panel lateral.
 */
function JuegoConversacion({
  animal,
  nombreAnimal,
  colorAnimal,
  conversacion,
  alTerminar,
  independiente,
  sin3D,
  contenedorPortal,
}: PropsJuego) {
  const sinMovimiento = useSinMovimiento();
  const omitirIntro = sin3D || sinMovimiento;
  const esSerpiente = animal === "serpiente";
  const esRata = animal === "rata";
  const esCafeteria = esSerpiente || esRata;
  const usaLaptop = conversacion.dispositivo === "laptop";

  const [contenedorFallback, setContenedorFallback] = useState<Element | null>(null);
  const [faseIntro, setFaseIntro] = useState<FaseIntro>(omitirIntro ? "jugando" : "estatica");
  const [leyendaLista, setLeyendaLista] = useState(false);
  const [textoGrande, setTextoGrande] = useState(false);
  const [mostrarCompartir, setMostrarCompartir] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [avisoCompartir, setAvisoCompartir] = useState<ResultadoCompartir | null>(null);

  const escenaRef = useRef<EstadoEscenaTrampa>(escenaInicial(colorAnimal, omitirIntro));
  const capasPantalla = useRef<CapasPantalla>({ externo: null, camara: null, objeto: null });
  const capa3DRef = useRef<HTMLDivElement>(null);

  const faseEfectiva: FaseIntro = omitirIntro ? "jugando" : faseIntro;
  const jugandoActivo = faseEfectiva === "jugando";

  const alCambiarReaccion = useCallback(
    (reaccion: ReaccionAbuelita, pulsoError?: number) => {
      if (sin3D) return;
      escenaRef.current.reaccion = reaccion;
      if (pulsoError !== undefined) {
        escenaRef.current.pulsoError = pulsoError;
      }
    },
    [sin3D],
  );

  const {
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
    feedback,
    alElegirOpcion,
    continuarDesdePuntoSeguro,
    pedirPista,
    reiniciarJuego,
  } = useJuegoTrampa({
    conversacion,
    activo: jugandoActivo,
    sinMovimiento,
    nivelInicial: omitirIntro ? NIVEL_INICIAL : NIVEL_SEGURO,
    alCambiarReaccion,
  });

  const esperandoAvance =
    !sin3D && ((faseEfectiva === "alerta" && leyendaLista) || faseEfectiva === "hombro");
  const enTransicion =
    !sin3D &&
    (faseEfectiva === "estatica" ||
      faseEfectiva === "calma" ||
      faseEfectiva === "viajeHombro" ||
      faseEfectiva === "viajeZoom");

  useEffect(() => {
    if (sin3D) return;
    escenaRef.current.nivelMeta = nivelEstado;
    escenaRef.current.sinMovimiento = sinMovimiento;
    if (sinMovimiento) {
      escenaRef.current.fase = "jugando";
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.camaraAvance = 2;
      escenaRef.current.pulsoError = 0;
      escenaRef.current.alertaPulso = 0;
    }
  }, [nivelEstado, sinMovimiento, sin3D]);

  /**
   * Al despejar la estática (`calma`), espera un instante en `Safe` y dispara el primer aviso.
   */
  useEffect(() => {
    if (sin3D || faseEfectiva !== "calma") return;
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
  }, [sin3D, faseEfectiva, esSerpiente, setNivelEstado]);

  /** Tras el primer aviso/corazones, muestra la leyenda para avanzar. */
  useEffect(() => {
    if (sin3D || faseEfectiva !== "alerta") return;
    const tLeyenda = setTimeout(() => {
      setLeyendaLista(true);
    }, TIEMPOS_INTRO.esperaLeyendaAlerta * 1000);
    return () => clearTimeout(tLeyenda);
  }, [sin3D, faseEfectiva]);

  const avanzarIntro = useCallback(() => {
    if (sin3D) return;
    if (faseEfectiva === "estatica" || faseEfectiva === "calma") {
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
    if (faseEfectiva === "alerta") {
      setLeyendaLista(false);
      setFaseIntro("viajeHombro");
      escenaRef.current.fase = "viajeHombro";
      return;
    }
    if (faseEfectiva === "viajeHombro") {
      setFaseIntro("hombro");
      escenaRef.current.fase = "hombro";
      escenaRef.current.camaraAvance = 1;
      return;
    }
    if (faseEfectiva === "hombro") {
      setFaseIntro("viajeZoom");
      escenaRef.current.fase = "viajeZoom";
      if (esSerpiente) {
        setNivelEstado(NIVEL_INICIAL);
        escenaRef.current.nivelMeta = NIVEL_INICIAL;
      }
      return;
    }
    if (faseEfectiva === "viajeZoom") {
      setNivelEstado(NIVEL_INICIAL);
      setFaseIntro("jugando");
      escenaRef.current.fase = "jugando";
      escenaRef.current.nivelMeta = NIVEL_INICIAL;
      escenaRef.current.camaraAvance = 2;
    }
  }, [sin3D, faseEfectiva, esSerpiente, setNivelEstado]);

  useEffect(() => {
    if (sin3D || jugandoActivo) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || TECLAS_IGNORADAS.has(e.key)) return;
      e.preventDefault();
      avanzarIntro();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [sin3D, jugandoActivo, avanzarIntro]);

  const alMontarAncla = useCallback(
    (nodo: HTMLDivElement | null) => {
      if (independiente || sin3D || contenedorPortal !== undefined) return;
      const grupo = nodo?.closest('[role="group"]') ?? null;
      setContenedorFallback((actual) => (actual === grupo ? actual : grupo));
    },
    [independiente, sin3D, contenedorPortal],
  );

  const alCambiarFase = useCallback((nuevaFase: FaseIntro) => {
    setFaseIntro(nuevaFase);
  }, []);

  const jugarDeNuevo = () => {
    reiniciarJuego();
    setMostrarCompartir(false);
    setCompartiendo(false);
    setAvisoCompartir(null);
    setLeyendaLista(false);
    setFaseIntro("jugando");
    if (!sin3D) {
      escenaRef.current.fase = "jugando";
      escenaRef.current.nivelMeta = NIVEL_INICIAL;
      escenaRef.current.reaccion = "sorpresa";
      escenaRef.current.pulsoError = 0;
      escenaRef.current.alertaPulso = 0;
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.camaraAvance = 2;
    }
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
      lienzo3D: sin3D ? null : (capa3DRef.current?.querySelector("canvas") ?? null),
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

  const modoVista: "3d" | "plano" = sin3D ? "plano" : "3d";
  const vistaChat = usaLaptop ? (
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
      pausado={pausado}
      modo={modoVista}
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
      pausado={pausado}
      modo={modoVista}
      estadoAlerta={alertaActual.id}
      mostrarOpciones={jugandoActivo}
      textoGrande={textoGrande}
      sinMovimiento={sinMovimiento}
      alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
      alElegir={alElegirOpcion}
    />
  );

  const panelDerecho = (
    <PanelDerecho
      nombreAnimal={nombreAnimal}
      conversacion={conversacion}
      alertaActual={alertaActual}
      estadoJuego={estadoJuego}
      pasoIndice={pasoIndice}
      estadosTrampa={estadosTrampa}
      feedback={feedback}
      visible={jugandoActivo}
      pausado={pausado}
      modo={modoVista}
      mostrarCompartir={mostrarCompartir}
      compartiendo={compartiendo}
      avisoCompartir={avisoCompartir}
      refAncla={alMontarAncla}
      alPedirPista={pedirPista}
      alJugarDeNuevo={jugarDeNuevo}
      alTerminar={alTerminar}
      alAlternarCompartir={() => setMostrarCompartir((v) => !v)}
      alCopiarCaptura={alCopiarCaptura}
      alGuardarCaptura={alGuardarCaptura}
      alCompartirEnRed={alCompartirEnRed}
    />
  );

  const modalRecuperacion = recuperacion && (
    <ModalPuntoSeguro recuperacion={recuperacion} alContinuar={continuarDesdePuntoSeguro} />
  );

  if (sin3D) {
    return (
      <section
        className={estilos.escenaPlana}
        data-tono={alertaActual.tono}
        data-alerta={alertaActual.id}
        aria-labelledby="animal-elegido"
      >
        <div className={estilos.escenaPlanaContenido}>
          <div className={estilos.escenaPlanaChat}>{vistaChat}</div>
          <div className={estilos.escenaPlanaPanel}>{panelDerecho}</div>
        </div>
        {modalRecuperacion}
      </section>
    );
  }

  const tono = alertaActual.tono;
  const mostrarRespaldoVolver = tono === "oscuro" && faseEfectiva !== "estatica";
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
  const destinoPortal = contenedorPortal !== undefined ? contenedorPortal : contenedorFallback;

  const capa3D = (
    <div
      ref={capa3DRef}
      className={estilos.escenaFondo}
      data-tono={tono}
      data-alerta={alertaActual.id}
      data-respaldo-volver={mostrarRespaldoVolver}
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
            {vistaChat}
          </div>
        </div>
      </div>

      {faseEfectiva === "alerta" && (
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

      {faseEfectiva === "hombro" && textosIntro?.situacionTexto && (
        <div className={estilos.tarjetaSituacion} role="status" aria-live="polite">
          {textosIntro.situacionTitulo && (
            <p className={estilos.tituloSituacion}>{textosIntro.situacionTitulo}</p>
          )}
          <p className={estilos.textoSituacion}>{textosIntro.situacionTexto}</p>
        </div>
      )}

      {esperandoAvance && (
        <button
          type="button"
          data-avanzar="true"
          className={estilos.leyendaAvanzar}
          onClick={avanzarIntro}
        >
          {faseEfectiva === "alerta" ? textoAvanzarAlerta : textoAvanzarZoom}
        </button>
      )}

      {enTransicion && (
        <button
          key={faseEfectiva}
          type="button"
          data-avanzar="skip"
          className={estilos.botonSaltar}
          aria-keyshortcuts="S"
          onClick={avanzarIntro}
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
        {modalRecuperacion}
      </section>
    );
  }

  return (
    <>
      {destinoPortal && createPortal(capa3D, destinoPortal)}
      {panelDerecho}
      {modalRecuperacion}
    </>
  );
}
