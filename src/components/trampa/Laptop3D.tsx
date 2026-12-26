"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";
import type { CapasPantalla, VistaPreviaTelefono } from "./Telefono3D";

/**
 * Medidas de la pantalla de la laptop:
 * - Ventana interactiva HTML: `600 × 460 px` proyectados sobre `0.56 × 0.429` u3D dentro del bisel.
 * - Apoyada sobre la mesa de madera (`y = -0.62`), mirando hacia el constructor (`+Z`).
 */
const ANCHO_PX = 600;
const ALTO_PX = 460;
const PIXELES_POR_UNIDAD = ANCHO_PX / 0.56;
const PANTALLA_ANCHO = ANCHO_PX / PIXELES_POR_UNIDAD;
const PANTALLA_ALTO = ALTO_PX / PIXELES_POR_UNIDAD;

/** Posición base de la laptop sobre la mesa frente al constructor. */
export const POSICION_LAPTOP_RATA: [number, number, number] = [-0.04, -0.62, -1.36];
/** Inclinación natural de la tapa abierta (~103°), apuntando al rostro del constructor y a la cámara final. */
const INCLINACION_TAPA = -0.22;

const COLOR_LUZ_CALMA = new THREE.Color("#DCEEFF");
const COLOR_LUZ_VIRUS = new THREE.Color("#F24464");
const COLOR_LUZ_PELIGRO = new THREE.Color("#D9533B");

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

function matrizCss(matriz: THREE.Matrix4, multiplicadores: number[], prefijo = "") {
  const e = matriz.elements;
  let salida = `${prefijo}matrix3d(`;
  for (let i = 0; i < 16; i += 1) {
    const valor = multiplicadores[i] * e[i];
    salida += (Math.abs(valor) < 1e-10 ? 0 : valor) + (i < 15 ? "," : ")");
  }
  return salida;
}

/** Proyecta la malla de la pantalla de la laptop sobre las capas DOM donde vive `ChatLaptop`. */
function proyectarPantallaLaptop(
  capas: CapasPantalla,
  pantalla: THREE.Mesh,
  camera: THREE.Camera,
  size: { width: number; height: number },
  opacidad: number,
  interactivo: boolean,
) {
  const { externo, camara, objeto } = capas;
  if (!externo || !camara || !objeto) return;

  if (opacidad <= 0.005) {
    objeto.style.opacity = "0";
    objeto.style.pointerEvents = "none";
    return;
  }

  camera.updateMatrixWorld();
  pantalla.updateWorldMatrix(true, false);

  const mitadAncho = size.width / 2;
  const mitadAlto = size.height / 2;
  const fov = camera.projectionMatrix.elements[5] * mitadAlto;

  externo.style.perspective = `${fov}px`;
  camara.style.transform = `translateZ(${fov}px)${matrizCss(camera.matrixWorldInverse, MULT_CAMARA)}translate(${mitadAncho}px,${mitadAlto}px)`;
  objeto.style.transform = matrizCss(pantalla.matrixWorld, MULT_OBJETO, "translate(-50%,-50%)");
  objeto.style.opacity = String(opacidad);
  objeto.style.pointerEvents = interactivo ? "auto" : "none";
}

function partirLineas(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number): string[] {
  const palabras = texto.split(" ");
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of palabras) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > anchoMax && actual) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas.slice(0, 3);
}

/**
 * Dibuja la vista previa WebGL en la pantalla de la laptop (navegador con el foro + pop-up falso de virus)
 * visible durante los planos de la cafetería antes de activar la pantalla HTML interactiva.
 */
