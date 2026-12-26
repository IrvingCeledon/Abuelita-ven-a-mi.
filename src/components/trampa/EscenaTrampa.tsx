"use client";

import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ORDEN, suavizar } from "@/components/escenario/medidas";
import ModeloEstafador from "./ModeloEstafador";
import Telefono3D, { type CapasPantalla } from "./Telefono3D";
import VidrioTrampa from "./VidrioTrampa";
import { calcularColorFondo, type ConEscenaTrampa, type EstadoEscenaTrampa } from "./estadoTrampa";

const DURACION_TRANSICION = 0.85;
const DURACION_PULSO = 0.45;
const LUZ_AMBIENTE_CALMA = new THREE.Color("#FFF4DE");
const LUZ_AMBIENTE_AGRESIVA = new THREE.Color("#C96D3B");

type Props = ConEscenaTrampa & {
  capasPantalla: RefObject<CapasPantalla>;
};

/**
 * Escena 3D de la trampa: une la atmósfera reactiva, el modelo del estafador, el teléfono 3D
 * y la distorsión de vidrio. Activa `preserveDrawingBuffer` para poder capturar la imagen final
 * al copiar los resultados al portapapeles.
 */
export default function EscenaTrampa({ escena, capasPantalla }: Props) {
  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      gl={{ preserveDrawingBuffer: true }}
      camera={{ fov: 34, position: [0, 0.05, 6.1] }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
    >
      <DirectorTrampa escena={escena} />
      <AtmosferaTrampa escena={escena} />
      <Composicion esc={escena} capasPantalla={capasPantalla} />
      <VidrioTrampa escena={escena} />
    </Canvas>
  );
}

/** Avanza el clima suavizado, la transición de vidrio y el pulso de error en cada cuadro. */
function avanzarEscena(estado: EstadoEscenaTrampa, delta: number) {
  estado.climaActual = suavizar(
    estado.climaActual,
    estado.climaMeta,
    3.8,
    delta,
    estado.sinMovimiento,
  );

  if (estado.sinMovimiento) {
    estado.transicion = 0;
    estado.pulsoError = 0;
    return;
  }

  if (estado.transicion > 0) {
    estado.transicion = Math.max(0, estado.transicion - delta / DURACION_TRANSICION);
  }
  if (estado.pulsoError > 0) {
    estado.pulsoError = Math.max(0, estado.pulsoError - delta / DURACION_PULSO);
  }
}

/**
 * Actualiza el estado 3D antes de dibujar las luces, los modelos y el vidrio.
 *
 * ! Corre en `ORDEN.carrusel` (antes que el resto).
 */
function DirectorTrampa({ escena }: ConEscenaTrampa) {
  useFrame((_, delta) => {
    avanzarEscena(escena.current, delta);
  }, ORDEN.carrusel);

  return null;
}

/** Controla el color del fondo, la niebla y las luces según el clima entre agresivo y tranquilo. */
function AtmosferaTrampa({ escena }: ConEscenaTrampa) {
  const fondo = useRef<THREE.Color>(null);
  const niebla = useRef<THREE.Fog>(null);
  const ambiental = useRef<THREE.AmbientLight>(null);
  const principal = useRef<THREE.DirectionalLight>(null);
  const colorTemporal = useRef(new THREE.Color());
  const colorLuz = useRef(new THREE.Color());

  useFrame(() => {
    const { colorBase, climaActual } = escena.current;
    calcularColorFondo(colorTemporal.current, colorBase, climaActual);
    fondo.current?.copy(colorTemporal.current);
    niebla.current?.color.copy(colorTemporal.current);

    const tension = THREE.MathUtils.clamp(-climaActual / 3, 0, 1);
    const calma = THREE.MathUtils.clamp(climaActual / 3, 0, 1);

    if (ambiental.current) {
      ambiental.current.intensity = 1.15 - tension * 0.65 + calma * 0.45;
      colorLuz.current.copy(LUZ_AMBIENTE_CALMA).lerp(LUZ_AMBIENTE_AGRESIVA, tension);
      ambiental.current.color.copy(colorLuz.current);
    }
    if (principal.current) {
      principal.current.intensity = 1.6 - tension * 0.55 + calma * 0.35;
    }
  });

  return (
    <>
      <color ref={fondo} attach="background" args={["#D9AA55"]} />
      <fog ref={niebla} attach="fog" args={["#D9AA55", 7.5, 15]} />
      <ambientLight ref={ambiental} intensity={1.15} color="#FFF4DE" />
      <directionalLight
        ref={principal}
        position={[2.8, 4.2, 4.5]}
        intensity={1.6}
        color="#FFF6E5"
      />
      <directionalLight position={[-4.5, 2.2, -2.5]} intensity={0.7} color="#D9AA55" />
    </>
  );
}

/** Ubica al estafador y el teléfono en la mitad izquierda sin chocar con el panel derecho. */
function Composicion({
  esc,
  capasPantalla,
}: {
  esc: ConEscenaTrampa["escena"];
  capasPantalla: RefObject<CapasPantalla>;
}) {
  const { viewport } = useThree();
  const xTelefono = THREE.MathUtils.clamp(-viewport.width * 0.12, -0.95, -0.52);
  const xEstafador = xTelefono - 0.68;

  return (
    <group>
      <Suspense fallback={null}>
        <ModeloEstafador escena={esc} posicion={[xEstafador, -2.5, -0.55]} />
      </Suspense>
      <Telefono3D escena={esc} posicion={[xTelefono, -0.04, 1.55]} capasPantalla={capasPantalla} />
    </group>
  );
}
