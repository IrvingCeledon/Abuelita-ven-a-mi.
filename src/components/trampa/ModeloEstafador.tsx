"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { ConEscenaTrampa } from "./estadoTrampa";

/**
 * Modelo provisional del estafador.
 *
 * TODO: reemplazar por el modelo definitivo sosteniendo el teléfono cuando esté listo.
 */
const MODELO_ESTAFADOR = "/modelos/estafador.glb";

/** Copia un modelo y vuelve sus materiales mates para igualar el estilo del museo. */
function clonarMate(original: THREE.Object3D) {
  const copia = clone(original);
  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;
    const material = Array.isArray(objeto.material)
      ? objeto.material.map((m) => m.clone())
      : objeto.material.clone();
    const lista = Array.isArray(material) ? material : [material];
    lista.forEach((m) => {
      if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 1;
      if ("metalness" in m) (m as THREE.MeshStandardMaterial).metalness = 0;
    });
    objeto.material = material;
  });
  return copia;
}

type Props = ConEscenaTrampa & {
  posicion: [number, number, number];
};

/**
 * Reutiliza `estafador.glb` con pose adaptada para sostener el teléfono frente al usuario.
 * Acomoda brazos, manos, cabeza y torso y reacciona suavemente a los aciertos y errores.
 */
export default function ModeloEstafador({ escena, posicion }: Props) {
  const { scene } = useGLTF(MODELO_ESTAFADOR, false);
  const grupo = useRef<THREE.Group>(null);
  const giro = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const inclinacion = useRef(0);

  const rig = useMemo(() => {
    const cuerpo = clonarMate(scene);
    const buscar = (nombre: string) => {
      const objeto = cuerpo.getObjectByName(nombre);
      return objeto ? { objeto, base: objeto.quaternion.clone() } : null;
    };
    return {
      cuerpo,
      cabeza: buscar("cabeza"),
      torso: buscar("torso"),
      antebrazoL: buscar("antebrazoL"),
      antebrazoR: buscar("antebrazoR"),
      manoL: buscar("manoL"),
      manoR: buscar("manoR"),
    };
  }, [scene]);

  useEffect(() => {
    return () => {
      rig.cuerpo.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return;
        const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [rig]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, climaActual, reaccion } = escena.current;
    const t = sinMovimiento ? 0 : clock.elapsedTime;

    if (rig.antebrazoL) {
      euler.current.set(0.18, 0.25, -0.18);
      rig.antebrazoL.objeto.quaternion
        .copy(rig.antebrazoL.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.antebrazoR) {
      euler.current.set(0.18, -0.25, 0.18);
      rig.antebrazoR.objeto.quaternion
        .copy(rig.antebrazoR.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.manoL) {
      const pulso = sinMovimiento ? 0 : Math.sin(t * 2.1) * 0.04;
      euler.current.set(0.12 + pulso, 0.15, 0);
      rig.manoL.objeto.quaternion
        .copy(rig.manoL.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.manoR) {
      const pulso = sinMovimiento ? 0 : Math.sin(t * 2.4 + 1.2) * 0.04;
      euler.current.set(0.12 + pulso, -0.15, 0);
      rig.manoR.objeto.quaternion
        .copy(rig.manoR.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    const metaInclinacion =
      reaccion === "error" ? 0.12 : reaccion === "acierto" ? -0.07 : -climaActual * 0.025;
    inclinacion.current = sinMovimiento
      ? metaInclinacion
      : THREE.MathUtils.damp(inclinacion.current, metaInclinacion, 4, delta);

    if (rig.torso) {
      const respiracion = sinMovimiento ? 0 : Math.sin(t * 1.4) * 0.015;
      euler.current.set(0, 0, inclinacion.current + respiracion);
      rig.torso.objeto.quaternion
        .copy(rig.torso.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.cabeza) {
      const mirar = sinMovimiento ? 0 : Math.sin(t * 0.7) * 0.06;
      const asiente = sinMovimiento ? 0 : Math.sin(t * 1.1) * 0.03;
      euler.current.set(asiente, mirar + 0.16, -0.05);
      rig.cabeza.objeto.quaternion
        .copy(rig.cabeza.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (grupo.current && !sinMovimiento) {
      grupo.current.position.y = posicion[1] + Math.sin(t * 1.2) * 0.025;
    }
  });

  return (
    <group ref={grupo} position={posicion} rotation-y={-Math.PI / 2 + 0.36} scale={1.08}>
      <primitive object={rig.cuerpo} />
    </group>
  );
}

useGLTF.preload(MODELO_ESTAFADOR, false);
