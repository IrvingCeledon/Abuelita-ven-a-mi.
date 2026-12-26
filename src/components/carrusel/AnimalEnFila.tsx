"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Animal3D, { controlInicial, type ControlAnimal } from "@/components/escenario/Animal3D";
import { CAMARA, PISO, suavizar, vistaDe } from "@/components/escenario/medidas";
import { ANIMALES, type Animal } from "@/datos/animales";
import { RAPIDEZ_ABRIR, type ConEntrada, type ConEstado } from "./estado";
//!

/** Tamaño general de los modelos. */
const ESCALA = 0.95;
/** Cuánto sube y baja el animal del centro al flotar, y qué tan rápido. */
const FLOTE = { vaiven: 0.13, ritmo: 1.3 };
/** Brillo de los animales que no están al centro: casi siluetas. */
const PENUMBRA = 0.32;
/**
 * Separación entre animales, en partes del alto.
 *
 * ! Es el mismo `--paso: 32svh` de `carrusel.module.css`: si cambias uno, cambia el otro.
 */
const PASO = 0.32;
/** Desde dónde llega volando el primer animal al venir de la portada. */
const LLEGADA = { arriba: 1.2, atras: 6 };
/** Qué tan cerrado debe ir el círculo de la portada para que entren los demás animales. */
const ENTRAN_LOS_DEMAS = 0.7;

/** Lo que cada animal recuerda del cuadro anterior. */
type Recuerdo = {
  /** 0 cerrado, 1 abierto. */
  apertura: number;
  /** 0 en su lugar, 1 afuera de la pantalla. */
  salida: number;
  enCentro: boolean;
};

const { damp, lerp, clamp, smoothstep } = THREE.MathUtils;

/**
 * Cuánto se van a la izquierda el animal y su luz al abrirse.
 *
 * ? Le dejan lugar al texto, que está en `.texto` de `detalle.module.css`.
 */
export const ladoAbierto = (ancho: number, apertura: number) => -ancho * 0.24 * apertura;

