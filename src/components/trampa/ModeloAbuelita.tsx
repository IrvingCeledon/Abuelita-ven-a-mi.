"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";
import { POSICION_TELEFONO } from "./Telefono3D";

/** Modelo de la abuelita con huesos, morphs faciales propios (`feliz`, `sorprendida`, `parpadeo`) y manos separadas. */
const MODELO_ABUELITA = "/modelos/abuelita.glb";

/**
 * Posición base de la abuelita en el mundo:
 * - Girada `+Math.PI / 2` sobre Y para mirar hacia `-Z`.
 * - Desplazada en Y `-3.10` para que sus manos sostengan el celular pequeño en `[0, -0.22, -0.96]`
 *   y su rostro quede en `Y ≈ +0.72`.
 */
const POSICION_ABUELITA: [number, number, number] = [0, -3.1, 0];

/** Rotaciones naturales para sujetar el celular de tamaño normal frente al pecho con ambas manos. */
const POSE_BRAZOS = {
  brazoL: new THREE.Quaternion(-0.4996, -0.3876, 0, 0.7747).normalize(),
  antebrazoL: new THREE.Quaternion(0.001, -0.6065, 0, 0.7951).normalize(),
  manoL: new THREE.Quaternion(0.1919, 0.1021, 0, 0.9761).normalize(),
  brazoR: new THREE.Quaternion(0.4996, 0.3876, 0, 0.7747).normalize(),
  antebrazoR: new THREE.Quaternion(-0.001, 0.6065, 0, 0.7951).normalize(),
  manoR: new THREE.Quaternion(-0.1919, -0.1021, 0, 0.9761).normalize(),
} as const;

/** Matriz inversa aproximada del plano de pantalla del celular para recortar/difuminar solo los dedos encima. */
function matrizInversaPantalla(): THREE.Matrix4 {
  const matriz = new THREE.Matrix4();
  const rotacion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, 0.14, 0));
  matriz.compose(new THREE.Vector3(...POSICION_TELEFONO), rotacion, new THREE.Vector3(1, 1, 1));
  return matriz.invert();
}

type UniformesRecorte = {
  uZoomMezcla: { value: number };
  uMatrizInvPantalla: { value: THREE.Matrix4 };
};

/**
 * Copia el modelo, vuelve mates sus materiales y configura en `manosAbuelita` un sombreador
 * que difumina únicamente los píxeles de los dedos que tapan la pantalla del teléfono al hacer zoom,
 * manteniendo el resto de las manos y brazos 100 % sólidos y sin mostrar articulaciones internas.
 */
function clonarMateConRecorte(original: THREE.Object3D) {
  const copia = clone(original);
  const uniformes: UniformesRecorte = {
    uZoomMezcla: { value: 0 },
    uMatrizInvPantalla: { value: matrizInversaPantalla() },
  };

  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;
    const esManos = objeto.name === "manosAbuelita";
    const material = Array.isArray(objeto.material)
      ? objeto.material.map((m) => m.clone())
      : objeto.material.clone();
    const lista = Array.isArray(material) ? material : [material];
    lista.forEach((m) => {
      if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 0.92;
      if ("metalness" in m) (m as THREE.MeshStandardMaterial).metalness = 0;

      if (esManos) {
        m.transparent = true;
        // Mantiene escritura en profundidad y solo caras frontales: nunca se transparentan uniones internas
        m.depthWrite = true;
        m.side = THREE.FrontSide;
        m.customProgramCacheKey = () => "abuelita-manos-difuminado-pantalla-v1";
        m.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
          shader.uniforms.uZoomMezcla = uniformes.uZoomMezcla;
          shader.uniforms.uMatrizInvPantalla = uniformes.uMatrizInvPantalla;
          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec3 vPosMundoMano;")
            .replace(
              "#include <project_vertex>",
              "#include <project_vertex>\nvPosMundoMano = (modelMatrix * vec4(transformed, 1.0)).xyz;",
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              "#include <common>",
              `#include <common>
              varying vec3 vPosMundoMano;
              uniform float uZoomMezcla;
              uniform mat4 uMatrizInvPantalla;`,
            )
            .replace(
              "#include <dithering_fragment>",
              `
              if (uZoomMezcla > 0.001) {
                vec3 pLocal = (uMatrizInvPantalla * vec4(vPosMundoMano, 1.0)).xyz;
                // Empieza a difuminar suavemente desde antes de llegar al borde del celular
                // para que los dedos desaparezcan de forma gradual sin cortes abruptos
                vec2 distCaja = abs(pLocal.xy) - vec2(0.128, 0.22);
                float distMobil = length(max(distCaja, 0.0)) + min(max(distCaja.x, distCaja.y), 0.0);
                float mascara = smoothstep(-0.005, 0.155, distMobil);
                float alphaFinal = mix(1.0, mascara, uZoomMezcla);
                if (alphaFinal < 0.02) discard;
                gl_FragColor.a *= alphaFinal;
              }
              #include <dithering_fragment>`,
            );
        };
      }
    });
    objeto.material = material;
  });

  return { copia, uniformes };
}

/**
 * Modelo 3D de la abuelita (`abuelita.glb`) sosteniendo el celular normal con ambas manos.
 * Usa los ojos y la boca originales del modelo mediante morph targets (`feliz`, `sorprendida`, `parpadeo`),
 * y al hacer zoom difumina únicamente los dedos que invaden la pantalla, dejando el resto normal.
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
  const uniformesRef = useRef<UniformesRecorte | null>(null);

  const rig = useMemo(() => {
    const { copia: cuerpo, uniformes } = clonarMateConRecorte(scene);
    const buscar = (nombre: string) => {
      const objeto = cuerpo.getObjectByName(nombre);
      return objeto ? { objeto, base: objeto.quaternion.clone() } : null;
    };

    return {
      cuerpo,
      uniformes,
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
    uniformesRef.current = rig.uniformes;
    return () => {
      mallaCuerpoRef.current = null;
      uniformesRef.current = null;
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

    // Al hacer zoom pasando el hombro, oculta torso/cabeza y activa el difuminado solo sobre la pantalla
    const mallaCuerpo = mallaCuerpoRef.current;
    const mostrarCuerpo = camaraAvance < 1.32;
    if (mallaCuerpo && mallaCuerpo.visible !== mostrarCuerpo) {
      mallaCuerpo.visible = mostrarCuerpo;
    }

    if (uniformesRef.current) {
      uniformesRef.current.uZoomMezcla.value = tramoTrampa(camaraAvance, [1.35, 1.92]);
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const temblor = sinMovimiento ? 0 : Math.sin(t * 2.1) * 0.01;
    const sobresalto = sinMovimiento ? 0 : Math.max(pulsoError, alertaPulso) * 0.09;

    // Brazos doblados sosteniendo los costados del celular de forma natural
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
