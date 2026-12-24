"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ConLuz } from "./luz";

/** Pinta el rayo más fuerte arriba y al centro, y se desvanece hacia abajo y a los lados. */
const SOMBREADOR = {
  vertexShader: /* glsl */ `
    varying float vAltura;
    varying vec3 vNormal;
    varying vec3 vVista;
    void main() {
      vAltura = uv.y;
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vVista = normalize(-p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uFuerza;
    uniform vec3 uColor;
    varying float vAltura;
    varying vec3 vNormal;
    varying vec3 vVista;
    void main() {
      float borde = pow(abs(dot(normalize(vNormal), normalize(vVista))), 1.8);
      float caida = mix(0.12, 1.0, pow(vAltura, 1.4));
      gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.92, 0.76), 0.35), borde * caida * uFuerza);
    }`,
};

/** El rayo de luz que se ve bajar desde el techo. */
export default function Rayo({ luz }: ConLuz) {
  const cono = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uFuerza: { value: 0 }, uColor: { value: new THREE.Color() } }),
    [],
  );

  useFrame(() => {
    if (!cono.current || !material.current) return;
    const { color, prendido, apertura } = luz.current;
    cono.current.visible = apertura < 0.98;
    material.current.uniforms.uFuerza.value = 0.2 * prendido * (1 - apertura);
    material.current.uniforms.uColor.value.copy(color);
  });

  return (
    <mesh ref={cono} position={[0, 2.1, 0]} renderOrder={2}>
      <cylinderGeometry args={[0.7, 2.9, 10, 64, 1, true]} />
      <shaderMaterial
        ref={material}
        args={[SOMBREADOR]}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
