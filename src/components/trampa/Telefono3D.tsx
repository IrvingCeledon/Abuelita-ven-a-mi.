"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Modelo 3D del celular que sostiene la abuelita. */
const MODELO_MOBIL = "/modelos/mobil.glb";

/**
 * Tamaño realista de smartphone frente a la abuelita:
 * - Cuerpo exterior: ~0.26 × 0.45 u3D (cabe con holgura entre sus manos sin atravesarse).
 * - Pantalla interactiva: 420 × 780 px proyectados sobre `0.212 × 0.394` u3D dentro del marco.
 */
const PIXELES_POR_UNIDAD = 420 / 0.212;
const PANTALLA_ANCHO = 420 / PIXELES_POR_UNIDAD;
const PANTALLA_ALTO = 780 / PIXELES_POR_UNIDAD;

/** Posición del teléfono frente al pecho de la abuelita, entre sus dos palmas. */
export const POSICION_TELEFONO: [number, number, number] = [0, -0.22, -0.96];

/** Centro exacto del área de pantalla de `mobil.glb` y escala realista de celular. */
const CENTRO_MOBIL: [number, number, number] = [-0.0286, 0.1255, -0.011];
const ESCALA_MOBIL: [number, number, number] = [0.62, 0.58, 0.62];

const COLOR_LUZ_CALMA = new THREE.Color("#FFF4DE");
const COLOR_LUZ_ALERTA = new THREE.Color("#F29B38");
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

/**
 * Dibuja una vista previa 3D de la pantalla del chat directamente en una textura WebGL.
 * Así, mientras la cámara está detrás del hombro, la pantalla respeta la profundidad 3D
 * y nunca se sobrepone de forma artificial sobre el brazo o suéter de la abuelita.
 */
