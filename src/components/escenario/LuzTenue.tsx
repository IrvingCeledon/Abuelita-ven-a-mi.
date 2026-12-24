"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const CIELO = 0.13;
const FRENTE = 0.5;
const ATRAS = 1.3;

/**
 * La luz general del cuarto: dibuja a los animales en penumbra. `fuerza` la baja o la sube.
 *
 * ? Las dos direccionales van casi horizontales para que marquen solo la orilla del animal.
 */
export default function LuzTenue({ fuerza }: { fuerza?: RefObject<number> }) {
  const cielo = useRef<THREE.HemisphereLight>(null);
  const frente = useRef<THREE.DirectionalLight>(null);
  const atras = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    if (!fuerza || !cielo.current || !frente.current || !atras.current) return;
    cielo.current.intensity = CIELO * fuerza.current;
    frente.current.intensity = FRENTE * fuerza.current;
    atras.current.intensity = ATRAS * fuerza.current;
  });

  return (
    <>
      <hemisphereLight ref={cielo} args={["#FFF3DC", "#3A2E26", CIELO]} />
      <directionalLight ref={frente} position={[-4, 1, 10]} intensity={FRENTE} color="#FFE9C9" />
      <directionalLight ref={atras} position={[0, 1.2, -10]} intensity={ATRAS} color="#FFE9C9" />
    </>
  );
}
