import type Core from "smooothy";

/** Lo que la escena 3D lee en cada cuadro. Vive en un ref: no provoca renders. */
export type EstadoCarrusel = {
  slider: Core | null;
  /** Índice abierto, o null si se ve el carrusel. */
  abierto: number | null;
  /** Posición del cursor, de -1 a 1. */
  cursor: { x: number; y: number };
  sinMovimiento: boolean;
};

export const estadoInicial = (): EstadoCarrusel => ({
  slider: null,
  abierto: null,
  cursor: { x: 0, y: 0 },
  sinMovimiento: false,
});
