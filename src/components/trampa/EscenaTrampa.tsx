"use client";

import { lazy, Suspense, useEffect, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { ORDEN, suavizar } from "@/components/escenario/medidas";
import type { AnimalId } from "@/datos/animales";
import {
  GUION_ESTATICA,
  moverCamaraTrampa,
  posicionCamaraInicial,
  TIEMPOS_INTRO,
} from "./camaraTrampa";
import type { CapasPantalla, VistaPreviaTelefono } from "./Telefono3D";
import VidrioTrampa from "./VidrioTrampa";
import {
  calcularColorFondo,
  type ConEscenaTrampa,
  type EstadoEscenaTrampa,
  type FaseIntro,
} from "./estadoTrampa";

const Laptop3D = lazy(() => import("./Laptop3D"));
const ModeloAbuelita = lazy(() => import("./ModeloAbuelita"));
const ModeloCafeteria = lazy(() => import("./ModeloCafeteria"));
const ModeloCafeteriaRata = lazy(() => import("./ModeloCafeteriaRata"));
const Telefono3D = lazy(() => import("./Telefono3D"));

const MODELOS_POR_ANIMAL: Partial<Record<AnimalId, readonly string[]>> = {
  avispa: ["/modelos/abuelita.glb", "/modelos/mobil.glb"],
  serpiente: ["/modelos/coffe_shop.glb", "/modelos/mobil.glb"],
  rata: ["/modelos/coffe_shop.glb", "/modelos/obrero.glb"],
};

const DURACION_PULSO = 0.45;
const DURACION_ALERTA_PULSO = 0.9;
const DURACION_REBOBINADO = 1.0;
const LUZ_AMBIENTE_SEGURA = new THREE.Color("#FFF6E5");
const LUZ_AMBIENTE_CAFE = new THREE.Color("#FFE8CC");
const LUZ_AMBIENTE_AMENAZA = new THREE.Color("#B55336");

type Props = ConEscenaTrampa & {
  animal: AnimalId;
  vistaPrevia: VistaPreviaTelefono;
  capasPantalla: RefObject<CapasPantalla>;
  independiente: boolean;
  alCambiarFase: (nuevaFase: FaseIntro) => void;
};

/**
 * Escena 3D de la trampa: coordina la estática sobre el animal, el escenario 3D del animal elegido
 * (abuelita para `avispa`, cafetería con corazones para `serpiente`, constructor con laptop para `rata`),
 * el dispositivo 3D y la atmósfera de 5 estados.
 */
export default function EscenaTrampa({
  escena,
  animal,
  vistaPrevia,
  capasPantalla,
  independiente,
  alCambiarFase,
}: Props) {
  const posInicial = posicionCamaraInicial(animal);

  // Selectively preload only the GLB assets required by the active animal scenario.
  useEffect(() => {
    const rutas = MODELOS_POR_ANIMAL[animal] ?? MODELOS_POR_ANIMAL.avispa;
    rutas?.forEach((ruta) => useGLTF.preload(ruta, false));
  }, [animal]);

  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      gl={{ alpha: true, preserveDrawingBuffer: true }}
      camera={{ fov: 34, position: posInicial }}
    >
      <DirectorTrampa escena={escena} animal={animal} alCambiarFase={alCambiarFase} />
      <AtmosferaTrampa escena={escena} animal={animal} independiente={independiente} />
      <Suspense fallback={null}>
        {animal === "rata" ? (
          <>
            <ModeloCafeteriaRata escena={escena} />
            <Laptop3D escena={escena} vistaPrevia={vistaPrevia} capasPantalla={capasPantalla} />
          </>
        ) : (
          <>
            {animal === "serpiente" ? (
              <ModeloCafeteria escena={escena} />
            ) : (
              <ModeloAbuelita escena={escena} />
            )}
            <Telefono3D
              escena={escena}
              animal={animal}
              vistaPrevia={vistaPrevia}
              capasPantalla={capasPantalla}
            />
          </>
        )}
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
    estado.rebobinadoAvance = 0;
    return;
  }

  if (estado.pulsoError > 0) {
    estado.pulsoError = Math.max(0, estado.pulsoError - delta / DURACION_PULSO);
  }
  if (estado.alertaPulso > 0) {
    estado.alertaPulso = Math.max(0, estado.alertaPulso - delta / DURACION_ALERTA_PULSO);
  }
  if (estado.rebobinadoAvance > 0) {
    const siguienteAvance = estado.rebobinadoAvance + delta / DURACION_REBOBINADO;
    estado.rebobinadoAvance = siguienteAvance >= 1 ? 0 : siguienteAvance;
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
  animal,
  alCambiarFase,
}: ConEscenaTrampa & { animal: AnimalId; alCambiarFase: (nuevaFase: FaseIntro) => void }) {
  useFrame(({ camera }, delta) => {
    const estado = escena.current;
    avanzarEscena(estado, delta, alCambiarFase);
    moverCamaraTrampa(camera, estado.camaraAvance, animal);
  }, ORDEN.carrusel);

  return null;
}

