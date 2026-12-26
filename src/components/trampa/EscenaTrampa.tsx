"use client";

import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ORDEN, suavizar } from "@/components/escenario/medidas";
import { GUION_ESTATICA, moverCamaraTrampa, TIEMPOS_INTRO } from "./camaraTrampa";
import ModeloAbuelita from "./ModeloAbuelita";
import Telefono3D, { type CapasPantalla } from "./Telefono3D";
import VidrioTrampa from "./VidrioTrampa";
import {
  calcularColorFondo,
  type ConEscenaTrampa,
  type EstadoEscenaTrampa,
  type FaseIntro,
} from "./estadoTrampa";

const DURACION_PULSO = 0.45;
const DURACION_ALERTA_PULSO = 0.9;
const LUZ_AMBIENTE_SEGURA = new THREE.Color("#FFF6E5");
const LUZ_AMBIENTE_AMENAZA = new THREE.Color("#B55336");

type Props = ConEscenaTrampa & {
  capasPantalla: RefObject<CapasPantalla>;
  independiente: boolean;
  alCambiarFase: (nuevaFase: FaseIntro) => void;
};

/**
 * Escena 3D de la trampa: coordina la estática sobre el animal, las pausas interactivas
 * (frente a la abuelita -> detrás del hombro -> zoom al celular) y la atmósfera de 5 estados.
 */
export default function EscenaTrampa({
  escena,
  capasPantalla,
  independiente,
  alCambiarFase,
}: Props) {
  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      gl={{ alpha: true, preserveDrawingBuffer: true }}
      camera={{ fov: 34, position: [0.16, 0.28, -3.55] }}
    >
      <DirectorTrampa escena={escena} alCambiarFase={alCambiarFase} />
      <AtmosferaTrampa escena={escena} independiente={independiente} />
      <Suspense fallback={null}>
        <ModeloAbuelita escena={escena} />
        <Telefono3D escena={escena} capasPantalla={capasPantalla} />
      </Suspense>
      <VidrioTrampa escena={escena} />
    </Canvas>
  );
}

/** Avanza la estática, la cámara por tramos, el clima suavizado y los pulsos visuales. */
function avanzarEscena(
  estado: EstadoEscenaTrampa,
  delta: number,
  alCambiarFase: (nuevaFase: FaseIntro) => void,
) {
  estado.nivelActual = suavizar(
    estado.nivelActual,
    estado.nivelMeta,
    3.4,
    delta,
    estado.sinMovimiento,
  );

  if (estado.sinMovimiento) {
    estado.estaticaAvance = 1;
    estado.camaraAvance = 2;
    estado.pulsoError = 0;
    estado.alertaPulso = 0;
    return;
  }

  if (estado.pulsoError > 0) {
    estado.pulsoError = Math.max(0, estado.pulsoError - delta / DURACION_PULSO);
  }
  if (estado.alertaPulso > 0) {
    estado.alertaPulso = Math.max(0, estado.alertaPulso - delta / DURACION_ALERTA_PULSO);
  }

  if (estado.fase === "estatica") {
    estado.estaticaAvance = Math.min(1, estado.estaticaAvance + delta / TIEMPOS_INTRO.estatica);
    if (estado.estaticaAvance >= 1) {
      estado.fase = "calma";
      alCambiarFase("calma");
    }
    return;
  }

  if (estado.fase === "viajeHombro") {
    estado.camaraAvance = Math.min(1, estado.camaraAvance + delta / TIEMPOS_INTRO.viajeHombro);
    if (estado.camaraAvance >= 1) {
      estado.fase = "hombro";
      alCambiarFase("hombro");
    }
    return;
  }

  if (estado.fase === "viajeZoom") {
    estado.camaraAvance = Math.min(2, estado.camaraAvance + delta / TIEMPOS_INTRO.viajeZoom);
    if (estado.camaraAvance >= 2) {
      estado.fase = "jugando";
      alCambiarFase("jugando");
    }
  }
}

/**
 * Actualiza el guion por tramos y mueve la cámara en cada cuadro.
 *
 * ! Corre en `ORDEN.carrusel` (antes que luces, modelos y vidrio).
 */
function DirectorTrampa({
  escena,
  alCambiarFase,
}: ConEscenaTrampa & { alCambiarFase: (nuevaFase: FaseIntro) => void }) {
  useFrame(({ camera }, delta) => {
    const estado = escena.current;
    avanzarEscena(estado, delta, alCambiarFase);
    moverCamaraTrampa(camera, estado.camaraAvance);
  }, ORDEN.carrusel);

  return null;
}

/** Controla el fondo transparente durante la estática inicial y los 5 tonos (Safe -> Scammed). */
function AtmosferaTrampa({ escena, independiente }: ConEscenaTrampa & { independiente: boolean }) {
  const niebla = useRef<THREE.Fog>(null);
  const ambiental = useRef<THREE.AmbientLight>(null);
  const principal = useRef<THREE.DirectionalLight>(null);
  const fondoColor = useRef(new THREE.Color("#EAEFD8"));
  const colorLuz = useRef(new THREE.Color());

  useFrame(({ scene }) => {
    const { colorBase, nivelActual, estaticaAvance, sinMovimiento } = escena.current;
    const enFaseEstatica = !sinMovimiento && estaticaAvance < GUION_ESTATICA.cambioEscena;

    if (enFaseEstatica) {
      scene.background = independiente ? colorBase : null;
      return;
    }

    calcularColorFondo(fondoColor.current, colorBase, nivelActual);
    scene.background = fondoColor.current;
    niebla.current?.color.copy(fondoColor.current);

    const tension = THREE.MathUtils.clamp(nivelActual / 4, 0, 1);
    const calma = 1 - tension;

    if (ambiental.current) {
      ambiental.current.intensity = 0.55 + calma * 0.95;
      colorLuz.current.copy(LUZ_AMBIENTE_SEGURA).lerp(LUZ_AMBIENTE_AMENAZA, tension * 0.85);
      ambiental.current.color.copy(colorLuz.current);
    }
    if (principal.current) {
      principal.current.intensity = 0.9 + calma * 0.9;
    }
  });

  return (
    <>
      <fog ref={niebla} attach="fog" args={["#EAEFD8", 6.5, 14]} />
      <ambientLight ref={ambiental} intensity={1.35} color="#FFF6E5" />
      {/* Luz frontal suave para que la cara feliz -> sorprendida de la abuelita se distinga */}
      <directionalLight
        ref={principal}
        position={[1.8, 3.6, -4.2]}
        intensity={1.6}
        color="#FFF6E5"
      />
      {/* Contraluz cálido detrás del hombro */}
      <directionalLight position={[3.2, 3.0, 3.8]} intensity={0.95} color="#F2CFA0" />
    </>
  );
}
