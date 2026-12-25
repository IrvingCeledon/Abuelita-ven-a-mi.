import type { RefObject } from "react";
import type Core from "smooothy";
import { ANIMALES } from "@/datos/animales";

/** Lo que la escena 3D lee en cada cuadro. Vive en un ref: no provoca renders. */
export type EstadoCarrusel = {
  slider: Core | null;
  /** Índice abierto, o null si se ve el carrusel. */
  abierto: number | null;
  /** Posición horizontal del cursor, de -1 a 1. */
  cursor: number;
  sinMovimiento: boolean;
};

/**
 * Qué tan rápido se abre y se cierra un animal.
 *
 * ? La usan `AnimalEnFila` y `EscenaCarrusel`, porque el animal y su luz tienen que moverse juntos.
 */
export const RAPIDEZ_ABRIR = 5;

/** Cómo va la llegada desde la portada. La portada lo cambia en cada cuadro. */
export type Entrada = {
  /**
   * `false` hasta que la portada pone la cámara en su lugar.
   *
   * ! La portada se descarga aparte. Sin esto, al cargar la página se alcanza a ver la avispa.
   */
  camaraLista: boolean;
  /** `false` mientras la cámara sigue en el cuarto del estafador. */
  adentro: boolean;
  /** 0 el primer animal está al fondo, 1 ya llegó a su lugar. */
  llega: number;
  /** 0 el color llena la pantalla, 1 ya es un círculo. */
  cierre: number;
};
export type ConEntrada = { entrada: RefObject<Entrada> };

/** Sin portada, el carrusel empieza listo. */
export const ENTRADA_LISTA: RefObject<Entrada> = {
  current: { camaraLista: true, adentro: true, llega: 1, cierre: 1 },
};

export type ConEstado = { estado: RefObject<EstadoCarrusel> };

/** Nada abierto y el cursor al centro. */
export const estadoInicial = (): EstadoCarrusel => ({
  slider: null,
  abierto: null,
  cursor: 0,
  sinMovimiento: false,
});

/** El carrusel da vueltas sin fin: convierte su posición en el índice de un animal. */
export function indiceEn(posicion: number) {
  const n = ANIMALES.length;
  return ((Math.round(-posicion) % n) + n) % n;
}
