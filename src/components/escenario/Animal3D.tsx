"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import type { Animal } from "@/datos/animales";

/** Lo que se le puede pedir al animal en cada cuadro. Va en un ref. */
export type ControlAnimal = {
  /** 1 colores normales, 0 silueta negra. */
  brillo: number;
  /** Velocidad de la animación: 0 quieto, 1 normal. */
  ritmo: number;
  sombra: boolean;
  /** Cada vez que sube, el animal hace una vez su animación de llegada. */
  saludos: number;
};

/** El pedido normal: con color, en movimiento y con sombra. */
export const controlInicial = (): ControlAnimal => ({
  brillo: 1,
  ritmo: 1,
  sombra: true,
  saludos: 0,
});

/** Un material y su color original, para poder oscurecerlo y regresarlo. */
type Piel = { material: THREE.MeshStandardMaterial; base: THREE.Color };

/**
 * Le quita el prefijo a los nombres: "Armature|Frog_Idle" queda como "Frog_Idle".
 * Así coinciden con `reposo` y `llegada` de `src/datos/animales.ts`.
 */
function nombrarClips(animaciones: THREE.AnimationClip[]) {
  return animaciones.map((clip) => {
    const copia = clip.clone();
    copia.name = clip.name.split("|").pop() ?? clip.name;
    return copia;
  });
}

/**
 * Copia el modelo para poder usar el mismo animal en varios lugares a la vez,
 * y lo deja mate: sin manchas blancas de reflejo sobre las caras planas.
 */
function copiar(original: THREE.Object3D) {
  const cuerpo = clone(original);
  const mallas: THREE.Mesh[] = [];
  const pieles: Piel[] = [];
  const mate = (material: THREE.Material) => {
    const copia = material.clone();
    if (copia instanceof THREE.MeshStandardMaterial) {
      copia.roughness = 1;
      copia.metalness = 0;
      pieles.push({ material: copia, base: copia.color.clone() });
    }
    return copia;
  };
  cuerpo.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.receiveShadow = true;
    objeto.frustumCulled = false;
    objeto.material = Array.isArray(objeto.material)
      ? objeto.material.map(mate)
      : mate(objeto.material);
    mallas.push(objeto);
  });
  return { cuerpo, mallas, pieles };
}

/** Prende o apaga la sombra de todas las partes del modelo. */
function ponerSombra(mallas: THREE.Mesh[], sombra: boolean) {
  for (const malla of mallas) malla.castShadow = sombra;
}

/**
 * Un animal animado. Solo se encarga del modelo: el lugar y el tamaño los pone quien lo usa.
 *
 * - `animal`: cuál, de `src/datos/animales.ts`.
 * - `control`: opcional, para cambiarle el brillo o el ritmo. Ver {@link ControlAnimal}.
 */
export default function Animal3D({
  animal,
  control,
}: {
  animal: Animal;
  control?: RefObject<ControlAnimal>;
}) {
  const raiz = useRef<THREE.Group>(null);
  const propio = useRef(controlInicial());
  const saludosHechos = useRef(0);
  const sinMovimiento = useSinMovimiento();
  const { scene, animations } = useGLTF(animal.modelo, false);
  const { cuerpo, mallas, pieles } = useMemo(() => copiar(scene), [scene]);
  const clips = useMemo(() => nombrarClips(animations), [animations]);
  const { actions, mixer } = useAnimations(clips, raiz);

  /** Deja al animal en reposo, y lo regresa a reposo cuando termina de saludar. */
  useEffect(() => {
    const reposo = actions[animal.reposo];
    const llegada = actions[animal.llegada];
    reposo?.reset().play();
    llegada?.setLoop(THREE.LoopOnce, 1);
    const alTerminar = () => {
      if (!reposo || !llegada) return;
      reposo.reset().play();
      reposo.crossFadeFrom(llegada, 0.25, false);
    };
    mixer.addEventListener("finished", alTerminar);
    return () => {
      mixer.removeEventListener("finished", alTerminar);
      mixer.stopAllAction();
    };
  }, [actions, animal.llegada, animal.reposo, mixer]);

  /** En cada cuadro cumple lo que pide `control`: brillo, sombra, ritmo y saludo. */
  useFrame(() => {
    const pedido = (control ?? propio).current;
    for (const { material, base } of pieles)
      material.color.copy(base).multiplyScalar(pedido.brillo);
    ponerSombra(mallas, pedido.sombra);

    const reposo = actions[animal.reposo];
    const llegada = actions[animal.llegada];
    const ritmo = sinMovimiento ? 0 : pedido.ritmo;
    reposo?.setEffectiveTimeScale(ritmo);
    llegada?.setEffectiveTimeScale(ritmo);

    if (pedido.saludos === saludosHechos.current) return;
    saludosHechos.current = pedido.saludos;
    if (sinMovimiento || !reposo || !llegada || llegada.isRunning()) return;
    llegada.reset().play();
    llegada.crossFadeFrom(reposo, 0.15, false);
  });

  return (
    <group ref={raiz}>
      <primitive object={cuerpo} />
    </group>
  );
}
