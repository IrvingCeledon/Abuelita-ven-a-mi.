"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { AnimalId } from "@/datos/animales";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Modelo 3D del celular reutilizado entre trampas (`avispa`, `serpiente`, etc.). */
const MODELO_MOBIL = "/modelos/mobil.glb";

/**
 * Tamaño realista de smartphone:
 * - Cuerpo exterior: ~0.26 × 0.45 u3D.
 * - Pantalla interactiva: 420 × 780 px proyectados sobre `0.212 × 0.394` u3D dentro del marco.
 */
const PIXELES_POR_UNIDAD = 420 / 0.212;
const PANTALLA_ANCHO = 420 / PIXELES_POR_UNIDAD;
const PANTALLA_ALTO = 780 / PIXELES_POR_UNIDAD;

/** Posición y orientación del teléfono para cada escenario. */
export const POSICION_TELEFONO: [number, number, number] = [0, -0.22, -0.96];
export const POSICION_TELEFONO_SERPIENTE: [number, number, number] = [0.24, -0.03, -0.76];

const TRANSFORM_TELEFONO: Record<
  "avispa" | "serpiente",
  { posicion: [number, number, number]; rotacion: [number, number, number]; colorAro: string }
> = {
  avispa: {
    posicion: POSICION_TELEFONO,
    rotacion: [-0.14, 0.14, 0],
    colorAro: "#F29B38",
  },
  serpiente: {
    posicion: POSICION_TELEFONO_SERPIENTE,
    rotacion: [-0.18, -0.14, 0],
    colorAro: "#FF758F",
  },
};

/** Centro exacto del área de pantalla de `mobil.glb` y escala realista de celular. */
const CENTRO_MOBIL: [number, number, number] = [-0.0286, 0.1255, -0.011];
const ESCALA_MOBIL: [number, number, number] = [0.62, 0.58, 0.62];

const COLOR_LUZ_CALMA = new THREE.Color("#FFF4DE");
const COLOR_LUZ_ALERTA = new THREE.Color("#F29B38");
const COLOR_LUZ_ALERTA_ROMANCE = new THREE.Color("#FF758F");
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

/** Datos ligeros para pintar la textura 3D previa del chat antes de activar el HTML interactivo. */
export type VistaPreviaTelefono = {
  contacto: string;
  subtitulo: string;
  avatar: string;
  colorAcento: string;
  primerMensaje: string;
  hora: string;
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

/** Envuelve una frase en líneas cortas para dibujarla dentro del canvas de vista previa. */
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
  if (lineas.length > 5) {
    const recortadas = lineas.slice(0, 5);
    let ultima = recortadas[4];
    while (ultima.length > 1 && ctx.measureText(`${ultima}...`).width > anchoMax) {
      ultima = ultima.slice(0, -1).trimEnd();
    }
    recortadas[4] = `${ultima}...`;
    return recortadas;
  }
  return lineas;
}

/**
 * Dibuja una vista previa 3D de la pantalla del chat directamente en una textura WebGL.
 * Así, antes del zoom final, la pantalla respeta la profundidad 3D real dentro de la escena.
 */
