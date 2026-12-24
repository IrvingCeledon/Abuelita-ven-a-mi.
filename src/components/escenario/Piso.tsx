"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { circuloDe, type ConLuz } from "./luz";
import { DISCO, NEGRO, PISO, vistaDe } from "./medidas";

/** Qué tan oscura es la sombra del animal: 0 no se ve, 1 es negra. */
const SOMBRA = 0.5;
const ACOSTADO = -Math.PI / 2;

/**
 * Pinta el piso sumando tres luces:
 * 1. `charco`: el círculo del foco, debajo del animal.
 * 2. `resplandor`: la luz que se riega alrededor.
 * 3. `reflejo`: el círculo de la pared visto en el piso. Rebota la mirada y busca en qué punto
 *    de la pared cae; mientras más lejos, más borroso y débil.
 *
 * `uDisco` es el círculo de la pared: x, y y radio.
 *
 * ? El `grano` es un ruido casi invisible: sin él, el degradado se ve en franjas.
 */
const SOMBREADOR = {
  vertexShader: /* glsl */ `
    varying vec3 vMundo;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vMundo = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform vec3 uNegro;
    uniform vec3 uDisco;
    uniform float uPared;
    uniform float uPrendido;
    uniform float uApertura;
    varying vec3 vMundo;
    void main() {
      float d = length((vMundo.xz - vec2(uDisco.x, -0.5)) / vec2(4.1, 4.4));
      float charco = 1.0 - smoothstep(0.55, 1.0, d);
      float resplandor = exp(-d * d * 0.55);

      vec3 mirada = vMundo - cameraPosition;
      float t = (uPared - vMundo.z) / mirada.z;
      vec2 enPared = vec2(vMundo.x + mirada.x * t, vMundo.y - mirada.y * t);
      float r = length(enPared - uDisco.xy) / max(uDisco.z, 0.001);
      float lejos = max(vMundo.z - uPared, 0.0);
      float borroso = 0.1 + lejos * 0.03;
      float reflejo = (1.0 - smoothstep(0.9 - borroso, 0.9 + borroso, r)) * exp(-lejos * 0.16);

      float luz = (charco * 0.62 + resplandor * 0.07 + reflejo * 0.5 * (1.0 - charco * 0.6)) * uPrendido;
      float grano = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      vec3 piso = uNegro + uColor * luz;
      gl_FragColor = vec4(mix(piso, uColor, uApertura), 1.0);
      #include <colorspace_fragment>
      gl_FragColor.rgb += grano / 255.0 * (1.0 - uApertura);
    }`,
};

/**
 * Piso oscuro y pulido. No tiene color propio: solo se ve por la luz que le llega.
 *
 * Son dos capas: el piso pintado, y encima una invisible que solo recibe la sombra.
 */
export default function Piso({ luz }: ConLuz) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const sombra = useRef<THREE.ShadowMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color() },
      uNegro: { value: NEGRO },
      uDisco: { value: new THREE.Vector3() },
      uPared: { value: DISCO.z },
      uPrendido: { value: 0 },
      uApertura: { value: 0 },
    }),
    [],
  );

  useFrame(({ size }) => {
    if (!material.current || !sombra.current) return;
    const { color, prendido, apertura } = luz.current;
    const { x, y, escala } = circuloDe(luz.current, vistaDe(size).width);
    const { uColor, uDisco, uPrendido, uApertura } = material.current.uniforms;
    uColor.value.copy(color);
    uDisco.value.set(x, y, DISCO.radio * escala);
    uPrendido.value = prendido;
    uApertura.value = apertura;
    sombra.current.opacity = THREE.MathUtils.lerp(SOMBRA * prendido, 0.14, apertura);
  });

  return (
    <>
      <mesh rotation-x={ACOSTADO} position={[0, PISO, 0]}>
        <planeGeometry args={[90, 40]} />
        <shaderMaterial ref={material} args={[SOMBREADOR]} uniforms={uniforms} />
      </mesh>
      <mesh rotation-x={ACOSTADO} position={[0, PISO + 0.01, 0.5]} receiveShadow renderOrder={1}>
        <planeGeometry args={[30, 15]} />
        <shadowMaterial ref={sombra} color={NEGRO} opacity={0} fog={false} />
      </mesh>
    </>
  );
}
