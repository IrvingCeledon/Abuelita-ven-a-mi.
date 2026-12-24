"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import Pantalla from "./Pantalla";
import { ESCRITORIO } from "./camara";
import { copiarMate } from "./copiarMate";
import Estafador from "./Estafador";
import SombraDeArana from "./SombraDeArana";
import type { ConViaje } from "./guion";

const COMPU = "/modelos/Computer.glb";
/** Altura de la mesa. La compu se para encima. */
const MESA = 1.55;
const ESCALA_COMPU = 18;
/** Luz de la pantalla: `base` es su fuerza y lo demás, cuánto tiembla. */
const MONITOR = { base: 6.5, temblor: 0.35, temblorRapido: 0.25 };
const MADERA = "#4A382B";

/**
 * El cuarto del estafador: la compu con su {@link Pantalla}, el {@link Estafador}, los muebles
 * (mesa, asiento y respaldo) y la {@link SombraDeArana} en la pared.
 */
export default function Escritorio({ viaje, color }: ConViaje & { color: string }) {
  const brillo = useRef<THREE.PointLight>(null);

  /** La luz de la pantalla tiembla apenas, como en un monitor viejo. */
  useFrame(({ clock }) => {
    if (!brillo.current) return;
    const t = viaje.current.sinMovimiento ? 0 : clock.elapsedTime;
    brillo.current.intensity =
      MONITOR.base + Math.sin(t * 7) * MONITOR.temblor + Math.sin(t * 17) * MONITOR.temblorRapido;
  });

  return (
    <group position-z={ESCRITORIO}>
      <Compu>
        <Pantalla viaje={viaje} color={color} />
      </Compu>
      <pointLight ref={brillo} position={[0, 2.35, 1]} color={color} decay={2} />
      <Estafador viaje={viaje} />
      <Mueble posicion={[0, MESA - 0.06, 0.05]} medidas={[4, 0.12, 2]} />
      <Mueble posicion={[0, 1.03, 1.95]} medidas={[1.1, 0.12, 1]} />
      <Mueble posicion={[0, 1.8, 2.5]} medidas={[1.1, 0.9, 0.1]} />
      <SombraDeArana color={color} />
    </group>
  );
}

/** Una caja de madera. Con tres se arman la mesa y la silla. */
function Mueble({
  posicion,
  medidas,
}: {
  posicion: [number, number, number];
  medidas: [number, number, number];
}) {
  return (
    <mesh position={posicion}>
      <boxGeometry args={medidas} />
      <meshStandardMaterial color={MADERA} roughness={1} />
    </mesh>
  );
}

/**
 * La compu. Esconde la pantalla que trae el modelo y pone la nuestra, que llega como `children`.
 */
function Compu({ children }: { children: React.ReactNode }) {
  const { scene } = useGLTF(COMPU, false);
  const cuerpo = useMemo(() => {
    const copia = copiarMate(scene);
    copia.traverse((objeto) => {
      if (!(objeto instanceof THREE.Mesh)) return;
      if (objeto.material.name.startsWith("M_screen")) objeto.visible = false;
    });
    return copia;
  }, [scene]);
  return (
    <group position-y={MESA} scale={ESCALA_COMPU}>
      <primitive object={cuerpo} />
      {children}
    </group>
  );
}

useGLTF.preload(COMPU, false);
