"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import Animal3D, { controlInicial } from "@/components/escenario/Animal3D";
import { ANIMALES } from "@/datos/animales";

const ARANA = ANIMALES.find(({ id }) => id === "arana")!;

/** Pinta el círculo de luz de la pared, con la orilla desvanecida. */
const LUZ_PARED = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      float d = length(vUv - 0.5) * 2.0;
      gl_FragColor = vec4(uColor * mix(0.5, 0.16, d), 1.0 - smoothstep(0.72, 1.0, d));
      #include <colorspace_fragment>
    }`,
};

/**
 * La sombra gigante detrás del estafador.
 *
 * ? No es una sombra de verdad: es la araña en negro y aplastada contra la pared.
 */
export default function SombraDeArana({ color }: { color: string }) {
  const control = useRef({ ...controlInicial(), brillo: 0, ritmo: 0.6, sombra: false });
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) } }), [color]);
  return (
    <group position={[-0.6, 3.4, 8]} rotation-y={Math.PI}>
      <mesh>
        <circleGeometry args={[4.6, 64]} />
        <shaderMaterial args={[LUZ_PARED]} uniforms={uniforms} transparent depthWrite={false} />
      </mesh>
      <group position={[0, -2, 0.3]} scale={[1.5, 1.5, 0.03]}>
        <Animal3D animal={ARANA} control={control} />
      </group>
    </group>
  );
}
