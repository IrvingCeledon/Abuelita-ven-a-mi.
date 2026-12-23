"use client";

import { Suspense, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import Foco from "@/components/escenario/Foco";
import Lienzo from "@/components/escenario/Lienzo";
import { luzInicial, type ConLuz, type EstadoLuz } from "@/components/escenario/luz";
import { suavizar } from "@/components/escenario/medidas";
import { ANIMALES } from "@/datos/animales";
import { indiceEn, type ConEstado, type EstadoCarrusel } from "./estado";
import Pieza, { ladoAbierto } from "./Pieza";

export default function Escena({ estado }: ConEstado) {
  const luz = useRef(luzInicial(ANIMALES[0].color));
  return (
    <Lienzo>
      <Director estado={estado} luz={luz} />
      <Foco luz={luz} />
      {ANIMALES.map((animal, indice) => (
        <Suspense key={animal.id} fallback={null}>
          <Pieza animal={animal} indice={indice} estado={estado} />
        </Suspense>
      ))}
    </Lienzo>
  );
}

/** Corre antes que todo lo demás (-1): avanza el carrusel y le dice a la luz qué hacer. */
function Director({ estado, luz }: ConEstado & ConLuz) {
  useFrame(({ viewport }, delta) => {
    estado.current.slider?.update();
    dirigirLuz(luz.current, estado.current, viewport.width, delta);
  }, -1);
  return null;
}

function dirigirLuz(luz: EstadoLuz, estado: EstadoCarrusel, ancho: number, delta: number) {
  const { slider, abierto, sinMovimiento } = estado;
  const posicion = slider?.current ?? 0;
  const lejos = Math.abs(posicion - Math.round(posicion));
  // Entre un animal y otro la luz se cierra; al centrarse, se abre con su color.
  const meta = sinMovimiento ? 1 : 1 - THREE.MathUtils.smoothstep(lejos, 0.05, 0.42);
  luz.prendido = suavizar(luz.prendido, meta, 12, delta, sinMovimiento);
  luz.apertura = suavizar(luz.apertura, abierto === null ? 0 : 1, 5, delta, sinMovimiento);
  luz.color.set(ANIMALES[abierto ?? indiceEn(posicion)].color);
  luz.x = ladoAbierto(ancho, luz.apertura);
}

ANIMALES.forEach(({ modelo }) => useGLTF.preload(modelo, false));
