"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ConLuz } from "./luz";

const COLOR = "#FFEFD0";
/** Baja con el rayo visible y pone la única sombra, en el piso, debajo del animal. */
const ARRIBA = { y: 11, z: 3 };
/** Ilumina al animal desde la izquierda, sin hacer sombra. */
const FRENTE = { x: -2, y: 0.5, z: 8 };
const { lerp } = THREE.MathUtils;

/** Hace que una lámpara mire a un punto del cuarto. */
function apuntar(lampara: THREE.SpotLight, x: number, y: number) {
  lampara.target.position.set(x, y, 0);
  lampara.target.updateMatrixWorld();
}

/**
 * Las dos lámparas que siguen al animal del centro: una arriba, con sombra, y otra de frente.
 * Leen {@link ConLuz} en cada cuadro. Van dentro de `Foco.tsx`.
 */
export default function Lamparas({ luz }: ConLuz) {
  const arriba = useRef<THREE.SpotLight>(null);
  const frente = useRef<THREE.SpotLight>(null);

  useFrame(() => {
    if (!arriba.current || !frente.current) return;
    const { prendido, apertura, x } = luz.current;

    arriba.current.position.x = x;
    arriba.current.intensity = lerp(0.5, 3.4, prendido);
    arriba.current.angle = lerp(0.27, 0.62, apertura);
    apuntar(arriba.current, x, -1);

    frente.current.position.x = x + FRENTE.x;
    frente.current.intensity = 0.8 * prendido;
    apuntar(frente.current, x, 0.3);
  });

  return (
    <>
      <spotLight
        ref={arriba}
        position={[0, ARRIBA.y, ARRIBA.z]}
        color={COLOR}
        penumbra={0.5}
        decay={0}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-radius={14}
        shadow-blurSamples={16}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-camera-near={2}
        shadow-camera-far={26}
      />
      <spotLight
        ref={frente}
        position={[FRENTE.x, FRENTE.y, FRENTE.z]}
        color={COLOR}
        angle={0.5}
        penumbra={0.4}
        decay={0}
      />
    </>
  );
}