function crearTexturaVistaPreviaLaptop(vista: VistaPreviaTelefono): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO_PX;
  lienzo.height = ALTO_PX;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  // Fondo del navegador
  ctx.fillStyle = "#14181F";
  ctx.fillRect(0, 0, ANCHO_PX, ALTO_PX);

  // Barra superior del navegador
  ctx.fillStyle = "#1E2530";
  ctx.fillRect(0, 0, ANCHO_PX, 46);
  const coloresPuntos = ["#F24464", "#F29B38", "#7BBA92"];
  coloresPuntos.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(22 + idx * 18, 23, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#11161D";
  ctx.fillRect(88, 10, 420, 26);
  ctx.fillStyle = "rgba(251,243,230,0.75)";
  ctx.font = "600 13px sans-serif";
  ctx.fillText("deals-forum.example.com/streaming-promo", 102, 27);

  // Pop-up llamativo de aviso falso de virus en la parte superior
  ctx.fillStyle = "#5C141E";
  ctx.fillRect(20, 62, 560, 86);
  ctx.strokeStyle = "#F24464";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 62, 560, 86);

  ctx.fillStyle = "#F24464";
  ctx.font = "900 22px sans-serif";
  ctx.fillText("⚠ VIRUS ALERT! 3 CRITICAL THREATS", 38, 96);
  ctx.fillStyle = "#FBF3E6";
  ctx.font = "600 15px sans-serif";
  ctx.fillText("Your laptop files & banking passwords may be exposed!", 38, 126);

  // Hilo del foro con el mensaje del supuesto ayudante
  ctx.fillStyle = "#1D2430";
  ctx.fillRect(20, 166, 560, 224);

  ctx.fillStyle = vista.colorAcento;
  ctx.beginPath();
  ctx.arc(54, 202, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0F0C0A";
  ctx.font = "800 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(vista.avatar, 54, 209);
  ctx.textAlign = "left";

  ctx.fillStyle = "#FBF3E6";
  ctx.font = "700 17px sans-serif";
  ctx.fillText(vista.contacto, 84, 198);
  ctx.fillStyle = "rgba(251,243,230,0.62)";
  ctx.font = "500 13px sans-serif";
  ctx.fillText(vista.subtitulo, 84, 218);

  ctx.fillStyle = "#283242";
  ctx.fillRect(38, 238, 524, 130);
  ctx.fillStyle = "#FBF3E6";
  ctx.font = "500 16px sans-serif";
  const lineas = partirLineas(ctx, vista.primerMensaje, 488);
  lineas.forEach((linea, idx) => {
    ctx.fillText(linea, 54, 272 + idx * 28);
  });

  // Barra inferior del foro
  ctx.fillStyle = "#1B222C";
  ctx.fillRect(0, 408, ANCHO_PX, 52);
  ctx.fillStyle = "#263040";
  ctx.fillRect(20, 418, 560, 32);
  ctx.fillStyle = "rgba(251,243,230,0.45)";
  ctx.font = "500 14px sans-serif";
  ctx.fillText("Write a reply in the thread…", 34, 439);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

type Props = ConEscenaTrampa & {
  vistaPrevia: VistaPreviaTelefono;
  capasPantalla: RefObject<CapasPantalla>;
};

/**
 * Laptop 3D apoyada sobre la mesa frente al constructor en el escenario de La Rata.
 * Muestra el aviso de virus y el hilo del foro como textura WebGL en el acercamiento,
 * y proyecta encima `ChatLaptop` interactivo cuando la cámara completa el zoom.
 */
export default function Laptop3D({ escena, vistaPrevia, capasPantalla }: Props) {
  const grupo = useRef<THREE.Group>(null);
  const pantalla = useRef<THREE.Mesh>(null);
  const luzPantalla = useRef<THREE.PointLight>(null);
  const aroAlerta = useRef<THREE.Mesh>(null);
  const matAro = useRef<THREE.MeshBasicMaterial>(null);
  const colorLuz = useRef(new THREE.Color());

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
    };
  }, [texturaPrevia]);

  useFrame(({ clock, camera, size }) => {
    const {
      sinMovimiento,
      nivelActual,
      pulsoError,
      alertaPulso,
      estaticaAvance,
      camaraAvance,
      fase,
    } = escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;

    const opacidadChat = sinMovimiento ? 1 : tramoTrampa(camaraAvance, [1.55, 1.95]);
    const interactivo = fase === "jugando";

    if (!visible) {
      if (pantalla.current) {
        proyectarPantallaLaptop(capasPantalla.current, pantalla.current, camera, size, 0, false);
      }
      return;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const vibracion = sinMovimiento
      ? 0
      : Math.sin(t * 48) * Math.max(pulsoError * 0.008, alertaPulso * 0.012);

    if (grupo.current) {
      grupo.current.position.set(
        POSICION_LAPTOP_RATA[0] + vibracion,
        POSICION_LAPTOP_RATA[1],
        POSICION_LAPTOP_RATA[2],
      );
    }

    // Onda de alerta 3D que brota sobre la pantalla cuando aparece el pop-up falso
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
      const temblor = sinMovimiento ? 0 : Math.sin(t * 9) * tension * 0.16;
      luzPantalla.current.intensity = 1.05 - tension * 0.12 + alertaPulso * 2.4 + temblor;
    }

    if (pantalla.current) {
      proyectarPantallaLaptop(
        capasPantalla.current,
        pantalla.current,
        camera,
        size,
        opacidadChat,
        interactivo,
      );
    }
  });

  return (
    <group ref={grupo} position={POSICION_LAPTOP_RATA}>
      {/* Base de la laptop con teclado y trackpad */}
      <mesh position={[0, 0.014, 0.01]}>
        <boxGeometry args={[0.64, 0.028, 0.42]} />
        <meshStandardMaterial color="#303540" roughness={0.62} metalness={0.28} />
      </mesh>
      {/* Área hundida del teclado */}
      <mesh position={[0, 0.029, -0.02]}>
        <boxGeometry args={[0.56, 0.005, 0.21]} />
        <meshStandardMaterial color="#181C24" roughness={0.85} metalness={0.08} />
      </mesh>
      {/* Filas sutiles de teclas */}
      {[-0.095, -0.055, -0.015, 0.025, 0.065].map((kz) => (
        <mesh key={kz} position={[0, 0.033, kz]}>
          <boxGeometry args={[0.53, 0.004, 0.024]} />
          <meshStandardMaterial color="#252A34" roughness={0.78} metalness={0.12} />
        </mesh>
      ))}
      {/* Trackpad */}
      <mesh position={[0, 0.0295, 0.145]}>
        <boxGeometry args={[0.17, 0.004, 0.1]} />
        <meshStandardMaterial color="#3B4250" roughness={0.55} metalness={0.22} />
      </mesh>
      {/* Bisagra trasera */}
      <mesh position={[0, 0.032, -0.19]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.015, 0.015, 0.44, 12]} />
        <meshStandardMaterial color="#232730" roughness={0.6} metalness={0.35} />
      </mesh>

      {/* Tapa con bisel y pantalla orientada hacia el constructor (+Z) */}
      <group position={[0, 0.03, -0.19]} rotation-x={INCLINACION_TAPA}>
        {/* Carcasa trasera + bisel de la pantalla */}
        <mesh position={[0, 0.245, -0.006]}>
          <boxGeometry args={[0.64, 0.49, 0.02]} />
          <meshStandardMaterial color="#2A2F39" roughness={0.58} metalness={0.3} />
        </mesh>
        {/* Marco interior oscuro */}
        <mesh position={[0, 0.245, 0.005]}>
          <planeGeometry args={[0.605, 0.46]} />
          <meshBasicMaterial color="#0E1117" />
        </mesh>
        {/* Pequeña cámara web en el bisel superior */}
        <mesh position={[0, 0.47, 0.007]}>
          <circleGeometry args={[0.006, 12]} />
          <meshBasicMaterial color="#4A5568" />
        </mesh>
        {/* Pantalla 3D con textura WebGL previa y ancla exacta para `ChatLaptop` */}
        <mesh ref={pantalla} position={[0, 0.242, 0.012]}>
          <planeGeometry args={[PANTALLA_ANCHO, PANTALLA_ALTO]} />
          <meshBasicMaterial
            map={texturaPrevia ?? undefined}
            color={texturaPrevia ? "#FFFFFF" : "#14181F"}
          />
        </mesh>
        {/* Onda luminosa 3D al recibir el aviso de virus */}
        <mesh ref={aroAlerta} position={[0, 0.242, 0.02]} visible={false}>
          <ringGeometry args={[0.16, 0.21, 32]} />
          <meshBasicMaterial
            ref={matAro}
            color="#F24464"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Brillo de la pantalla hacia el rostro del constructor (+Z) */}
        <pointLight ref={luzPantalla} position={[0, 0.26, 0.55]} distance={4.2} decay={2} />
      </group>
    </group>
  );
}
