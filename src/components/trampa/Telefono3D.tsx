"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ConEscenaTrampa } from "./estadoTrampa";

/**
 * Medidas del teléfono en unidades 3D.
 * 1 unidad 3D = 400 px CSS, así que una pantalla de 1.05 × 1.90 coincide exacto
 * con el contenedor HTML de 420 × 760 px de `ChatTelefono`.
 */
const PIXELES_POR_UNIDAD = 400;
const PANTALLA_ANCHO = 1.05;
const PANTALLA_ALTO = 1.9;
const CUERPO_ANCHO = 1.14;
const CUERPO_ALTO = 2.04;
const CUERPO_FONDO = 0.075;

const COLOR_CUERPO = "#181411";
const COLOR_BORDE = "#2D251F";
const COLOR_LUZ_CALMA = new THREE.Color("#FFF2D6");
const COLOR_LUZ_AGRESIVA = new THREE.Color("#D97A3E");

const MULT_CAMARA = [1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1];
const ESCALA_CSS = 1 / PIXELES_POR_UNIDAD;
const MULT_OBJETO = [
  ESCALA_CSS,
  ESCALA_CSS,
  ESCALA_CSS,
  1,
  -ESCALA_CSS,
  -ESCALA_CSS,
  -ESCALA_CSS,
  -1,
  ESCALA_CSS,
  ESCALA_CSS,
  ESCALA_CSS,
  1,
  1,
  1,
  1,
  1,
];

/** Capas DOM que reciben la proyección 3D de la pantalla del teléfono sin usar `createRoot`. */
export type CapasPantalla = {
  externo: HTMLDivElement | null;
  camara: HTMLDivElement | null;
  objeto: HTMLDivElement | null;
};

/** Convierte una matriz 4×4 de Three.js a `matrix3d(...)` para CSS. */
function matrizCss(matriz: THREE.Matrix4, multiplicadores: number[], prefijo = "") {
  const e = matriz.elements;
  let salida = `${prefijo}matrix3d(`;
  for (let i = 0; i < 16; i += 1) {
    const valor = multiplicadores[i] * e[i];
    salida += (Math.abs(valor) < 1e-10 ? 0 : valor) + (i < 15 ? "," : ")");
  }
  return salida;
}

/** Aplica la proyección 3D de `pantalla` sobre las capas CSS donde vive `ChatTelefono`. */
function proyectarPantalla(
  capas: CapasPantalla,
  pantalla: THREE.Mesh,
  camera: THREE.Camera,
  size: { width: number; height: number },
) {
  const { externo, camara, objeto } = capas;
  if (!externo || !camara || !objeto) return;
  camera.updateMatrixWorld();
  pantalla.updateWorldMatrix(true, false);

  const mitadAncho = size.width / 2;
  const mitadAlto = size.height / 2;
  const fov = camera.projectionMatrix.elements[5] * mitadAlto;

  externo.style.perspective = `${fov}px`;
  camara.style.transform = `translateZ(${fov}px)${matrizCss(camera.matrixWorldInverse, MULT_CAMARA)}translate(${mitadAncho}px,${mitadAlto}px)`;
  objeto.style.transform = matrizCss(pantalla.matrixWorld, MULT_OBJETO, "translate(-50%,-50%)");
  objeto.style.opacity = "1";
}

type Props = ConEscenaTrampa & {
  posicion: [number, number, number];
  capasPantalla: RefObject<CapasPantalla>;
};

/**
 * Teléfono 3D sostenido frente al estafador.
 * Anima su leve movimiento, proyecta luz sobre la cara del estafador y alinea en cada cuadro
 * el plano de la pantalla con `ChatTelefono` mediante {@link proyectarPantalla}.
 */
export default function Telefono3D({ escena, posicion, capasPantalla }: Props) {
  const grupo = useRef<THREE.Group>(null);
  const pantalla = useRef<THREE.Mesh>(null);
  const luzPantalla = useRef<THREE.PointLight>(null);
  const colorLuz = useRef(new THREE.Color());

  useFrame(({ clock, camera, size }) => {
    const { sinMovimiento, climaActual, pulsoError } = escena.current;
    const t = sinMovimiento ? 0 : clock.elapsedTime;

    if (grupo.current) {
      const vaivenY = sinMovimiento ? 0 : Math.sin(t * 1.45) * 0.022;
      const giroX = sinMovimiento ? -0.03 : -0.03 + Math.sin(t * 0.9) * 0.014;
      const giroY = sinMovimiento ? 0.1 : 0.1 + Math.cos(t * 0.75) * 0.018;
      const sacudida = sinMovimiento ? 0 : Math.sin(t * 36) * pulsoError * 0.025;
      grupo.current.position.set(posicion[0] + sacudida, posicion[1] + vaivenY, posicion[2]);
      grupo.current.rotation.set(giroX, giroY, 0);
    }

    if (luzPantalla.current) {
      const tension = THREE.MathUtils.clamp(-climaActual / 3, 0, 1);
      colorLuz.current.copy(COLOR_LUZ_CALMA).lerp(COLOR_LUZ_AGRESIVA, tension);
      luzPantalla.current.color.copy(colorLuz.current);
      const temblor = sinMovimiento ? 0 : Math.sin(t * 9) * tension * 0.35;
      luzPantalla.current.intensity = 2.4 - tension * 0.4 + temblor;
    }

    if (pantalla.current) {
      proyectarPantalla(capasPantalla.current, pantalla.current, camera, size);
    }
  });

  return (
    <group ref={grupo} position={posicion} rotation={[-0.03, 0.1, 0]}>
      <mesh>
        <boxGeometry args={[CUERPO_ANCHO, CUERPO_ALTO, CUERPO_FONDO]} />
        <meshStandardMaterial color={COLOR_CUERPO} roughness={0.85} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0, CUERPO_FONDO / 2 - 0.004]}>
        <boxGeometry args={[CUERPO_ANCHO - 0.03, CUERPO_ALTO - 0.03, 0.012]} />
        <meshStandardMaterial color={COLOR_BORDE} roughness={0.75} metalness={0.2} />
      </mesh>
      <mesh position={[CUERPO_ANCHO / 2 + 0.008, 0.24, 0]}>
        <boxGeometry args={[0.016, 0.22, 0.026]} />
        <meshStandardMaterial color={COLOR_BORDE} roughness={0.7} metalness={0.25} />
      </mesh>
      <mesh position={[0, CUERPO_ALTO / 2 - 0.045, CUERPO_FONDO / 2 + 0.003]}>
        <boxGeometry args={[0.18, 0.014, 0.006]} />
        <meshStandardMaterial color="#0A0807" roughness={1} />
      </mesh>
      <mesh ref={pantalla} position={[0, 0, CUERPO_FONDO / 2 + 0.004]}>
        <planeGeometry args={[PANTALLA_ANCHO, PANTALLA_ALTO]} />
        <meshBasicMaterial color="#171310" />
      </mesh>
      <pointLight ref={luzPantalla} position={[0, 0.1, -0.55]} distance={4.5} decay={2} />
    </group>
  );
}
