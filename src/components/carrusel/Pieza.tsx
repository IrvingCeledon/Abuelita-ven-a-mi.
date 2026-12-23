"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Animal3D, { controlInicial } from "@/components/escenario/Animal3D";
import { CAMARA, PISO, suavizar } from "@/components/escenario/medidas";
import { ANIMALES, type Animal } from "@/datos/animales";
import type { ConEstado } from "./estado";

/** Tamaño general de los modelos. */
const ESCALA = 0.95;
/** Cuánto sube y baja el animal del centro al flotar, y qué tan rápido. */
const FLOTE = { vaiven: 0.13, ritmo: 1.3 };
/** Brillo de los animales que no están al centro: casi siluetas. */
const PENUMBRA = 0.32;
const { damp, lerp, clamp, smoothstep } = THREE.MathUtils;

/** Al abrirse, el animal y su luz se van a la izquierda para dejarle lugar al texto. */
export const ladoAbierto = (ancho: number, apertura: number) => -ancho * 0.24 * apertura;

/**
 * Animales escalonados en profundidad: el del centro al frente, los demás detrás y más chicos.
 * Entre 2 y 2.5 se encogen hasta desaparecer, y ahí dan la vuelta sin que se note.
 */
function lugarEnFila(lugar: number, paso: number) {
  const d = Math.abs(lugar);
  const z = -3.2 * d;
  const enPantalla = d <= 1 ? d * 1.2 : 1.2 + (d - 1) * 0.6;
  const escala =
    d <= 1 ? lerp(1, 0.56, d) : d <= 2 ? lerp(0.56, 0.4, d - 1) : lerp(0.4, 0, (d - 2) * 2);
  return {
    x: Math.sign(lugar) * enPantalla * paso * ((CAMARA - z) / CAMARA),
    z,
    escala: Math.max(0.001, escala),
  };
}

/** Un animal dentro del carrusel: decide su lugar en la fila, si flota y cuánta luz recibe. */
export default function Pieza({
  animal,
  indice,
  estado,
}: ConEstado & { animal: Animal; indice: number }) {
  const cuerpo = useRef<THREE.Group>(null);
  const control = useRef(controlInicial());
  const memoria = useRef({ apertura: 0, salida: 0, enCentro: false });

  useFrame(({ viewport, size, clock }, delta) => {
    if (!cuerpo.current) return;
    const { slider, abierto, cursor, sinMovimiento } = estado.current;
    const { position, rotation, scale } = cuerpo.current;
    const m = memoria.current;

    const n = ANIMALES.length;
    const lugar = slider?.parallaxValues?.[indice] ?? (indice > n / 2 ? indice - n : indice);
    const paso = slider
      ? (slider.viewport.itemWidth / size.width) * viewport.width
      : viewport.height * 0.32;
    /** 1 al centro, 0 a los lados. */
    const foco = smoothstep(1 - Math.abs(lugar), 0, 1);

    const esteAbierto = abierto === indice;
    const otroAbierto = abierto !== null && !esteAbierto;
    m.apertura = suavizar(m.apertura, esteAbierto ? 1 : 0, 5, delta, sinMovimiento);
    m.salida = suavizar(m.salida, otroAbierto ? 1 : 0, 5, delta, sinMovimiento);

    // Solo flota el del centro. Sin movimiento, queda elevado pero quieto.
    const vaiven = sinMovimiento ? 0 : Math.sin(clock.elapsedTime * FLOTE.ritmo);
    const fila = lugarEnFila(lugar, paso);
    scale.setScalar(animal.escala * ESCALA * fila.escala * lerp(1, 1.05, m.apertura));
    position.set(
      fila.x +
        Math.sign(lugar) * m.salida * viewport.width +
        ladoAbierto(viewport.width, m.apertura) +
        (animal.lado ?? 0) * foco,
      PISO + animal.altura * fila.escala + (animal.flote + vaiven * FLOTE.vaiven) * foco,
      fila.z,
    );

    // El del centro mira hacia el cursor; los demás quedan quietos.
    const giro = animal.giro * (1 - foco * 0.35) + (sinMovimiento ? 0 : cursor * 0.55 * foco);
    rotation.y = damp(rotation.y, giro, 6, delta);
    rotation.z = vaiven * 0.03 * foco;

    const c = control.current;
    c.brillo = lerp(PENUMBRA, 1, foco);
    c.ritmo = clamp(foco * 1.4 - 0.4, 0, 1);
    // Solo el del centro proyecta sombra: es el único bajo el foco.
    c.sombra = foco > 0.4;
    // Saluda al llegar al centro, y no otra vez hasta que se haya alejado.
    if (foco > 0.9 && !m.enCentro && slider) c.saludos += 1;
    m.enCentro = foco > (m.enCentro ? 0.5 : 0.9);
  });

  return (
    <group ref={cuerpo} rotation-y={animal.giro}>
      <Animal3D animal={animal} control={control} />
    </group>
  );
}
