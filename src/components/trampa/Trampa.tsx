"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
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
  escenaInicial,
  NIVEL_INICIAL,
  NIVEL_SEGURO,
  type EstadoEscenaTrampa,
  type FaseIntro,
  type ReaccionAbuelita,
} from "./estadoTrampa";
import PanelDerecho from "./PanelDerecho";
import type { CapasPantalla } from "./proyeccionPantalla";
import type { VistaPreviaTelefono } from "./Telefono3D";
import { useJuegoTrampa } from "./useJuegoTrampa";
import estilos from "./trampa.module.css";

const EscenaTrampa = dynamic(() => import("./EscenaTrampa"), { ssr: false });

const COMPACT_VIEWPORT_QUERY = "(max-width: 64rem), (max-height: 42rem)";

function subscribeCompactViewport(onStoreChange: () => void) {
  const query = window.matchMedia(COMPACT_VIEWPORT_QUERY);
  query.addEventListener("change", onStoreChange);
  return () => query.removeEventListener("change", onStoreChange);
}

/** Detects mobile or low-resolution viewports that should automatically use the 2D layout. */
function useVentanaCompacta() {
  return useSyncExternalStore(
    subscribeCompactViewport,
    () => window.matchMedia(COMPACT_VIEWPORT_QUERY).matches,
    () => false,
  );
}

type Props = {
  animal: AnimalId;
  alTerminar: () => void;
  independiente?: boolean;
  /** Forces the fluid 2D layout without mounting the 3D scene (for `/message/[animal]`). */
  sin3D?: boolean;
  /** Explicit portal container for embedded mode; falls back to `closest('[role="group"]')`. */
  contenedorPortal?: Element | null;
  /** Optional share action provided by the parent; hides the share button when omitted. */
  alCompartir?: () => void;
};

const IGNORED_KEYS = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "Meta"]);

/**
 * "Spot the trap" interactive scam simulation.
 *
 * Opened from `Detalle.tsx`, standalone at `/trampa`, and in 2D mode (`sin3D` or compact
 * viewports) without mounting the 3D canvas.
 *
 * ! Keep `animal` and `alTerminar` prop names stable: the carousel depends on them.
 */
