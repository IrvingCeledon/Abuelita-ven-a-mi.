"use client";

import { Suspense, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ConEntrada, Entrada } from "@/components/carrusel/estado";
import { CAMARA, suavizar } from "@/components/escenario/medidas";
import { ANIMALES } from "@/datos/animales";
import Escritorio from "./Escritorio";
import Vidrio from "./Vidrio";
import { GUION, moverCamara, tramo, type ConViaje, type Viaje } from "./viaje";

/** La pantalla de la compu es del color del primer animal: por eso no se nota el cambio. */
const COLOR = ANIMALES[0].color;

type Props = ConViaje &
  ConEntrada & { seccion: RefObject<HTMLElement | null>; sinMovimiento: boolean };

/** Lo que la portada agrega a la escena del carrusel. Es una sola escena para los dos. */
export default function Escena(props: Props) {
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

/** Sin movimiento no hay viaje: solo tres fotos fijas que cambian al bajar. */
const enFotos = (p: number) => (p < 0.3 ? 0 : p < 0.7 ? 0.48 : 1);

function avanzar(viaje: Viaje, avance: number, delta: number, sinMovimiento: boolean) {
  const primeraVez = viaje.p < 0;
  viaje.sinMovimiento = sinMovimiento;
  viaje.p = suavizar(
    viaje.p,
    sinMovimiento ? enFotos(avance) : avance,
    7,
    delta,
    sinMovimiento || primeraVez,
  );
}

function avisar(entrada: Entrada, p: number) {
  entrada.adentro = p >= GUION.corte;
  entrada.llega = tramo(p, GUION.llegaAnimal);
  entrada.cierre = tramo(p, GUION.cerrarCirculo);
}

/** Corre antes que todo (-2): lee el scroll, mueve la cámara y le avisa al carrusel. */
function Director({ seccion, sinMovimiento, viaje, entrada }: Props) {
  useFrame(({ camera }, delta) => {
    if (!seccion.current) return;
    const { top, height } = seccion.current.getBoundingClientRect();
    const avance = THREE.MathUtils.clamp(-top / (height - window.innerHeight), 0, 1);
    avanzar(viaje.current, avance, delta, sinMovimiento);
    avisar(entrada.current, viaje.current.p);
    if (entrada.current.adentro) {
      camera.position.set(0, 0, CAMARA);
      camera.lookAt(0, 0, 0);
    } else moverCamara(camera, viaje.current.p);
  }, -2);
  return null;
}
