"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { copiarMate } from "./copiarMate";
import type { ConViaje } from "./guion";

const MODELO = "/modelos/estafador.glb";
/** Dónde se sienta: abajo de su altura de pie y atrás del teclado. */
const ASIENTO: [number, number, number] = [0, -0.57, 1.85];
/** Movimientos del estafador, en radianes. */
const TECLEO = { rapidez: 13, fuerza: 0.22 };
const CABEZA = { asiente: 0.03, voltea: 0.06 };

/**
 * El estafador sentado. El modelo ya viene sentado; aquí solo se mueven sus huesos.
 */
export default function Estafador({ viaje }: ConViaje) {
  const { scene } = useGLTF(MODELO, false);
  const { cuerpo, manos, cabeza } = useMemo(() => {
    const copia = copiarMate(scene);
    /** Busca un hueso y guarda su posición original, para moverlo a partir de ella. */
    const hueso = (nombre: string) => {
      const objeto = copia.getObjectByName(nombre);
      return objeto && { objeto, base: objeto.quaternion.clone() };
    };
    return { cuerpo: copia, manos: [hueso("manoL"), hueso("manoR")], cabeza: hueso("cabeza") };
  }, [scene]);
  const giro = useRef(new THREE.Quaternion());
  const angulo = useRef(new THREE.Euler());

  /**
   * Teclea y mueve un poco la cabeza.
   *
   * ? Cada mano lleva su propio ritmo, para que no suban juntas.
   */
  useFrame(({ clock }) => {
    if (viaje.current.sinMovimiento) return;
    const t = clock.elapsedTime;
    manos.forEach((mano, i) => {
      if (!mano) return;
      const ritmo = t * (TECLEO.rapidez + i * 2.3) + i * 2;
      const golpe = Math.max(0, Math.sin(ritmo)) * TECLEO.fuerza;
      angulo.current.set(golpe, 0, golpe * 0.4);
      mano.objeto.quaternion.copy(mano.base).multiply(giro.current.setFromEuler(angulo.current));
    });
    if (!cabeza) return;
    angulo.current.set(Math.sin(t * 0.9) * CABEZA.asiente, Math.sin(t * 0.55) * CABEZA.voltea, 0);
    cabeza.objeto.quaternion.copy(cabeza.base).multiply(giro.current.setFromEuler(angulo.current));
  });

  return (
    <group position={ASIENTO} rotation-y={Math.PI / 2}>
      <primitive object={cuerpo} />
    </group>
  );
}

useGLTF.preload(MODELO, false);