export default function Trampa({
  animal,
  alTerminar,
  independiente = false,
  sin3D = false,
  contenedorPortal,
  alCompartir,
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
      key={animal}
      animal={animal}
      nombreAnimal={datosAnimal.nombre}
      colorAnimal={datosAnimal.color}
      conversacion={conversacion}
      alTerminar={alTerminar}
      independiente={independiente}
      sin3D={sin3D}
      contenedorPortal={contenedorPortal}
      alCompartir={alCompartir}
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
  alCompartir?: () => void;
};

/**
 * Coordinates the game state machine (`useJuegoTrampa`) with the optional 3D scene
 * (`EscenaTrampa`), diegetic static rewind, and `PanelDerecho`.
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
  alCompartir,
}: PropsJuego) {
  const sinMovimiento = useSinMovimiento();
  const esVentanaCompacta = useVentanaCompacta();
  const modoPlano = sin3D || esVentanaCompacta;
  const omitirIntro = modoPlano || sinMovimiento;

  const esSerpiente = animal === "serpiente";
  const esRata = animal === "rata";
  const esCafeteria = esSerpiente || esRata;
  const usaLaptop = conversacion.dispositivo === "laptop";

  const [contenedorFallback, setContenedorFallback] = useState<Element | null>(null);
  const [faseIntro, setFaseIntro] = useState<FaseIntro>(omitirIntro ? "jugando" : "estatica");
  const [leyendaLista, setLeyendaLista] = useState(false);
  const [textoGrande, setTextoGrande] = useState(false);

  const escenaRef = useRef<EstadoEscenaTrampa>(escenaInicial(colorAnimal, omitirIntro));
  const capasPantalla = useRef<CapasPantalla>({ externo: null, camara: null, objeto: null });

  const faseEfectiva: FaseIntro = omitirIntro ? "jugando" : faseIntro;
  const jugandoActivo = faseEfectiva === "jugando";

  const alCambiarReaccion = useCallback(
    (reaccion: ReaccionAbuelita, pulsoError?: number) => {
      if (modoPlano) return;
      escenaRef.current.reaccion = reaccion;
      if (pulsoError !== undefined) {
        escenaRef.current.pulsoError = pulsoError;
      }
    },
    [modoPlano],
  );

  const alIniciarRebobinado = useCallback(() => {
    if (modoPlano || sinMovimiento) return;
    escenaRef.current.rebobinadoAvance = 0.001;
  }, [modoPlano, sinMovimiento]);

  const alFinalizarRebobinado = useCallback(() => {
    escenaRef.current.rebobinadoAvance = 0;
  }, []);

  const {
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
    feedback,
    alElegirOpcion,
    iniciarRebobinado,
    saltarRebobinado,
    pedirPista,
    reiniciarJuego,
  } = useJuegoTrampa({
    conversacion,
    activo: jugandoActivo,
    sinMovimiento,
    nivelInicial: omitirIntro ? NIVEL_INICIAL : NIVEL_SEGURO,
    alCambiarReaccion,
    alIniciarRebobinado,
    alFinalizarRebobinado,
  });

  const esperandoAvance =
    !modoPlano && ((faseEfectiva === "alerta" && leyendaLista) || faseEfectiva === "hombro");
  const enTransicion =
    !modoPlano &&
    (faseEfectiva === "estatica" ||
      faseEfectiva === "calma" ||
      faseEfectiva === "viajeHombro" ||
      faseEfectiva === "viajeZoom");

  useEffect(() => {
    if (modoPlano) return;
    escenaRef.current.nivelMeta = nivelEstado;
    escenaRef.current.sinMovimiento = sinMovimiento;
    if (sinMovimiento) {
      escenaRef.current.fase = "jugando";
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.camaraAvance = 2;
      escenaRef.current.pulsoError = 0;
      escenaRef.current.alertaPulso = 0;
      escenaRef.current.rebobinadoAvance = 0;
    }
  }, [nivelEstado, sinMovimiento, modoPlano]);

  /** Triggers the first alert banner right after the intro static clears. */
  useEffect(() => {
    if (modoPlano || faseEfectiva !== "calma") return;
    const alertTimer = setTimeout(() => {
      const nivelAlAlertar = esSerpiente ? NIVEL_SEGURO : NIVEL_INICIAL;
      setNivelEstado(nivelAlAlertar);
      setFaseIntro("alerta");
      escenaRef.current.fase = "alerta";
      escenaRef.current.nivelMeta = nivelAlAlertar;
      escenaRef.current.reaccion = esSerpiente ? "normal" : "sorpresa";
      escenaRef.current.alertaPulso = 1;
      escenaRef.current.pulsoError = 0;
    }, TIEMPOS_INTRO.calma * 1000);
    return () => clearTimeout(alertTimer);
  }, [modoPlano, faseEfectiva, esSerpiente, setNivelEstado]);

  /** Reveals the prompt to advance shortly after the initial alert arrives. */
  useEffect(() => {
    if (modoPlano || faseEfectiva !== "alerta") return;
    const promptTimer = setTimeout(() => {
      setLeyendaLista(true);
    }, TIEMPOS_INTRO.esperaLeyendaAlerta * 1000);
    return () => clearTimeout(promptTimer);
  }, [modoPlano, faseEfectiva]);

  const avanzarIntro = useCallback(() => {
    if (modoPlano) return;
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
      escenaRef.current.pulsoError = 0;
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
  }, [modoPlano, faseEfectiva, esSerpiente, setNivelEstado]);

  useEffect(() => {
    if (modoPlano || jugandoActivo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || IGNORED_KEYS.has(e.key)) return;
      e.preventDefault();
      avanzarIntro();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modoPlano, jugandoActivo, avanzarIntro]);

  /** Lets S or any non-modifier key skip the active static rewind in both 3D and 2D modes. */
  useEffect(() => {
    if (!rebobinando) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || IGNORED_KEYS.has(e.key)) return;
      e.preventDefault();
      saltarRebobinado();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rebobinando, saltarRebobinado]);

  /** Blocks wheel scroll chaining to window while embedded in Detalle so Portada/Carrusel stay open. */
  useEffect(() => {
    if (independiente) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.deltaY === 0) return;

      let node: Element | null = e.target instanceof Element ? e.target : null;
      while (node) {
        if (node instanceof HTMLElement && node.dataset.trampaScroll === "true") {
          const { overflowY } = window.getComputedStyle(node);
          const canScrollY = overflowY === "auto" || overflowY === "scroll";
          if (canScrollY && node.scrollHeight > node.clientHeight + 1) {
            const canScrollUp = e.deltaY < 0 && node.scrollTop > 0;
            const canScrollDown =
              e.deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1;
            if (canScrollUp || canScrollDown) return;
          }
        }
        node = node.parentElement;
      }

      e.preventDefault();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [independiente]);

  const alMontarAncla = useCallback(
    (nodo: HTMLElement | null) => {
      if (independiente || contenedorPortal !== undefined) return;
      const grupo = nodo?.closest('[role="group"]') ?? null;
      setContenedorFallback((actual) => (actual === grupo ? actual : grupo));
    },
    [independiente, contenedorPortal],
  );

  const alCambiarFase = useCallback((nuevaFase: FaseIntro) => {
    setFaseIntro(nuevaFase);
  }, []);

  const jugarDeNuevo = () => {
    reiniciarJuego();
    setLeyendaLista(false);
    setFaseIntro("jugando");
    if (!modoPlano) {
      escenaRef.current.fase = "jugando";
      escenaRef.current.nivelMeta = NIVEL_INICIAL;
      escenaRef.current.reaccion = "sorpresa";
      escenaRef.current.pulsoError = 0;
      escenaRef.current.alertaPulso = 0;
      escenaRef.current.rebobinadoAvance = 0;
      escenaRef.current.estaticaAvance = 1;
      escenaRef.current.camaraAvance = 2;
    }
  };

  const destinoPortal = contenedorPortal !== undefined ? contenedorPortal : contenedorFallback;
  const modoVista: "3d" | "plano" = modoPlano ? "plano" : "3d";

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
      pendienteRebobinado={pendienteRebobinado}
      rebobinando={rebobinando}
      modo={modoVista}
      estadoAlerta={alertaActual.id}
      mostrarOpciones={jugandoActivo}
      textoGrande={textoGrande}
      sinMovimiento={sinMovimiento}
      alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
      alElegir={alElegirOpcion}
      alIniciarRebobinado={iniciarRebobinado}
      alSaltarRebobinado={saltarRebobinado}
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
      pendienteRebobinado={pendienteRebobinado}
      rebobinando={rebobinando}
      modo={modoVista}
      estadoAlerta={alertaActual.id}
      mostrarOpciones={jugandoActivo}
      textoGrande={textoGrande}
      sinMovimiento={sinMovimiento}
      alCambiarTextoGrande={() => setTextoGrande((g) => !g)}
      alElegir={alElegirOpcion}
      alIniciarRebobinado={iniciarRebobinado}
      alSaltarRebobinado={saltarRebobinado}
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
      historialPasos={historialPasos}
      feedback={feedback}
      visible={jugandoActivo}
      pendienteRebobinado={pendienteRebobinado}
      pausado={pausado}
      modo={modoVista}
      refAncla={modoPlano ? undefined : alMontarAncla}
      alIniciarRebobinado={iniciarRebobinado}
      alPedirPista={pedirPista}
      alJugarDeNuevo={jugarDeNuevo}
      alTerminar={alTerminar}
      alCompartir={alCompartir}
    />
  );

  if (modoPlano) {
    const tono = alertaActual.tono;

    if (!independiente && destinoPortal) {
      // Portal the 2D view out of Detalle's narrow `.texto` column while keeping Detalle's Back button on top.
      return (
        <>
          <div ref={alMontarAncla} aria-hidden="true" />
          {createPortal(
            <section
              className={estilos.escenaPlana}
              data-en-detalle="true"
              data-tono={tono}
              data-alerta={alertaActual.id}
              data-respaldo-volver={tono === "oscuro"}
              aria-labelledby="animal-elegido"
            >
              <div className={estilos.respaldoVolver} aria-hidden="true" />
              <div className={estilos.escenaPlanaScroll} data-trampa-scroll="true">
                <div className={estilos.escenaPlanaContenido}>
                  <div className={estilos.escenaPlanaChat}>{vistaChat}</div>
                  <div className={estilos.escenaPlanaPanel}>{panelDerecho}</div>
                </div>
              </div>
            </section>,
            destinoPortal,
          )}
        </>
      );
    }

    return (
      <section
        ref={independiente ? undefined : alMontarAncla}
        className={estilos.escenaPlana}
        data-tono={tono}
        data-alerta={alertaActual.id}
        aria-labelledby="animal-elegido"
      >
        {independiente && (
          <div className={estilos.barraVolverPlano}>
            <Link href="/carrusel" className={estilos.volverPlano}>
              <Flecha izquierda />
              Back to carousel
            </Link>
          </div>
        )}
        <div className={estilos.escenaPlanaContenido}>
          <div className={estilos.escenaPlanaChat}>{vistaChat}</div>
          <div className={estilos.escenaPlanaPanel}>{panelDerecho}</div>
        </div>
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
  const mostrarSkip = enTransicion || rebobinando;

  const capa3D = (
    <div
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

      {rebobinando && (
        <p className="sr-only" role="status" aria-live="polite">
          Rewinding to a safer reply.
        </p>
      )}

      {mostrarSkip && (
        <button
          key={rebobinando ? "rebobinando" : faseEfectiva}
          type="button"
          data-avanzar="skip"
          className={estilos.botonSaltar}
          aria-keyshortcuts="S"
          onClick={rebobinando ? saltarRebobinado : avanzarIntro}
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
      </section>
    );
  }

  return (
    <>
      {destinoPortal && createPortal(capa3D, destinoPortal)}
      {panelDerecho}
    </>
  );
}