function crearTexturaVistaPrevia(vista: VistaPreviaTelefono): THREE.CanvasTexture | null {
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
  ctx.fillStyle = vista.colorAcento;
  ctx.beginPath();
  ctx.arc(44, 62, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0F0C0A";
  ctx.font = "800 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(vista.avatar, 44, 70);
  ctx.textAlign = "left";

  ctx.fillStyle = "#FBF3E6";
  ctx.font = "700 18px sans-serif";
  ctx.fillText(vista.contacto, 78, 56);
  ctx.fillStyle = "rgba(251,243,230,0.65)";
  ctx.font = "500 14px sans-serif";
  ctx.fillText(vista.subtitulo, 78, 78);

  // Burbuja entrante inicial
  ctx.font = "500 18px sans-serif";
  const lineas = partirLineas(ctx, vista.primerMensaje, 312);
  const altoBurbuja = Math.max(120, 46 + lineas.length * 28 + 26);
  ctx.fillStyle = "#2A231E";
  ctx.fillRect(20, 134, 344, altoBurbuja);
  ctx.fillStyle = "#FBF3E6";
  lineas.forEach((linea, idx) => {
    ctx.fillText(linea, 36, 170 + idx * 28);
  });

  ctx.fillStyle = "rgba(251,243,230,0.55)";
  ctx.font = "500 13px sans-serif";
  ctx.fillText(vista.hora, 296, 134 + altoBurbuja - 14);

  // Barra inferior discreta de chat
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
  animal: AnimalId;
  vistaPrevia: VistaPreviaTelefono;
  capasPantalla: RefObject<CapasPantalla>;
};

/**
 * Teléfono 3D (`mobil.glb`) sostenido por el personaje del escenario actual.
 * Muestra la vista previa en WebGL mientras nos acercamos (con oclusión real)
 * y activa `ChatTelefono` interactivo al completar el zoom hacia la pantalla.
 */
export default function Telefono3D({ escena, animal, vistaPrevia, capasPantalla }: Props) {
  const { scene } = useGLTF(MODELO_MOBIL, false);
  const grupo = useRef<THREE.Group>(null);
  const pantalla = useRef<THREE.Mesh>(null);
  const luzPantalla = useRef<THREE.PointLight>(null);
  const aroAlerta = useRef<THREE.Mesh>(null);
  const matAro = useRef<THREE.MeshBasicMaterial>(null);
  const colorLuz = useRef(new THREE.Color());

  const esSerpiente = animal === "serpiente";
  const cfg = esSerpiente ? TRANSFORM_TELEFONO.serpiente : TRANSFORM_TELEFONO.avispa;

  const { contacto, subtitulo, avatar, colorAcento, primerMensaje, hora } = vistaPrevia;
  const texturaPrevia = useMemo(
    () =>
      crearTexturaVistaPrevia({
        contacto,
        subtitulo,
        avatar,
        colorAcento,
        primerMensaje,
        hora,
      }),
    [contacto, subtitulo, avatar, colorAcento, primerMensaje, hora],
  );

  const modelo = useMemo(() => {
    const copia = scene.clone(true);
    copia.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const nombrePadre = obj.parent?.name ?? "";
      const matOriginal = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const nombreMat = matOriginal?.name ?? "";

      // Oculta caras coplanares en la tapa trasera de `mobil.glb` para evitar Z-fighting.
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
      const vaivenY = sinMovimiento ? 0 : Math.sin(t * 1.45) * 0.006;
      const giroX = cfg.rotacion[0] + (sinMovimiento ? 0 : Math.sin(t * 0.9) * 0.005);
      const giroY = cfg.rotacion[1] + (sinMovimiento ? 0 : Math.cos(t * 0.75) * 0.006);
      grupo.current.position.set(
        cfg.posicion[0] + vibracion,
        cfg.posicion[1] + vaivenY,
        cfg.posicion[2],
      );
      grupo.current.rotation.set(giroX, giroY, cfg.rotacion[2]);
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
        colorLuz.current.lerp(
          esSerpiente ? COLOR_LUZ_ALERTA_ROMANCE : COLOR_LUZ_ALERTA,
          alertaPulso * 0.85,
        );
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
    <group ref={grupo} position={cfg.posicion} rotation={cfg.rotacion}>
      <group scale={ESCALA_MOBIL}>
        <primitive object={modelo} position={CENTRO_MOBIL} />
      </group>
      {/* Pantalla 3D con textura de vista previa y ancla para `ChatTelefono`. */}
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
          color={cfg.colorAro}
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Luz de la pantalla proyectada hacia el rostro del personaje (+Z). */}
      <pointLight ref={luzPantalla} position={[0, 0.12, 0.45]} distance={3.8} decay={2} />
    </group>
  );
}

useGLTF.preload(MODELO_MOBIL, false);
