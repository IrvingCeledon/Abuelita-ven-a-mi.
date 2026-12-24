"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GUION, tramo, type ConViaje } from "./guion";

/** El mensaje. Es el mismo engaño de la avispa, el primer animal del carrusel. */
const LINEAS = [
  "Hi grandma, it's me.",
  "I had an accident.",
  "I need money today.",
  "Don't tell mom.",
];
const TOTAL = LINEAS.join("").length;
const LETRAS_POR_SEGUNDO = 12;
/** El dibujo del texto, en pixeles. Si una línea nueva no cabe, baja `letra`. */
const ANCHO = 1024;
const ALTO = 800;
const TEXTO = { letra: 74, izquierda: 70, primeraLinea: 190, entreLineas: 145 };
const CURSOR = { separacion: 8, sube: 58, ancho: 36, alto: 70 };

/**
 * Pinta la pantalla: el texto sobre fondo oscuro y, con `uLleno`, todo de un color.
 *
 * ? Los puntitos solo aparecen de cerca. De lejos no caben en un pixel y harían manchas.
 */
const SOMBREADOR = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D uTexto;
    uniform vec3 uColor;
    uniform float uLleno;
    varying vec2 vUv;
    void main() {
      float letra = texture2D(uTexto, vUv).r;
      float orilla = 1.0 - 0.5 * smoothstep(0.2, 0.75, length(vUv - 0.5));
      vec3 color = uColor * (0.1 + letra * 1.1) * orilla;

      vec2 celda = vUv * vec2(150.0, 118.0);
      float detalle = 1.0 - smoothstep(0.15, 0.5, max(fwidth(celda.x), fwidth(celda.y)));
      vec2 q = abs(fract(celda) - 0.5) * 2.0;
      float puntito = (1.0 - smoothstep(0.55, 1.0, q.x)) * (1.0 - smoothstep(0.6, 1.0, q.y));
      color *= mix(1.0, 0.35 + puntito, detalle);

      gl_FragColor = vec4(mix(color, uColor, uLleno), 1.0);
      #include <colorspace_fragment>
    }`,
};

/** Dibuja las primeras `letras` del mensaje y pone el cursor donde va escribiendo. */
function escribir(lienzo: HTMLCanvasElement, letras: number) {
  const pincel = lienzo.getContext("2d");
  if (!pincel) return;
  pincel.fillStyle = "#000";
  pincel.fillRect(0, 0, ANCHO, ALTO);
  pincel.fillStyle = "#fff";
  pincel.font = `700 ${TEXTO.letra}px monospace`;
  let quedan = letras;
  for (const [i, linea] of LINEAS.entries()) {
    const visto = linea.slice(0, Math.max(0, quedan));
    const y = TEXTO.primeraLinea + i * TEXTO.entreLineas;
    pincel.fillText(visto, TEXTO.izquierda, y);
    const aqui = quedan >= 0 && (quedan < linea.length || i === LINEAS.length - 1);
    if (aqui) {
      const x = TEXTO.izquierda + pincel.measureText(visto).width + CURSOR.separacion;
      pincel.fillRect(x, y - CURSOR.sube, CURSOR.ancho, CURSOR.alto);
    }
    quedan -= linea.length;
    if (quedan < 0) break;
  }
}

/**
 * Cuántas letras ya deben verse. Escribe a su ritmo, desde que la cámara llega a la pantalla.
 *
 * - `ahora`: el reloj de la escena, en segundos.
 * - `inicio`: en qué segundo empezó, o `null` si aún no. Se borra al subir hasta arriba.
 *
 * ? Quien baja rápido no alcanza a leer: `porScroll` completa el mensaje antes de cruzar el vidrio.
 */
function contarLetras(avance: number, ahora: number, inicio: RefObject<number | null>) {
  if (avance < GUION.borrarMensaje) inicio.current = null;
  else if (avance > GUION.escribirMensaje) inicio.current ??= ahora;
  const porTiempo = inicio.current === null ? 0 : (ahora - inicio.current) * LETRAS_POR_SEGUNDO;
  const porScroll = tramo(avance, GUION.completarMensaje) * TOTAL;
  return Math.floor(THREE.MathUtils.clamp(Math.max(porTiempo, porScroll), 0, TOTAL));
}

/**
 * La pantalla de la compu: escribe el mensaje y, al acercarse, se llena de color.
 * Va dentro de `Escritorio.tsx`.
 *
 * ! Sus medidas son las de la pantalla de `Computer.glb`. Si cambias el modelo, cámbialas.
 */
export default function Pantalla({ viaje, color }: ConViaje & { color: string }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const escritas = useRef(-1);
  const inicio = useRef<number | null>(null);
  const textura = useMemo(() => {
    const lienzo = document.createElement("canvas");
    lienzo.width = ANCHO;
    lienzo.height = ALTO;
    const nueva = new THREE.CanvasTexture(lienzo);
    nueva.anisotropy = 8;
    return nueva;
  }, []);
  useEffect(() => () => textura.dispose(), [textura]);
  const uniforms = useMemo(
    () => ({
      uTexto: { value: textura },
      uColor: { value: new THREE.Color(color) },
      uLleno: { value: 0 },
    }),
    [textura, color],
  );

  /** Solo vuelve a dibujar el texto cuando hay una letra nueva. */
  useFrame(({ clock }) => {
    if (!material.current) return;
    const { avance, sinMovimiento } = viaje.current;
    const { uTexto, uLleno } = material.current.uniforms;
    uLleno.value = tramo(avance, GUION.llenarPantalla);

    const letras = sinMovimiento ? TOTAL : contarLetras(avance, clock.elapsedTime, inicio);
    if (letras === escritas.current) return;
    escritas.current = letras;
    escribir(uTexto.value.image, letras);
    uTexto.value.needsUpdate = true;
  });

  return (
    <mesh position={[-0.001, 0.0514, 0.0186]} rotation-x={-0.137}>
      <planeGeometry args={[0.0374, 0.0296]} />
      <shaderMaterial ref={material} args={[SOMBREADOR]} uniforms={uniforms} />
    </mesh>
  );
}
