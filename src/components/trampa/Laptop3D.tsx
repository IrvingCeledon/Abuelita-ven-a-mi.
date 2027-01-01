"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";
import {
  crearMultiplicadorObjeto,
  partirLineas,
  proyectarPantalla,
  type CapasPantalla,
} from "./proyeccionPantalla";
import type { VistaPreviaTelefono } from "./Telefono3D";

/**
 * Interactive laptop screen metrics:
 * - HTML viewport: `640 x 540 px` projected onto `0.58 x 0.489` world units inside the bezel.
 * - Rests flush on the wooden table (`y = -0.62`), facing the worker (`+Z`).
 */
const ANCHO_PX = 640;
const ALTO_PX = 540;
const PANTALLA_ANCHO = 0.58;
const PIXELES_POR_UNIDAD = ANCHO_PX / PANTALLA_ANCHO;
const PANTALLA_ALTO = ALTO_PX / PIXELES_POR_UNIDAD;

/** Base placement of the laptop on the wooden café table. */
export const POSICION_LAPTOP_RATA: [number, number, number] = [-0.04, -0.62, -1.36];
/** Natural open-lid angle (~103°), facing the worker and final camera stop perpendicularly. */
const INCLINACION_TAPA = -0.22;

const COLOR_LUZ_CALMA = new THREE.Color("#DCEEFF");
const COLOR_LUZ_VIRUS = new THREE.Color("#F24464");
const COLOR_LUZ_PELIGRO = new THREE.Color("#D9533B");

const MULT_OBJETO = crearMultiplicadorObjeto(PIXELES_POR_UNIDAD);