/**
 * Dónde va un animal según qué tan lejos está del centro. Están escalonados en profundidad:
 * el del centro al frente, los demás detrás y más chicos.
 *
 * - `lugar`: 0 al centro, 1 el de junto, 2 el que sigue. Negativo es a la izquierda.
 * - `paso`: cuánto mide un lugar.
 *
 * ? De 2 a 2.5 se encoge hasta desaparecer: ahí da la vuelta al otro lado sin que se note.
 * ? `perspectiva` compensa que lo que está más atrás se ve más al centro.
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
  if (lejos > 2) escala = lerp(0.4, 0, (lejos - 2) * 2);
  const perspectiva = (CAMARA - z) / CAMARA;
  return {
    x: Math.sign(lugar) * pasos * paso * perspectiva,
    z,
    escala: Math.max(0.001, escala),
  };
}

/** Abre o cierra al animal, y lo saca de la pantalla si tiene que dejar solo a otro. */
function abrirOSalir(
  recuerdo: Recuerdo,
  { abierto, seSale }: { abierto: boolean; seSale: boolean },
  delta: number,
  { sinMovimiento, adentro }: { sinMovimiento: boolean; adentro: boolean },
) {
  recuerdo.apertura = suavizar(
    recuerdo.apertura,
    abierto ? 1 : 0,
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
}

/**
 * Pone al animal en su lugar y de su tamaño.
 *
 * - `foco`: 1 al centro, 0 a los lados. Por eso solo flota el del centro.
 * - `vaiven`: el sube y baja de flotar, de -1 a 1.
 * - `faltaLlegar`: 1 al fondo, 0 ya llegó. Solo se usa al venir de la portada.
 */
function colocar(
  cuerpo: THREE.Group,
  animal: Animal,
  recuerdo: Recuerdo,
  datos: {
    lugar: number;
    paso: number;
    foco: number;
    vaiven: number;
    faltaLlegar: number;
    ancho: number;
  },
) {
  const { lugar, paso, foco, vaiven, faltaLlegar, ancho } = datos;
  const fila = lugarEnFila(lugar, paso);
  const flote = animal.flote + vaiven * FLOTE.vaiven + faltaLlegar * LLEGADA.arriba;
  const haciaAfuera = Math.sign(lugar) * recuerdo.salida * ancho;

  cuerpo.position.x =
    fila.x + haciaAfuera + ladoAbierto(ancho, recuerdo.apertura) + (animal.lado ?? 0) * foco;
  cuerpo.position.y = PISO + animal.altura * fila.escala + flote * foco;
  cuerpo.position.z = fila.z - faltaLlegar * LLEGADA.atras * foco;
  cuerpo.scale.setScalar(animal.escala * ESCALA * fila.escala * lerp(1, 1.05, recuerdo.apertura));
}

/** Gira al animal. El del centro mira hacia el cursor; los demás quedan quietos. */
function girar(
  cuerpo: THREE.Group,
  animal: Animal,
  { foco, vaiven, cursor }: { foco: number; vaiven: number; cursor: number },
  delta: number,
) {
  const giro = animal.giro * (1 - foco * 0.35) + cursor * 0.55 * foco;
  cuerpo.rotation.y = damp(cuerpo.rotation.y, giro, 6, delta);
  cuerpo.rotation.z = vaiven * 0.03 * foco;
}

/** Le dice al modelo cuánta luz recibe. Solo el del centro hace sombra. */
function iluminar(pedido: ControlAnimal, foco: number) {
  pedido.brillo = lerp(PENUMBRA, 1, foco);
  pedido.ritmo = clamp(foco * 1.4 - 0.4, 0, 1);
  pedido.sombra = foco > 0.4;
}

/** Hace que salude al llegar al centro, y no otra vez hasta que se haya alejado. */
function saludarAlLlegar(pedido: ControlAnimal, recuerdo: Recuerdo, foco: number, puede: boolean) {
  if (foco > 0.9 && !recuerdo.enCentro && puede) pedido.saludos += 1;
  recuerdo.enCentro = foco > (recuerdo.enCentro ? 0.5 : 0.9);
}

/**
 * Un animal dentro del carrusel. En cada cuadro calcula qué lugar le toca y llama, en orden, a
 * {@link abrirOSalir}, {@link colocar}, {@link girar}, {@link iluminar} y {@link saludarAlLlegar}.
 *
 * - `estado`: qué está abierto y dónde va el cursor. Lo escribe `useCarrete.ts`.
 * - `entrada`: cómo va la llegada desde la portada. Lo escribe `EscenaPortada.tsx`.
 */
export default function AnimalEnFila({
  animal,
  indice,
  estado,
  entrada,
}: ConEstado & ConEntrada & { animal: Animal; indice: number }) {
  const cuerpo = useRef<THREE.Group>(null);
  const control = useRef(controlInicial());
  const memoria = useRef<Recuerdo>({ apertura: 0, salida: 0, enCentro: false });

  useFrame(({ size, clock }, delta) => {
    if (!cuerpo.current) return;
    const { slider, abierto, cursor, sinMovimiento } = estado.current;
    const { camaraLista, adentro, llega, cierre } = entrada.current;
    cuerpo.current.visible = camaraLista;
    const vista = vistaDe(size);

    const total = ANIMALES.length;
    const lugarInicial = indice > total / 2 ? indice - total : indice;
    const lugar = slider?.parallaxValues?.[indice] ?? lugarInicial;
    const paso = slider
      ? (slider.viewport.itemWidth / size.width) * vista.width
      : vista.height * PASO;
    const foco = smoothstep(1 - Math.abs(lugar), 0, 1);

    const otroAbierto = abierto !== null && abierto !== indice;
    const esperaSuTurno = cierre < ENTRAN_LOS_DEMAS && foco < 0.5;
    const seSale = otroAbierto || esperaSuTurno;

    const vaiven = sinMovimiento ? 0 : Math.sin(clock.elapsedTime * FLOTE.ritmo);
    const haciaCursor = sinMovimiento ? 0 : cursor;
    const yaLlego = llega > 0.95;

    abrirOSalir(memoria.current, { abierto: abierto === indice, seSale }, delta, {
      sinMovimiento,
      adentro,
    });
    colocar(cuerpo.current, animal, memoria.current, {
      lugar,
      paso,
      foco,
      vaiven,
      faltaLlegar: 1 - llega,
      ancho: vista.width,
    });
    girar(cuerpo.current, animal, { foco, vaiven, cursor: haciaCursor }, delta);
    iluminar(control.current, foco);
    saludarAlLlegar(control.current, memoria.current, yaLlego ? foco : 0, slider !== null);
  });

  return (
    <group ref={cuerpo} rotation-y={animal.giro}>
      <Animal3D animal={animal} control={control} />
    </group>
  );
}
