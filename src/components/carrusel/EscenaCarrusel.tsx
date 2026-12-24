"use client";

import { Suspense, useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import Foco from "@/components/escenario/Foco";
import Lienzo from "@/components/escenario/Lienzo";
import { luzInicial, type ConLuz, type EstadoLuz } from "@/components/escenario/luz";
import { ORDEN, suavizar, vistaDe } from "@/components/escenario/medidas";
import { ANIMALES } from "@/datos/animales";
import {
  indiceEn,
  RAPIDEZ_ABRIR,
  type ConEntrada,
  type ConEstado,
  type Entrada,
  type EstadoCarrusel,
} from "./estado";
import AnimalEnFila, { ladoAbierto } from "./AnimalEnFila";

/** Luz tenue en el cuarto del estafador: ahí casi todo lo alumbra su pantalla. */
const TENUE_PORTADA = 0.16;
/** Qué tan rápido prende y apaga el foco al cambiar de animal. */
const RAPIDEZ_FOCO = 12;

/**
 * Todo lo 3D del carrusel: la luz ({@link Foco}) y los cinco animales ({@link AnimalEnFila}).
 *
 * ? La portada mete aquí su 3D, como `children`. Así las dos son una sola escena y no hay corte.
 */
export default function EscenaCarrusel({
  estado,
  entrada,
  children,
}: ConEstado & ConEntrada & { children?: ReactNode }) {
  const luzTenue = useRef(1);
  const luz = useRef(luzInicial(ANIMALES[0].color));
  return (
    <Lienzo luzTenue={luzTenue}>
      {children}
      <Director estado={estado} entrada={entrada} luz={luz} luzTenue={luzTenue} />
      <Foco luz={luz} />
      {ANIMALES.map((animal, indice) => (
        <Suspense key={animal.id} fallback={null}>
          <AnimalEnFila animal={animal} indice={indice} estado={estado} entrada={entrada} />
        </Suspense>
      ))}
    </Lienzo>
  );
}

/**
 * Avanza el carrusel y le dice a la luz qué hacer, en cada cuadro.
 * Mientras se llega de la portada, manda {@link luzDeEntrada} en lugar de {@link dirigirLuz}.
 *
 * ! Corre antes que los animales y la luz. Ver {@link ORDEN}.
 */
function Director({
  estado,
  entrada,
  luz,
  luzTenue,
}: ConEstado & ConEntrada & ConLuz & { luzTenue: RefObject<number> }) {
  useFrame(({ size }, delta) => {
    estado.current.slider?.update();
    dirigirLuz(luz.current, estado.current, vistaDe(size).width, delta);
    if (entrada.current.cierre < 1) luzDeEntrada(luz.current, entrada.current);
    atenuar(luzTenue, entrada.current.adentro);
  }, ORDEN.carrusel);
  return null;
}

/** La luz al venir de la portada: empieza llenando la pantalla y se encoge hasta ser un círculo. */
function luzDeEntrada(luz: EstadoLuz, { adentro, cierre }: Entrada) {
  luz.prendido = adentro ? 1 : 0;
  luz.apertura = adentro ? 1 - cierre : 0;
  luz.x = 0;
}

/** Baja la luz general en el cuarto del estafador y la regresa en el museo. */
function atenuar(tenue: RefObject<number>, adentro: boolean) {
  tenue.current = adentro ? 1 : TENUE_PORTADA;
}

/**
 * La luz del carrusel. Entre un animal y otro se apaga; al centrarse, se prende con su color.
 * Si hay uno abierto, crece hasta llenar la pantalla y se va a la izquierda con él.
 */
function dirigirLuz(luz: EstadoLuz, estado: EstadoCarrusel, ancho: number, delta: number) {
  const { slider, abierto, sinMovimiento } = estado;
  const posicion = slider?.current ?? 0;
  const lejos = Math.abs(posicion - Math.round(posicion));
  const meta = sinMovimiento ? 1 : 1 - THREE.MathUtils.smoothstep(lejos, 0.05, 0.42);
  luz.prendido = suavizar(luz.prendido, meta, RAPIDEZ_FOCO, delta, sinMovimiento);
  luz.apertura = suavizar(
    luz.apertura,
    abierto === null ? 0 : 1,
    RAPIDEZ_ABRIR,
    delta,
    sinMovimiento,
  );
  luz.color.set(ANIMALES[abierto ?? indiceEn(posicion)].color);
  luz.x = ladoAbierto(ancho, luz.apertura);
}

ANIMALES.forEach(({ modelo }) => useGLTF.preload(modelo, false));
