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

/**
 * El color de la pantalla de la compu.
 *
 * ! Tiene que ser el del primer animal: por eso no se nota el salto de un cuarto al otro.
 */
const COLOR = ANIMALES[0].color;

type Props = ConViaje &
  ConEntrada & { seccion: RefObject<HTMLElement | null>; sinMovimiento: boolean };

/**
 * Lo que la portada agrega a la escena del carrusel: el cuarto del estafador ({@link Escritorio}),
 * el efecto de cruzar la pantalla ({@link Vidrio}) y quien mueve la cámara ({@link Director}).
 */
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

/** Lleva el guion hacia donde va el scroll, con suavidad. La primera vez llega directo. */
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

/** Le dice al carrusel si ya entramos al museo y cómo va su llegada. */
function avisar(entrada: Entrada, avance: number) {
  entrada.camaraLista = true;
  entrada.adentro = avance >= GUION.cruce;
  entrada.llega = tramo(avance, GUION.llegaAnimal);
  entrada.cierre = tramo(avance, GUION.cerrarCirculo);
}

/**
 * En cada cuadro lee el scroll, le avisa al carrusel y mueve la cámara ({@link moverCamara}).
 * Ya en el museo, la cámara se queda quieta en su lugar.
 *
 * ! Corre antes que todo lo demás. Ver {@link ORDEN}.
 */
function Director({ seccion, sinMovimiento, viaje, entrada }: Props) {
  useFrame(({ camera }, delta) => {
    // Keep the camera and carousel pinned inside the museum while an animal/trap is open.
    if (viaje.current.bloqueado) {
      avisar(entrada.current, 1);
      camera.position.set(0, 0, CAMARA);
      camera.lookAt(0, 0, 0);
      return;
    }
    if (!seccion.current) return;
    const { top, height } = seccion.current.getBoundingClientRect();
    const recorrido = height - window.innerHeight;
    const scroll = recorrido > 0 ? THREE.MathUtils.clamp(-top / recorrido, 0, 1) : 1;
    avanzar(viaje.current, scroll, delta, sinMovimiento);
    avisar(entrada.current, viaje.current.avance);
    if (entrada.current.adentro) {
      camera.position.set(0, 0, CAMARA);
      camera.lookAt(0, 0, 0);
    } else moverCamara(camera, viaje.current.avance);
  }, ORDEN.portada);
  return null;
}
