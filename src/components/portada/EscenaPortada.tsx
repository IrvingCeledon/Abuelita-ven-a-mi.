"use client";

import { Suspense, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ConEntrada, Entrada } from "@/components/carrusel/estado";
import { CAMARA, ORDEN, suavizar } from "@/components/escenario/medidas";
import { ANIMALES } from "@/datos/animales";
import Escritorio from "./Escritorio";
import Vidrio from "./Vidrio";
import { moverCamara } from "./camara";
import { enFotos, GUION, tramo, type ConViaje, type Viaje } from "./guion";

/** La pantalla de la compu es del color del primer animal: por eso no se nota el cambio. */
const COLOR = ANIMALES[0].color;

type Props = ConViaje &
  ConEntrada & { seccion: RefObject<HTMLElement | null>; sinMovimiento: boolean };

/** Lo que la portada agrega a la escena del carrusel. Es una sola escena para los dos. */
export default function EscenaPortada(props: Props) {
  return (
    <>
      <Director {...props} />
      <Suspense fallback={null}>
        <Escritorio viaje={props.viaje} color={COLOR} />
      </Suspense>
      <Vidrio viaje={props.viaje} color={COLOR} />
    </>
  );
}

/** Qué tan rápido alcanza la escena al scroll. Más alto es más pegado; más bajo, más suave. */
const RAPIDEZ = 7;

function avanzar(viaje: Viaje, scroll: number, delta: number, sinMovimiento: boolean) {
  const primeraVez = viaje.avance < 0;
  viaje.sinMovimiento = sinMovimiento;
  viaje.avance = suavizar(
    viaje.avance,
    sinMovimiento ? enFotos(scroll) : scroll,
    RAPIDEZ,
    delta,
    sinMovimiento || primeraVez,
  );
}

function avisar(entrada: Entrada, avance: number) {
  entrada.adentro = avance >= GUION.cruce;
  entrada.llega = tramo(avance, GUION.llegaAnimal);
  entrada.cierre = tramo(avance, GUION.cerrarCirculo);
}

/** Corre antes que todo: lee el scroll, mueve la cámara y le avisa al carrusel. */
function Director({ seccion, sinMovimiento, viaje, entrada }: Props) {
  useFrame(({ camera }, delta) => {
    if (!seccion.current) return;
    const { top, height } = seccion.current.getBoundingClientRect();
    const scroll = THREE.MathUtils.clamp(-top / (height - window.innerHeight), 0, 1);
    avanzar(viaje.current, scroll, delta, sinMovimiento);
    avisar(entrada.current, viaje.current.avance);
    if (entrada.current.adentro) {
      camera.position.set(0, 0, CAMARA);
      camera.lookAt(0, 0, 0);
    } else moverCamara(camera, viaje.current.avance);
  }, ORDEN.portada);
  return null;
}