/** Builds a centered rounded plate extruded along Z for sleek laptop deck and lid shells. */
function crearPlacaRedondeada(
  ancho: number,
  alto: number,
  grosor: number,
  radio: number,
  bisel: number,
): THREE.ExtrudeGeometry {
  const hw = ancho / 2;
  const hh = alto / 2;
  const r = Math.min(radio, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: grosor,
    bevelEnabled: true,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

/**
 * Draws the WebGL preview texture (`640 x 540`) shown on the laptop screen during camera
 * approach before the interactive CSS3D `ChatLaptop` fades in.
 */
function crearTexturaVistaPreviaLaptop(vista: VistaPreviaTelefono): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO_PX;
  lienzo.height = ALTO_PX;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#14181F";
  ctx.fillRect(0, 0, ANCHO_PX, ALTO_PX);

  // Browser chrome bar
  ctx.fillStyle = "#1E2530";
  ctx.fillRect(0, 0, ANCHO_PX, 48);
  const coloresPuntos = ["#F24464", "#F29B38", "#7BBA92"];
  coloresPuntos.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(24 + idx * 18, 24, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#11161D";
  ctx.fillRect(92, 11, 460, 26);
  ctx.fillStyle = "rgba(251,243,230,0.75)";
  ctx.font = "600 13.5px sans-serif";
  ctx.fillText("deals-forum.example.com/streaming-promo", 106, 28);

  // Fake virus warning card at top of the thread
  ctx.fillStyle = "#5C141E";
  ctx.fillRect(22, 68, 596, 92);
  ctx.strokeStyle = "#F24464";
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 68, 596, 92);

  ctx.fillStyle = "#F24464";
  ctx.font = "900 23px sans-serif";
  ctx.fillText("⚠ VIRUS ALERT! 3 CRITICAL THREATS", 42, 104);
  ctx.fillStyle = "#FBF3E6";
  ctx.font = "600 16px sans-serif";
  ctx.fillText("Your laptop files & banking passwords may be exposed!", 42, 136);

  // Forum helper reply card
  ctx.fillStyle = "#1D2430";
  ctx.fillRect(22, 180, 596, 280);

  ctx.fillStyle = vista.colorAcento;
  ctx.beginPath();
  ctx.arc(58, 218, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0F0C0A";
  ctx.font = "800 19px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(vista.avatar, 58, 225);
  ctx.textAlign = "left";

  ctx.fillStyle = "#FBF3E6";
  ctx.font = "700 18px sans-serif";
  ctx.fillText(vista.contacto, 90, 214);
  ctx.fillStyle = "rgba(251,243,230,0.62)";
  ctx.font = "500 14px sans-serif";
  ctx.fillText(vista.subtitulo, 90, 236);

  ctx.fillStyle = "#283242";
  ctx.fillRect(40, 258, 560, 178);
  ctx.fillStyle = "#FBF3E6";
  ctx.font = "500 17px sans-serif";
  const lineas = partirLineas(ctx, vista.primerMensaje, 520, 4);
  lineas.forEach((linea, idx) => {
    ctx.fillText(linea, 58, 294 + idx * 32);
  });

  // Bottom reply bar
  ctx.fillStyle = "#1B222C";
  ctx.fillRect(0, 482, ANCHO_PX, 58);
  ctx.fillStyle = "#263040";
  ctx.fillRect(22, 494, 596, 34);
  ctx.fillStyle = "rgba(251,243,230,0.45)";
  ctx.font = "500 15px sans-serif";
  ctx.fillText("Write a reply in the thread…", 38, 516);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

type Props = ConEscenaTrampa & {
  vistaPrevia: VistaPreviaTelefono;
  capasPantalla: RefObject<CapasPantalla>;
};

/** Keyboard row layout for a believable aluminum laptop deck. */
const FILAS_TECLADO: readonly { z: number; ancho: number; fondo: number; x?: number }[] = [
  { z: -0.108, ancho: 0.54, fondo: 0.015 },
  { z: -0.078, ancho: 0.54, fondo: 0.023 },
  { z: -0.046, ancho: 0.54, fondo: 0.023 },
  { z: -0.014, ancho: 0.54, fondo: 0.023 },
  { z: 0.018, ancho: 0.54, fondo: 0.023 },
  { z: 0.05, ancho: 0.22, fondo: 0.022, x: 0 },
  { z: 0.05, ancho: 0.135, fondo: 0.022, x: -0.202 },
  { z: 0.05, ancho: 0.135, fondo: 0.022, x: 0.202 },
];

/**
 * 3D laptop resting on the café table in The Rat scenario.
 * Renders the WebGL preview texture during camera approach and projects the interactive
 * `ChatLaptop` overlay onto the exact screen plane once zoomed in.
 */
export default function Laptop3D({ escena, vistaPrevia, capasPantalla }: Props) {
  const grupo = useRef<THREE.Group>(null);
  const pantalla = useRef<THREE.Mesh>(null);
  const luzPantalla = useRef<THREE.PointLight>(null);
  const aroAlerta = useRef<THREE.Mesh>(null);
  const matAro = useRef<THREE.MeshBasicMaterial>(null);
  const colorLuz = useRef(new THREE.Color());

  const geometrias = useMemo(
    () => ({
      base: crearPlacaRedondeada(0.64, 0.43, 0.016, 0.024, 0.005),
      tapa: crearPlacaRedondeada(0.64, 0.542, 0.01, 0.02, 0.004),
    }),
    [],
  );

  const { contacto, subtitulo, avatar, colorAcento, primerMensaje, hora } = vistaPrevia;
  const texturaPrevia = useMemo(
    () =>
      crearTexturaVistaPreviaLaptop({
        contacto,
        subtitulo,
        avatar,
        colorAcento,
        primerMensaje,
        hora,
      }),
    [contacto, subtitulo, avatar, colorAcento, primerMensaje, hora],
  );

  useEffect(() => {
    return () => {
      texturaPrevia?.dispose();
      geometrias.base.dispose();
      geometrias.tapa.dispose();
    };
  }, [texturaPrevia, geometrias]);

  useFrame(({ clock, camera, size }) => {
    const { sinMovimiento, nivelActual, alertaPulso, estaticaAvance, camaraAvance, fase } =
      escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;

    const opacidadChat = sinMovimiento ? 1 : tramoTrampa(camaraAvance, [1.55, 1.95]);
    const interactivo = fase === "jugando";

    if (!visible) {
      if (pantalla.current) {
        proyectarPantalla(
          capasPantalla.current,
          pantalla.current,
          camera,
          size,
          0,
          false,
          MULT_OBJETO,
        );
      }
      return;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    // Gentle vibration only for the initial pop-up alert; never shake on user errors.
    const vibracion = sinMovimiento ? 0 : Math.sin(t * 28) * alertaPulso * 0.006;

    if (grupo.current) {
      grupo.current.position.set(
        POSICION_LAPTOP_RATA[0] + vibracion,
        POSICION_LAPTOP_RATA[1],
        POSICION_LAPTOP_RATA[2],
      );
    }

    if (aroAlerta.current && matAro.current) {
      const activo = !sinMovimiento && alertaPulso > 0.01;
      aroAlerta.current.visible = activo;
      if (activo) {
        const progreso = 1 - alertaPulso;
        const escala = 0.45 + progreso * 1.65;
        aroAlerta.current.scale.set(escala, escala, escala);
        matAro.current.opacity = alertaPulso * 0.85;
      }
    }

    if (luzPantalla.current) {
      const tension = THREE.MathUtils.clamp(nivelActual / 4, 0, 1);
      colorLuz.current.copy(COLOR_LUZ_CALMA).lerp(COLOR_LUZ_PELIGRO, tension * 0.8);
      if (alertaPulso > 0.05) {
        colorLuz.current.lerp(COLOR_LUZ_VIRUS, alertaPulso * 0.88);
      }
      luzPantalla.current.color.copy(colorLuz.current);
      const temblor = sinMovimiento ? 0 : Math.sin(t * 9) * tension * 0.12;
      luzPantalla.current.intensity = 0.95 - tension * 0.12 + alertaPulso * 2.2 + temblor;
    }

    if (pantalla.current) {
      proyectarPantalla(
        capasPantalla.current,
        pantalla.current,
        camera,
        size,
        opacidadChat,
        interactivo,
        MULT_OBJETO,
      );
    }
  });

  return (
    <group ref={grupo} position={POSICION_LAPTOP_RATA}>
      {/* Soft contact shadow grounding the laptop chassis onto the wooden tabletop */}
      <mesh position={[0, 0.002, 0.01]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.72, 0.5]} />
        <meshBasicMaterial color="#120A06" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      {/* Rounded aluminum unibody deck */}
      <mesh geometry={geometrias.base} position={[0, 0.015, 0.01]} rotation-x={Math.PI / 2}>
        <meshStandardMaterial color="#3A404D" roughness={0.5} metalness={0.38} />
      </mesh>

      {/* Subtle rubber feet under the corners */}
      {[
        [-0.27, 0.003, -0.16],
        [0.27, 0.003, -0.16],
        [-0.27, 0.003, 0.18],
        [0.27, 0.003, 0.18],
      ].map(([fx, fy, fz]) => (
        <mesh key={`${fx}-${fz}`} position={[fx, fy, fz]}>
          <cylinderGeometry args={[0.016, 0.016, 0.006, 10]} />
          <meshStandardMaterial color="#14171D" roughness={0.9} metalness={0.05} />
        </mesh>
      ))}

      {/* Front thumb notch on the deck edge */}
      <mesh position={[0, 0.025, 0.222]}>
        <boxGeometry args={[0.085, 0.005, 0.012]} />
        <meshStandardMaterial color="#20242E" roughness={0.75} metalness={0.2} />
      </mesh>

      {/* Recessed keyboard well */}
      <mesh position={[0, 0.0285, -0.028]}>
        <boxGeometry args={[0.575, 0.003, 0.195]} />
        <meshStandardMaterial color="#151921" roughness={0.86} metalness={0.08} />
      </mesh>

      {/* Sculpted keycap rows including split bottom row and spacebar */}
      {FILAS_TECLADO.map((fila, idx) => (
        <mesh key={idx} position={[fila.x ?? 0, 0.032, fila.z]}>
          <boxGeometry args={[fila.ancho, 0.005, fila.fondo]} />
          <meshStandardMaterial color="#232833" roughness={0.72} metalness={0.14} />
        </mesh>
      ))}

      {/* Flush glass-style trackpad with subtle recessed rim */}
      <mesh position={[0, 0.0283, 0.14]}>
        <boxGeometry args={[0.192, 0.002, 0.114]} />
        <meshStandardMaterial color="#252A34" roughness={0.6} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.0294, 0.14]}>
        <boxGeometry args={[0.184, 0.002, 0.106]} />
        <meshStandardMaterial color="#434B5B" roughness={0.42} metalness={0.32} />
      </mesh>

      {/* Sleek hinge cylinder connecting base and lid */}
      <mesh position={[0, 0.031, -0.194]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.012, 0.012, 0.48, 14]} />
        <meshStandardMaterial color="#1D212A" roughness={0.55} metalness={0.4} />
      </mesh>

      {/* Open lid with slim bezel and exact screen anchor for ChatLaptop */}
      <group position={[0, 0.03, -0.194]} rotation-x={INCLINACION_TAPA}>
        {/* Rounded aluminum lid shell */}
        <mesh geometry={geometrias.tapa} position={[0, 0.272, -0.004]}>
          <meshStandardMaterial color="#353B47" roughness={0.48} metalness={0.38} />
        </mesh>
        {/* Slim matte-black display bezel */}
        <mesh position={[0, 0.272, 0.0065]}>
          <planeGeometry args={[0.614, 0.518]} />
          <meshBasicMaterial color="#0D1016" />
        </mesh>
        {/* Centered webcam lens and subtle active indicator dot */}
        <mesh position={[0, 0.521, 0.008]}>
          <circleGeometry args={[0.0055, 12]} />
          <meshBasicMaterial color="#3A4354" />
        </mesh>
        <mesh position={[0.015, 0.521, 0.008]}>
          <circleGeometry args={[0.0022, 8]} />
          <meshBasicMaterial color="#7BBA92" />
        </mesh>
        {/* 3D display plane with WebGL preview and exact CSS3D projection anchor */}
        <mesh ref={pantalla} position={[0, 0.27, 0.012]}>
          <planeGeometry args={[PANTALLA_ANCHO, PANTALLA_ALTO]} />
          <meshBasicMaterial
            map={texturaPrevia ?? undefined}
            color={texturaPrevia ? "#FFFFFF" : "#14181F"}
          />
        </mesh>
        {/* Expanding alert ring when the fake virus pop-up hits */}
        <mesh ref={aroAlerta} position={[0, 0.27, 0.02]} visible={false}>
          <ringGeometry args={[0.17, 0.22, 32]} />
          <meshBasicMaterial
            ref={matAro}
            color="#F24464"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Balanced screen glow illuminating the worker's face (+Z) */}
        <pointLight ref={luzPantalla} position={[0, 0.28, 0.52]} distance={4.2} decay={2} />
      </group>
    </group>
  );
}
