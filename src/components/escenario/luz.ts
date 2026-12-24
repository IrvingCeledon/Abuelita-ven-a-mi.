import type { RefObject } from "react";
import * as THREE from "three";
import { DISCO } from "./medidas";

/** Lo que la luz necesita saber. Cambia en cada cuadro, por eso vive en un ref y no en useState. */
export type EstadoLuz = {
  color: THREE.Color;
  /** 0 apagada, 1 prendida. */
  prendido: number;
  /** 0 cuarto oscuro, 1 el color llena toda la pantalla. */
  apertura: number;
  /** A qué lado apunta. 0 es el centro. */
  x: number;
};

export type ConLuz = { luz: RefObject<EstadoLuz> };

/** La luz apagada y al centro, del color que se pida. */
export const luzInicial = (color: string): EstadoLuz => ({
  color: new THREE.Color(color),
  prendido: 0,
  apertura: 0,
  x: 0,
});

/** Dónde está el círculo de la pared y qué tan grande. Lo usan la pared y su reflejo en el piso. */
export function circuloDe({ prendido, apertura, x }: EstadoLuz, ancho: number) {
  const lleno = (ancho / DISCO.radio) * 1.8;
  return {
    x,
    y: DISCO.y * (1 - apertura),
    escala: Math.max(0.001, prendido * THREE.MathUtils.lerp(1, lleno, apertura)),
  };
}
