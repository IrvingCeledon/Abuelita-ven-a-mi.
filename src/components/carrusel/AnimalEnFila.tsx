"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Animal3D, { controlInicial } from "@/components/escenario/Animal3D";
import { CAMARA, PISO, suavizar, vistaDe } from "@/components/escenario/medidas";
import { ANIMALES, type Animal } from "@/datos/animales";
import { RAPIDEZ_ABRIR, type ConEntrada, type ConEstado } from "./estado";

/** Tamaño general de los modelos. */
const ESCALA = 0.95;
/** Cuánto sube y baja el animal del centro al flotar, y qué tan rápido. */
const FLOTE = { vaiven: 0.13, ritmo: 1.3 };
/** Brillo de los animales que no están al centro: casi siluetas. */
const PENUMBRA = 0.32;
/** Separación entre animales, en partes del alto. Es el mismo `--paso: 32svh` del CSS. */
const PASO = 0.32;
/** Desde dónde llega volando el primer animal al venir de la portada. */
const LLEGADA = { arriba: 1.2, atras: 6 };
/** Qué tan cerrado debe ir el círculo de la portada para que entren los demás animales. */
const ENTRAN_LOS_DEMAS = 0.7;
const { damp, lerp, clamp, smoothstep } = THREE.MathUtils;

/** Al abrirse, el animal y su luz se van a la izquierda para dejarle lugar al texto (`.detalle` en el CSS). */
export const ladoAbierto = (ancho: number, apertura: number) => -ancho * 0.24 * apertura;

/**
 * Animales escalonados en profundidad: el del centro al frente, los demás detrás y más chicos.
 * `lugar` es 0 al centro, 1 el de junto, 2 el que sigue. Negativo es a la izquierda.
 */
function lugarEnFila(lugar: number, paso: number) {
  const lejos = Math.abs(lugar);
  const z = -3.2 * lejos;
  let pasos: number;
  let escala: number;
  if (lejos <= 1) {
    pasos = lejos * 1.2;
    escala = lerp(1, 0.56, lejos);
  } else {
    pasos = 1.2 + (lejos - 1) * 0.6;
    escala = lerp(0.56, 0.4, Math.min(1, lejos - 1));
  }
  // De 2 a 2.5 se encoge hasta desaparecer, y ahí da la vuelta sin que se note.
  if (lejos > 2) escala = lerp(0.4, 0, (lejos - 2) * 2);
  // Lo que está más atrás se ve más al centro: esto lo compensa.
  const perspectiva = (CAMARA - z) / CAMARA;
  return {
    x: Math.sign(lugar) * pasos * paso * perspectiva,
    z,
    escala: Math.max(0.001, escala),
  };
}

/** Un animal dentro del carrusel: decide su lugar en la fila, si flota y cuánta luz recibe. */
export default function AnimalEnFila({
  animal,
  indice,
  estado,
  entrada,
}: ConEstado & ConEntrada & { animal: Animal; indice: number }) {
  const cuerpo = useRef<THREE.Group>(null);
  const control = useRef(controlInicial());
  /** Lo que este animal recuerda del cuadro anterior. */
  const memoria = useRef({ apertura: 0, salida: 0, enCentro: false });

  useFrame(({ size, clock }, delta) => {
    if (!cuerpo.current) return;
    const { position, rotation, scale } = cuerpo.current;
    const { slider, abierto, cursor, sinMovimiento } = estado.current;
    const { adentro, llega, cierre } = entrada.current;
    const recuerdo = memoria.current;
    const vista = vistaDe(size);

    // 1. ¿Qué lugar le toca en la fila?
    const total = ANIMALES.length;
    const lugarInicial = indice > total / 2 ? indice - total : indice;
    const lugar = slider?.parallaxValues?.[indice] ?? lugarInicial;
    const paso = slider
      ? (slider.viewport.itemWidth / size.width) * vista.width
      : vista.height * PASO;
    const fila = lugarEnFila(lugar, paso);
    /** 1 al centro, 0 a los lados. */
    const foco = smoothstep(1 - Math.abs(lugar), 0, 1);

    // 2. ¿Está abierto, o tiene que salirse para dejar solo a otro?
    const esteAbierto = abierto === indice;
    const otroAbierto = abierto !== null && !esteAbierto;
    const esperaSuTurno = cierre < ENTRAN_LOS_DEMAS && foco < 0.5;
    const seSale = otroAbierto || esperaSuTurno;
    recuerdo.apertura = suavizar(
      recuerdo.apertura,
      esteAbierto ? 1 : 0,
      RAPIDEZ_ABRIR,
      delta,
      sinMovimiento,
    );
    recuerdo.salida = suavizar(
      recuerdo.salida,
      seSale ? 1 : 0,
      RAPIDEZ_ABRIR,
      delta,
      sinMovimiento || !adentro,
    );

    // 3. Ponerlo en su lugar. Solo flota el del centro.
    const vaiven = sinMovimiento ? 0 : Math.sin(clock.elapsedTime * FLOTE.ritmo);
    const faltaLlegar = 1 - llega;
    const flote = animal.flote + vaiven * FLOTE.vaiven + faltaLlegar * LLEGADA.arriba;
    const haciaAfuera = Math.sign(lugar) * recuerdo.salida * vista.width;
    position.x =
      fila.x +
      haciaAfuera +
      ladoAbierto(vista.width, recuerdo.apertura) +
      (animal.lado ?? 0) * foco;
    position.y = PISO + animal.altura * fila.escala + flote * foco;
    position.z = fila.z - faltaLlegar * LLEGADA.atras * foco;
    scale.setScalar(animal.escala * ESCALA * fila.escala * lerp(1, 1.05, recuerdo.apertura));

    // 4. Girarlo. El del centro mira hacia el cursor; los demás quedan quietos.
    const miraAlCursor = sinMovimiento ? 0 : cursor * 0.55 * foco;
    const giro = animal.giro * (1 - foco * 0.35) + miraAlCursor;
    rotation.y = damp(rotation.y, giro, 6, delta);
    rotation.z = vaiven * 0.03 * foco;

    // 5. Decirle al modelo cuánta luz recibe. Solo el del centro hace sombra.
    const pedido = control.current;
    pedido.brillo = lerp(PENUMBRA, 1, foco);
    pedido.ritmo = clamp(foco * 1.4 - 0.4, 0, 1);
    pedido.sombra = foco > 0.4;

    // 6. Saludar al llegar al centro, y no otra vez hasta que se haya alejado.
    const cerca = llega > 0.95 ? foco : 0;
    if (cerca > 0.9 && !recuerdo.enCentro && slider) pedido.saludos += 1;
    recuerdo.enCentro = cerca > (recuerdo.enCentro ? 0.5 : 0.9);
  });

  return (
    <group ref={cuerpo} rotation-y={animal.giro}>
      <Animal3D animal={animal} control={control} />
    </group>
  );
}
