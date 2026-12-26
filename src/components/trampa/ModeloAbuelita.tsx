"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Modelo de la abuelita con huesos, morphs faciales propios (`feliz`, `sorprendida`, `parpadeo`) y manos separadas. */
const MODELO_ABUELITA = "/modelos/abuelita.glb";

/**
 * Posición base de la abuelita en el mundo:
 * - Girada `+Math.PI / 2` sobre Y para mirar hacia `-Z`.
 * - Desplazada en Y `-3.10` para que sus manos sostengan el celular pequeño en `[0, -0.22, -0.98]`
 *   sin atravesarlo y su rostro quede en `Y ≈ +0.72`.
 */
const POSICION_ABUELITA: [number, number, number] = [0, -3.1, 0];

/** Rotaciones calibradas para sujetar los bordes externos (`Z = ±0.13`) del celular sin atravesarlo. */
const POSE_BRAZOS = {
  brazoL: new THREE.Quaternion(-0.4996, -0.3876, 0, 0.7747).normalize(),
  antebrazoL: new THREE.Quaternion(0.001, -0.6065, 0, 0.7951).normalize(),
  manoL: new THREE.Quaternion(0.1919, 0.1021, 0, 0.9761).normalize(),
  brazoR: new THREE.Quaternion(0.4996, 0.3876, 0, 0.7747).normalize(),
  antebrazoR: new THREE.Quaternion(-0.001, 0.6065, 0, 0.7951).normalize(),
  manoR: new THREE.Quaternion(-0.1919, -0.1021, 0, 0.9761).normalize(),
} as const;

/** Copia el modelo y vuelve sus materiales mates para igualar el estilo del museo. */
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
      if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 0.92;
      if ("metalness" in m) (m as THREE.MeshStandardMaterial).metalness = 0;
    });
    objeto.material = material;
  });
  return copia;
}

/**
 * Modelo 3D de la abuelita (`abuelita.glb`) sosteniendo el celular normal con ambas manos.
 * Usa directamente los ojos y la boca originales del modelo mediante morph targets
 * (`feliz` -> `sorprendida` + `parpadeo`), y oculta torso/cabeza al hacer zoom cercano
 * para dejar visibles únicamente las manos sosteniendo el teléfono.
 */