function crearTexturaVistaPrevia(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = 420;
  lienzo.height = 780;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#171310";
  ctx.fillRect(0, 0, 420, 780);

  // Encabezado del chat
  ctx.fillStyle = "#201A16";
  ctx.fillRect(0, 0, 420, 104);
  ctx.fillStyle = "#D9AA55";
  ctx.beginPath();
  ctx.arc(44, 62, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0F0C0A";
  ctx.font = "800 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("?", 44, 70);
  ctx.textAlign = "left";

  ctx.fillStyle = "#FBF3E6";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("+1 (555) 014-8923", 78, 56);
  ctx.fillStyle = "rgba(251,243,230,0.65)";
  ctx.font = "500 14px sans-serif";
  ctx.fillText("Unknown number", 78, 78);

  // Burbuja entrante del estafador (detrás del hombro solo se ve el mensaje, aún sin opciones)
  ctx.fillStyle = "#2A231E";
  ctx.fillRect(20, 134, 344, 152);
  ctx.fillStyle = "#FBF3E6";
  ctx.font = "500 18px sans-serif";
  ctx.fillText("Hi grandma, it's me! I had a", 36, 172);
  ctx.fillText("minor car accident and my", 36, 200);
  ctx.fillText("phone broke, so I'm texting", 36, 228);
  ctx.fillText("from a friend's number.", 36, 256);

  ctx.fillStyle = "rgba(251,243,230,0.55)";
  ctx.font = "500 13px sans-serif";
  ctx.fillText("2:14 PM", 296, 276);

  // Barra inferior discreta de chat (las opciones se despliegan al hacer zoom al teléfono)
  ctx.fillStyle = "#1F1915";
  ctx.fillRect(0, 704, 420, 76);
  ctx.fillStyle = "#2B231D";
  ctx.fillRect(20, 720, 380, 42);
  ctx.fillStyle = "rgba(251,243,230,0.42)";
  ctx.font = "500 15px sans-serif";
  ctx.fillText("Message…", 36, 747);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

type Props = ConEscenaTrampa & {
  capasPantalla: RefObject<CapasPantalla>;
};

/**
 * Teléfono 3D (`mobil.glb`) de tamaño normal sostenido entre las manos de la abuelita.
 * Muestra la vista previa en WebGL mientras estamos detrás del hombro (con oclusión real)
 * y activa `ChatTelefono` interactivo al completar el zoom hacia la pantalla.
 */
export default function Telefono3D({ escena, capasPantalla }: Props) {
  const { scene } = useGLTF(MODELO_MOBIL, false);
  const grupo = useRef<THREE.Group>(null);
  const pantalla = useRef<THREE.Mesh>(null);
  const luzPantalla = useRef<THREE.PointLight>(null);
  const aroAlerta = useRef<THREE.Mesh>(null);
  const matAro = useRef<THREE.MeshBasicMaterial>(null);
  const colorLuz = useRef(new THREE.Color());

  const texturaPrevia = useMemo(() => crearTexturaVistaPrevia(), []);

  const modelo = useMemo(() => {
    const copia = scene.clone(true);
    copia.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const nombrePadre = obj.parent?.name ?? "";
      const matOriginal = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const nombreMat = matOriginal?.name ?? "";

      // En `mobil.glb`, `group249180109` trae caras de colores coplanares con la tapa trasera negra
      // (`mat23`) que provocan Z-fighting (triángulos grises/rayas en la espalda del celular).
      // Ocultamos solo esas subpiezas coplanares dejando intactos el cuerpo negro, cámara y botones.
      if (nombrePadre === "group249180109" && nombreMat !== "mat23") {
        obj.visible = false;
        return;
      }

      const mat = Array.isArray(obj.material)
        ? obj.material.map((m) => m.clone())
        : obj.material.clone();
      const lista = Array.isArray(mat) ? mat : [mat];
      const esDetalleTrasero =
        nombrePadre === "group100529460" ||
        nombrePadre === "group898106913" ||
        nombrePadre === "group832145787" ||
        nombrePadre === "group1917741858";
      lista.forEach((m) => {
        if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 0.78;
        if ("metalness" in m) (m as THREE.MeshStandardMaterial).metalness = 0.15;
        if (esDetalleTrasero) {
          m.polygonOffset = true;
          m.polygonOffsetFactor = -1;
          m.polygonOffsetUnits = -1;
        }
      });
      obj.material = mat;
    });
    return copia;
  }, [scene]);

  useEffect(() => {
    return () => {
      texturaPrevia?.dispose();
      modelo.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const lista = Array.isArray(obj.material) ? obj.material : [obj.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [modelo, texturaPrevia]);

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

    // El HTML interactivo solo aparece durante el zoom final (ya sin cuerpo/hombro por delante)
    const opacidadChat = sinMovimiento ? 1 : tramoTrampa(camaraAvance, [1.55, 1.95]);
    const interactivo = fase === "jugando";

    if (!visible) {
      if (pantalla.current) {
        proyectarPantalla(capasPantalla.current, pantalla.current, camera, size, 0, false);
      }
      return;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const vibracion = sinMovimiento
      ? 0
      : Math.sin(t * 48) * Math.max(pulsoError * 0.014, alertaPulso * 0.02);

    if (grupo.current) {
      const vaivenY = sinMovimiento ? 0 : Math.sin(t * 1.45) * 0.008;
      const giroX = -0.14 + (sinMovimiento ? 0 : Math.sin(t * 0.9) * 0.006);
      const giroY = 0.14 + (sinMovimiento ? 0 : Math.cos(t * 0.75) * 0.008);
      grupo.current.position.set(
        POSICION_TELEFONO[0] + vibracion,
        POSICION_TELEFONO[1] + vaivenY,
        POSICION_TELEFONO[2],
      );
      grupo.current.rotation.set(giroX, giroY, 0);
    }

    // Onda luminosa 3D que brota sobre el teléfono cuando entra el mensaje
    if (aroAlerta.current && matAro.current) {
      const activo = !sinMovimiento && alertaPulso > 0.01;
      aroAlerta.current.visible = activo;
      if (activo) {
        const progreso = 1 - alertaPulso;
        const escala = 0.4 + progreso * 1.5;
        aroAlerta.current.scale.set(escala, escala, escala);
        matAro.current.opacity = alertaPulso * 0.85;
      }
    }

    if (luzPantalla.current) {
      const tension = THREE.MathUtils.clamp(nivelActual / 4, 0, 1);
      colorLuz.current.copy(COLOR_LUZ_CALMA).lerp(COLOR_LUZ_PELIGRO, tension * 0.75);
      if (alertaPulso > 0.05) {
        colorLuz.current.lerp(COLOR_LUZ_ALERTA, alertaPulso * 0.85);
      }
      luzPantalla.current.color.copy(colorLuz.current);
      const temblor = sinMovimiento ? 0 : Math.sin(t * 9) * tension * 0.14;
      luzPantalla.current.intensity = 0.85 - tension * 0.18 + alertaPulso * 2.2 + temblor;
    }

    if (pantalla.current) {
      proyectarPantalla(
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
    <group ref={grupo} position={POSICION_TELEFONO} rotation={[-0.14, 0.14, 0]}>
      <group scale={ESCALA_MOBIL}>
        <primitive object={modelo} position={CENTRO_MOBIL} />
      </group>
      {/* Pantalla 3D con textura de vista previa (oclusión real detrás del hombro) y ancla para `ChatTelefono`. */}
      <mesh ref={pantalla} position={[0, 0, 0.013]}>
        <planeGeometry args={[PANTALLA_ANCHO, PANTALLA_ALTO]} />
        <meshBasicMaterial
          map={texturaPrevia ?? undefined}
          color={texturaPrevia ? "#FFFFFF" : "#171310"}
        />
      </mesh>
      {/* Onda luminosa 3D al recibir el aviso inicial en el teléfono. */}
      <mesh ref={aroAlerta} position={[0, 0.28, 0]} visible={false}>
        <ringGeometry args={[0.11, 0.15, 32]} />
        <meshBasicMaterial
          ref={matAro}
          color="#F29B38"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Luz de la pantalla proyectada hacia la cara de la abuelita (+Z). */}
      <pointLight ref={luzPantalla} position={[0, 0.12, 0.45]} distance={3.8} decay={2} />
    </group>
  );
}

useGLTF.preload(MODELO_MOBIL, false);
