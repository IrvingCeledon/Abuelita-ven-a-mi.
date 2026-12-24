"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { circuloDe, type ConLuz } from "./luz";
import { DISCO, vistaDe } from "./medidas";

/** Pinta luz de teatro: centro más vivo y orilla que se desvanece. Al abrirse, color parejo. */
const SOMBREADOR = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uApertura;
    varying vec2 vUv;
    void main() {
      float d = length(vUv - 0.5) * 2.0;
      float orilla = 1.0 - smoothstep(0.8, 0.98, d);
      float centro = 1.0 - smoothstep(0.0, 0.95, d);
      vec3 vivo = mix(uColor * 0.62, mix(uColor, vec3(1.0, 0.95, 0.84), 0.1), centro);
      gl_FragColor = vec4(mix(vivo, uColor, uApertura), orilla);
      #include <colorspace_fragment>
    }`,
};

/** El círculo de color en la pared. Al abrir un animal crece hasta llenar la pantalla. */
export default function Circulo({ luz }: ConLuz) {
  const disco = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color() }, uApertura: { value: 0 } }),
    [],
  );

  useFrame(({ size }) => {
    if (!disco.current || !material.current) return;
    const { x, y, escala } = circuloDe(luz.current, vistaDe(size).width);
    disco.current.position.set(x, y, DISCO.z);
    disco.current.scale.setScalar(escala);
    disco.current.visible = luz.current.prendido > 0.06;
    material.current.uniforms.uColor.value.copy(luz.current.color);
    material.current.uniforms.uApertura.value = luz.current.apertura;
  });

  return (
    <mesh ref={disco}>
      <planeGeometry args={[DISCO.radio * 2, DISCO.radio * 2]} />
      <shaderMaterial
        ref={material}
        args={[SOMBREADOR]}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
