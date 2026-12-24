"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import Animal3D, { controlInicial } from "@/components/escenario/Animal3D";
import { ANIMALES } from "@/datos/animales";
import Pantalla from "./Pantalla";
import { ESCRITORIO } from "./camara";
import type { ConViaje } from "./guion";

const ESTAFADOR = "/modelos/estafador.glb";
const COMPU = "/modelos/Computer.glb";
const ARANA = ANIMALES.find(({ id }) => id === "arana")!;
/** Altura de la mesa. La compu se para encima. */
const MESA = 1.55;
const ESCALA_COMPU = 18;
/** Dónde se sienta: abajo de su altura de pie y atrás del teclado. */
const ASIENTO: [number, number, number] = [0, -0.57, 1.85];
/** Luz de la pantalla: `base` es su fuerza y lo demás, cuánto tiembla. */
const MONITOR = { base: 6.5, temblor: 0.35, temblorRapido: 0.25 };
/** Movimientos del estafador, en radianes. */
const TECLEO = { rapidez: 13, fuerza: 0.22 };
const CABEZA = { asiente: 0.03, voltea: 0.06 };
const MADERA = "#4A382B";

/** Copia un modelo y lo deja mate, como los animales: sin manchas blancas de reflejo. */
function copiarMate(original: THREE.Object3D) {
  const copia = clone(original);
  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;
    objeto.material = objeto.material.clone();
    objeto.material.roughness = 1;
    objeto.material.metalness = 0;
  });
  return copia;
}

/** El cuarto del estafador: él, su compu, la mesa y la sombra en la pared. */
export default function Escritorio({ viaje, color }: ConViaje & { color: string }) {
  const brillo = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (!brillo.current) return;
    const t = viaje.current.sinMovimiento ? 0 : clock.elapsedTime;
    // Parpadeo apenas visible, como de monitor viejo.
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
      {/* Mesa, asiento y respaldo. */}
      <Mueble posicion={[0, MESA - 0.06, 0.05]} medidas={[4, 0.12, 2]} />
      <Mueble posicion={[0, 1.03, 1.95]} medidas={[1.1, 0.12, 1]} />
      <Mueble posicion={[0, 1.8, 2.5]} medidas={[1.1, 0.9, 0.1]} />
      <SombraDeArana color={color} />
    </group>
  );
}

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

function Compu({ children }: { children: React.ReactNode }) {
  const { scene } = useGLTF(COMPU, false);
  const cuerpo = useMemo(() => {
    const copia = copiarMate(scene);
    copia.traverse((objeto) => {
      if (!(objeto instanceof THREE.Mesh)) return;
      // La pantalla original se esconde: encima va la nuestra.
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

function Estafador({ viaje }: ConViaje) {
  const { scene } = useGLTF(ESTAFADOR, false);
  const { cuerpo, manos, cabeza } = useMemo(() => {
    const copia = copiarMate(scene);
    const hueso = (nombre: string) => {
      const objeto = copia.getObjectByName(nombre);
      return objeto && { objeto, base: objeto.quaternion.clone() };
    };
    return { cuerpo: copia, manos: [hueso("manoL"), hueso("manoR")], cabeza: hueso("cabeza") };
  }, [scene]);
  const giro = useRef(new THREE.Quaternion());
  const angulo = useRef(new THREE.Euler());

  useFrame(({ clock }) => {
    if (viaje.current.sinMovimiento) return;
    const t = clock.elapsedTime;
    manos.forEach((mano, i) => {
      if (!mano) return;
      // Cada mano lleva su propio ritmo, para que no suban juntas.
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

const LUZ_PARED = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      float d = length(vUv - 0.5) * 2.0;
      gl_FragColor = vec4(uColor * mix(0.5, 0.16, d), 1.0 - smoothstep(0.72, 1.0, d));
      #include <colorspace_fragment>
    }`,
};

/** No es una sombra de verdad: es la araña en negro y aplastada contra la pared. */
function SombraDeArana({ color }: { color: string }) {
  const control = useRef({ ...controlInicial(), brillo: 0, ritmo: 0.6, sombra: false });
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) } }), [color]);
  return (
    <group position={[-0.6, 3.4, 8]} rotation-y={Math.PI}>
      <mesh>
        <circleGeometry args={[4.6, 64]} />
        <shaderMaterial args={[LUZ_PARED]} uniforms={uniforms} transparent depthWrite={false} />
      </mesh>
      <group position={[0, -2, 0.3]} scale={[1.5, 1.5, 0.03]}>
        <Animal3D animal={ARANA} control={control} />
      </group>
    </group>
  );
}

useGLTF.preload(ESTAFADOR, false);
useGLTF.preload(COMPU, false);
