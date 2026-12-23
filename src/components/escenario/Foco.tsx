"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Circulo from "./Circulo";
import Lamparas from "./Lamparas";
import type { ConLuz } from "./luz";
import { NEGRO } from "./medidas";
import Piso from "./Piso";
import Rayo from "./Rayo";

/** Toda la luz del cuarto. Cada parte es un bloque aparte y todas leen el mismo ref. */
export default function Foco({ luz }: ConLuz) {
  return (
    <>
      <Fondo luz={luz} />
      <Lamparas luz={luz} />
      <Circulo luz={luz} />
      <Rayo luz={luz} />
      <Piso luz={luz} />
    </>
  );
}

/** El aire del cuarto: negro, y del color del animal al abrirlo. */
function Fondo({ luz }: ConLuz) {
  const fondo = useRef<THREE.Color>(null);
  const niebla = useRef<THREE.Fog>(null);

  useFrame(() => {
    const { color, apertura } = luz.current;
    fondo.current?.copy(NEGRO).lerp(color, apertura);
    niebla.current?.color.copy(NEGRO).lerp(color, apertura);
  });

  return (
    <>
      <color ref={fondo} attach="background" args={[NEGRO]} />
      <fog ref={niebla} attach="fog" args={[NEGRO, 20, 31]} />
    </>
  );
}
