import * as THREE from "three";
import { GUION, tramo } from "./guion";

/**
 * A qué distancia del museo está el escritorio.
 *
 * ? Está detrás de la cámara del carrusel: así nunca se ven los dos cuartos a la vez.
 */
export const ESCRITORIO = 100;

type Punto = [lado: number, altura: number, fondo: number];

/**
 * Por dónde pasa la cámara y hacia dónde mira. Se mide desde la compu, que está en el centro:
 *   lado:   + es a la mano derecha del estafador
 *   altura: + es arriba
 *   fondo:  - es de frente a él, + es a su espalda
 * Son números de prueba y error: cambia uno, guarda y mira.
 */
const PARADAS: { nombre: string; camara: Punto; mira: Punto }[] = [
  { nombre: "de frente", camara: [1.4, 3.3, -8.2], mira: [2, 2.75, 1.2] },
  { nombre: "rodeando", camara: [6.2, 3.5, -4.6], mira: [0.4, 2.6, 1.1] },
  { nombre: "de lado", camara: [7, 3.9, 2.2], mira: [0, 2.5, 0.9] },
  { nombre: "hombro", camara: [3.7, 3.9, 4.6], mira: [0, 2.5, 0.3] },
  { nombre: "acercándose", camara: [1.5, 3.05, 2.2], mira: [0, 2.48, 0.3] },
  { nombre: "vidrio", camara: [0, 2.53, 0.62], mira: [0, 2.47, 0.3] },
];

/**
 * Qué parte del camino, de 0 a 1, queda en el hombro. Ahí la cámara descansa para poder leer.
 *
 * ! Busca la parada llamada "hombro": si le cambias el nombre, cámbialo aquí también.
 */
const HOMBRO = PARADAS.findIndex(({ nombre }) => nombre === "hombro") / (PARADAS.length - 1);
/** Más de 1: arranca lento y llega rápido, para que se sienta que cruza el vidrio. */
const ACELERACION = 1.7;

/** Une los puntos con una curva suave. */
const curva = (puntos: Punto[]) =>
  new THREE.CatmullRomCurve3(puntos.map((punto) => new THREE.Vector3(...punto)));
const CAMINO = curva(PARADAS.map(({ camara }) => camara));
const MIRADA = curva(PARADAS.map(({ mira }) => mira));

const objetivo = new THREE.Vector3();

/**
 * Pone la cámara donde le toca según el guion. La llama `EscenaPortada.tsx` en cada cuadro.
 *
 * Son dos viajes: primero {@link GUION}.rodear, hasta el hombro, y luego .acercarse, hasta el vidrio.
 */
export function moverCamara(camara: THREE.Camera, avance: number) {
  const alHombro = tramo(avance, GUION.rodear);
  const [empieza, termina] = GUION.acercarse;
  const alVidrio =
    THREE.MathUtils.clamp((avance - empieza) / (termina - empieza), 0, 1) ** ACELERACION;
  const recorrido = alHombro * HOMBRO + alVidrio * (1 - HOMBRO);

  CAMINO.getPoint(recorrido, camara.position);
  MIRADA.getPoint(recorrido, objetivo);
  camara.position.z += ESCRITORIO;
  objetivo.z += ESCRITORIO;
  camara.lookAt(objetivo);
}