/** Controla el fondo transparente durante la estática inicial y los 5 tonos (Safe -> Scammed). */
function AtmosferaTrampa({
  escena,
  animal,
  independiente,
}: ConEscenaTrampa & { animal: AnimalId; independiente: boolean }) {
  const niebla = useRef<THREE.Fog>(null);
  const ambiental = useRef<THREE.AmbientLight>(null);
  const principal = useRef<THREE.DirectionalLight>(null);
  const calidaCafe = useRef<THREE.PointLight>(null);
  const fondoColor = useRef(new THREE.Color("#EAEFD8"));
  const colorLuz = useRef(new THREE.Color());
  const esCafeteria = animal === "serpiente" || animal === "rata";
  const esRata = animal === "rata";

  useFrame(({ scene }) => {
    const { colorBase, nivelActual, estaticaAvance, sinMovimiento } = escena.current;
    const enFaseEstatica = !sinMovimiento && estaticaAvance < GUION_ESTATICA.cambioEscena;

    if (enFaseEstatica) {
      scene.background = independiente ? colorBase : null;
      return;
    }

    calcularColorFondo(fondoColor.current, colorBase, nivelActual);
    scene.background = fondoColor.current;
    if (niebla.current) {
      niebla.current.color.copy(fondoColor.current);
      // En la cafetería acercamos suavemente la niebla conforme sube la tensión para encerrar la escena
      if (esCafeteria) {
        const tension = THREE.MathUtils.clamp(nivelActual / 4, 0, 1);
        niebla.current.near = THREE.MathUtils.lerp(7.5, 2.2, tension);
        niebla.current.far = THREE.MathUtils.lerp(22.0, 9.5, tension);
      }
    }

    const tension = THREE.MathUtils.clamp(nivelActual / 4, 0, 1);
    const calma = 1 - tension;

    if (ambiental.current) {
      ambiental.current.intensity = (esCafeteria ? 0.62 : 0.55) + calma * 0.9;
      colorLuz.current
        .copy(esCafeteria ? LUZ_AMBIENTE_CAFE : LUZ_AMBIENTE_SEGURA)
        .lerp(LUZ_AMBIENTE_AMENAZA, tension * 0.85);
      ambiental.current.color.copy(colorLuz.current);
    }
    if (principal.current) {
      principal.current.intensity = (esCafeteria ? 0.75 : 0.9) + calma * 0.95;
    }
    if (calidaCafe.current) {
      calidaCafe.current.intensity = 1.4 + calma * 1.4;
    }
  });

  return (
    <>
      <fog
        ref={niebla}
        attach="fog"
        args={["#EAEFD8", esCafeteria ? 7.5 : 6.5, esCafeteria ? 22 : 14]}
      />
      <ambientLight ref={ambiental} intensity={1.35} color="#FFF6E5" />
      <directionalLight
        ref={principal}
        position={esCafeteria ? [2.8, 4.4, -3.2] : [1.8, 3.6, -4.2]}
        intensity={1.6}
        color="#FFF6E5"
      />
      <directionalLight position={[3.2, 3.0, 3.8]} intensity={0.95} color="#F2CFA0" />
      {esCafeteria && (
        <pointLight
          ref={calidaCafe}
          position={esRata ? [0.4, 2.2, -1.1] : [0.2, 2.1, -0.4]}
          intensity={2.4}
          distance={9}
          decay={1.8}
          color="#FFD6A0"
        />
      )}
    </>
  );
}
