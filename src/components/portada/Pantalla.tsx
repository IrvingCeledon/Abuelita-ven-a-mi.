"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GUION, tramo, type ConViaje } from "./guion";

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

      // Los puntitos de la pantalla: solo existen de cerca, cuando ya caben en un pixel.
      vec2 celda = vUv * vec2(150.0, 118.0);
      float detalle = 1.0 - smoothstep(0.15, 0.5, max(fwidth(celda.x), fwidth(celda.y)));
      vec2 q = abs(fract(celda) - 0.5) * 2.0;
      float puntito = (1.0 - smoothstep(0.55, 1.0, q.x)) * (1.0 - smoothstep(0.6, 1.0, q.y));
      color *= mix(1.0, 0.35 + puntito, detalle);

      gl_FragColor = vec4(mix(color, uColor, uLleno), 1.0);
      #include <colorspace_fragment>
    }`,
};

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
    // El cursor va en la línea que se está escribiendo.
    const aqui = quedan >= 0 && (quedan < linea.length || i === LINEAS.length - 1);
    if (aqui) {
      const x = TEXTO.izquierda + pincel.measureText(visto).width + CURSOR.separacion;
      pincel.fillRect(x, y - CURSOR.sube, CURSOR.ancho, CURSOR.alto);
    }
    quedan -= linea.length;
    if (quedan < 0) break;
  }
}

/** La pantalla de la compu: escribe el mensaje y, al acercarse, se llena de color. */
export default function Pantalla({ viaje, color }: ConViaje & { color: string }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const escritas = useRef(-1);
  /** En qué segundo empezó a escribir, o null si la pantalla aún no se ve. */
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

  useFrame(({ clock }) => {
    if (!material.current) return;
    const { avance, sinMovimiento } = viaje.current;
    const { uTexto, uLleno } = material.current.uniforms;
    uLleno.value = tramo(avance, GUION.llenarPantalla);

    // Empieza cuando la cámara ya ve la pantalla. Si se regresa al inicio, vuelve a empezar.
    if (avance < GUION.borrarMensaje) inicio.current = null;
    else if (avance > GUION.escribirMensaje) inicio.current ??= clock.elapsedTime;
    const porTiempo =
      inicio.current === null ? 0 : (clock.elapsedTime - inicio.current) * LETRAS_POR_SEGUNDO;
    // Si alguien baja rápido, se completa antes de cruzar el vidrio.
    const porScroll = tramo(avance, GUION.completarMensaje) * TOTAL;
    const letras = sinMovimiento
      ? TOTAL
      : Math.floor(THREE.MathUtils.clamp(Math.max(porTiempo, porScroll), 0, TOTAL));
    if (letras === escritas.current) return;
    escritas.current = letras;
    escribir(uTexto.value.image, letras);
    uTexto.value.needsUpdate = true;
  });

  // Medidas de la pantalla dentro de `Computer.glb`.
  return (
    <mesh position={[-0.001, 0.0514, 0.0186]} rotation-x={-0.137}>
      <planeGeometry args={[0.0374, 0.0296]} />
      <shaderMaterial ref={material} args={[SOMBREADOR]} uniforms={uniforms} />
    </mesh>
  );
}