export default function ModeloAbuelita({ escena }: ConEscenaTrampa) {
  const { scene } = useGLTF(MODELO_ABUELITA, false);
  const grupo = useRef<THREE.Group>(null);
  const giro = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const inclinacion = useRef(0);
  const pesoFeliz = useRef(1);
  const pesoSorpresa = useRef(0);
  const mallaCuerpoRef = useRef<THREE.SkinnedMesh | null>(null);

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
      brazoL: buscar("brazoL"),
      antebrazoL: buscar("antebrazoL"),
      manoL: buscar("manoL"),
      brazoR: buscar("brazoR"),
      antebrazoR: buscar("antebrazoR"),
      manoR: buscar("manoR"),
    };
  }, [scene]);

  useEffect(() => {
    mallaCuerpoRef.current = rig.cuerpo.getObjectByName(
      "cuerpoAbuelita",
    ) as THREE.SkinnedMesh | null;
    return () => {
      mallaCuerpoRef.current = null;
      rig.cuerpo.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return;
        const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [rig]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, estaticaAvance, camaraAvance, reaccion, pulsoError, alertaPulso } =
      escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;
    if (!visible) return;

    // Al hacer zoom cercano hacia el celular, oculta torso/cabeza/hombros para ver solo las manos
    const mallaCuerpo = mallaCuerpoRef.current;
    const mostrarCuerpo = camaraAvance < 1.32;
    if (mallaCuerpo && mallaCuerpo.visible !== mostrarCuerpo) {
      mallaCuerpo.visible = mostrarCuerpo;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const temblor = sinMovimiento ? 0 : Math.sin(t * 2.1) * 0.01;
    const sobresalto = sinMovimiento ? 0 : Math.max(pulsoError, alertaPulso) * 0.09;

    // Brazos doblados sosteniendo los costados del celular sin atravesarlo
    if (rig.brazoL) {
      euler.current.set(temblor, 0, -sobresalto * 0.4);
      rig.brazoL.objeto.quaternion
        .copy(rig.brazoL.base)
        .multiply(POSE_BRAZOS.brazoL)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.antebrazoL) {
      rig.antebrazoL.objeto.quaternion.copy(rig.antebrazoL.base).multiply(POSE_BRAZOS.antebrazoL);
    }
    if (rig.manoL) {
      rig.manoL.objeto.quaternion.copy(rig.manoL.base).multiply(POSE_BRAZOS.manoL);
    }
    if (rig.brazoR) {
      euler.current.set(-temblor, 0, -sobresalto * 0.4);
      rig.brazoR.objeto.quaternion
        .copy(rig.brazoR.base)
        .multiply(POSE_BRAZOS.brazoR)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.antebrazoR) {
      rig.antebrazoR.objeto.quaternion.copy(rig.antebrazoR.base).multiply(POSE_BRAZOS.antebrazoR);
    }
    if (rig.manoR) {
      rig.manoR.objeto.quaternion.copy(rig.manoR.base).multiply(POSE_BRAZOS.manoR);
    }

    // Reacción de postura (+Z inclina hacia atrás al sorprenderse)
    const metaInclinacion =
      reaccion === "estafado"
        ? 0.12
        : reaccion === "error"
          ? 0.08
          : reaccion === "sorpresa"
            ? 0.05 + sobresalto * 0.4
            : -0.02;
    inclinacion.current = sinMovimiento
      ? metaInclinacion
      : THREE.MathUtils.damp(inclinacion.current, metaInclinacion, 5.5, delta);

    if (rig.torso) {
      const respiracion = sinMovimiento ? 0 : Math.sin(t * 1.5) * 0.01;
      euler.current.set(0, 0, inclinacion.current + respiracion);
      rig.torso.objeto.quaternion
        .copy(rig.torso.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    if (rig.cabeza) {
      const mirar = sinMovimiento ? 0 : Math.sin(t * 0.85) * 0.03;
      const cabeceo =
        reaccion === "normal" || reaccion === "alivio" || reaccion === "jaque"
          ? -0.2
          : -0.14 + sobresalto * 0.35;
      euler.current.set(0, mirar, cabeceo);
      rig.cabeza.objeto.quaternion
        .copy(rig.cabeza.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    // Anima los ojos y boca ORIGINALES del modelo con sus morph targets (0: feliz, 1: sorprendida, 2: parpadeo)
    const influencias = mallaCuerpo?.morphTargetInfluences;
    if (influencias && influencias.length >= 3) {
      const esTranquila = reaccion === "normal" || reaccion === "alivio" || reaccion === "jaque";
      const metaFeliz = esTranquila ? 1 : 0;
      const metaSorpresa = esTranquila ? 0 : reaccion === "estafado" ? 1.25 : 1;

      pesoFeliz.current = sinMovimiento
        ? metaFeliz
        : THREE.MathUtils.damp(pesoFeliz.current, metaFeliz, 7.5, delta);
      pesoSorpresa.current = sinMovimiento
        ? metaSorpresa
        : THREE.MathUtils.damp(pesoSorpresa.current, metaSorpresa, 7.5, delta);

      const parpadeo = !sinMovimiento && esTranquila && Math.sin(t * 0.95) > 0.985 ? 1 : 0;

      influencias.splice(0, 3, pesoFeliz.current, pesoSorpresa.current, parpadeo);
    }
  });

  return (
    <group ref={grupo} position={POSICION_ABUELITA} rotation-y={Math.PI / 2}>
      <primitive object={rig.cuerpo} />
    </group>
  );
}

useGLTF.preload(MODELO_ABUELITA, false);
