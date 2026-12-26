"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Modelo optimizado de la cafetería con la persona sentada en la barra riggeada (`personaBarra`). */
const MODELO_CAFETERIA = "/modelos/coffe_shop.glb";

/**
 * Desplazamiento vertical de la cafetería para que las manos de `personaBarra`
 * queden a la altura del celular (`Y ≈ -0.03`) y su rostro en `Y ≈ +0.55`.
 */
const POSICION_CAFETERIA: [number, number, number] = [0, -2.18, 0];

/** Configuración de los 5 corazones 3D que brotan encima de la persona al recibir el mensaje. */
const CORAZONES_CONFIG = [
  { x: 0.0, yBase: 1.06, z: -0.05, escala: 0.145, color: "#F24464", fase: 0.0, altura: 0.34 },
  { x: -0.26, yBase: 1.18, z: -0.14, escala: 0.105, color: "#FF758F", fase: 1.4, altura: 0.42 },
  { x: 0.27, yBase: 1.15, z: -0.02, escala: 0.115, color: "#FF9EB0", fase: 2.6, altura: 0.38 },
  { x: -0.14, yBase: 1.38, z: 0.08, escala: 0.085, color: "#FF6B8A", fase: 3.9, altura: 0.36 },
  { x: 0.16, yBase: 1.42, z: -0.12, escala: 0.09, color: "#F29B38", fase: 5.1, altura: 0.32 },
] as const;

/** Crea una geometría 3D limpia de corazón extruido (sin depender de archivos extra). */
function crearGeometriaCorazon(): THREE.ExtrudeGeometry {
  const forma = new THREE.Shape();
  forma.moveTo(0, -0.55);
  forma.bezierCurveTo(0.05, -0.55, 0.72, -0.1, 0.72, 0.36);
  forma.bezierCurveTo(0.72, 0.72, 0.38, 0.92, 0.12, 0.72);
  forma.bezierCurveTo(0.03, 0.65, 0.0, 0.56, 0.0, 0.48);
  forma.bezierCurveTo(0.0, 0.56, -0.03, 0.65, -0.12, 0.72);
  forma.bezierCurveTo(-0.38, 0.92, -0.72, 0.72, -0.72, 0.36);
  forma.bezierCurveTo(-0.72, -0.1, -0.05, -0.55, 0, -0.55);

  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

/** Clona la escena de la cafetería manteniendo materiales mates uniformes. */
function clonarCafeteriaMate(original: THREE.Object3D) {
  const copia = clone(original);
  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;
    const mat = Array.isArray(objeto.material)
      ? objeto.material.map((m) => m.clone())
      : objeto.material.clone();
    const lista = Array.isArray(mat) ? mat : [mat];
    lista.forEach((m) => {
      if ("roughness" in m) (m as THREE.MeshStandardMaterial).roughness = 0.9;
      if ("metalness" in m) (m as THREE.MeshStandardMaterial).metalness = 0.02;
    });
    objeto.material = mat;
  });
  return copia;
}

/**
 * Escena 3D de la cafetería (`coffe_shop.glb`) para la trampa de La Serpiente:
 * - Anima a la persona sentada en la barra (`personaBarra`) sosteniendo el teléfono en su mano derecha.
 * - Muestra corazones 3D flotantes y pulso cálido encima de ella cuando llega el primer mensaje de "Alex".
 * - Oculta el cuerpo de la persona al hacer el cambio de escena hacia el primer plano del celular.
 */
export default function ModeloCafeteria({ escena }: ConEscenaTrampa) {
  const { scene } = useGLTF(MODELO_CAFETERIA, false);
  const grupo = useRef<THREE.Group>(null);
  const grupoCorazones = useRef<THREE.Group>(null);
  const refsCorazones = useRef<(THREE.Mesh | null)[]>([]);
  const giro = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const inclinacion = useRef(0);
  const miradaAbajo = useRef(0);
  const progresoCorazones = useRef(0);
  const personaRef = useRef<THREE.Object3D | null>(null);

  const geometriaCorazon = useMemo(() => crearGeometriaCorazon(), []);

  const rig = useMemo(() => {
    const escenaClonada = clonarCafeteriaMate(scene);
    const buscar = (nombre: string) => {
      const objeto = escenaClonada.getObjectByName(nombre);
      return objeto ? { objeto, base: objeto.quaternion.clone() } : null;
    };

    return {
      escenaClonada,
      torso: buscar("torso"),
      cabeza: buscar("cabeza"),
      brazoL: buscar("brazoL"),
      brazoR: buscar("brazoR"),
      antebrazoR: buscar("antebrazoR"),
      manoR: buscar("manoR"),
    };
  }, [scene]);

  useEffect(() => {
    personaRef.current = rig.escenaClonada.getObjectByName("personaBarra") ?? null;
    return () => {
      personaRef.current = null;
      geometriaCorazon.dispose();
      rig.escenaClonada.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return;
        const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [rig, geometriaCorazon]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, estaticaAvance, camaraAvance, fase, reaccion, pulsoError, alertaPulso } =
      escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;
    if (!visible) return;

    // Al hacer zoom hacia la pantalla del celular, oculta la silueta de la persona para no obstruir la cámara
    const persona = personaRef.current;
    const mostrarPersona = camaraAvance < 1.36;
    if (persona && persona.visible !== mostrarPersona) {
      persona.visible = mostrarPersona;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const respiracion = sinMovimiento ? 0 : Math.sin(t * 1.45) * 0.012;
    const sobresalto = sinMovimiento ? 0 : Math.max(pulsoError, alertaPulso) * 0.06;

    // Postura del torso: ligeramente inclinada hacia su teléfono al leer, o hacia atrás ante tensión
    const metaInclinacion =
      reaccion === "estafado"
        ? -0.07
        : reaccion === "error"
          ? -0.04
          : fase === "alerta" || fase === "viajeHombro" || fase === "hombro"
            ? 0.045
            : 0.02;
    inclinacion.current = sinMovimiento
      ? metaInclinacion
      : THREE.MathUtils.damp(inclinacion.current, metaInclinacion, 4.8, delta);

    if (rig.torso) {
      euler.current.set(inclinacion.current + respiracion, 0, 0);
      rig.torso.objeto.quaternion
        .copy(rig.torso.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    // Cabeza: gira y baja suavemente hacia su teléfono en la mano derecha cuando llega la notificación
    const viendoTelefono = fase !== "estatica" && fase !== "calma";
    const metaMirada = viendoTelefono ? 0.24 : 0.06;
    miradaAbajo.current = sinMovimiento
      ? metaMirada
      : THREE.MathUtils.damp(miradaAbajo.current, metaMirada, 5.2, delta);

    if (rig.cabeza) {
      const giroMirada = viendoTelefono ? -0.14 : sinMovimiento ? 0 : Math.sin(t * 0.75) * 0.06;
      const ladeado = viendoTelefono
        ? sinMovimiento
          ? -0.04
          : -0.04 + Math.sin(t * 1.3) * 0.025
        : 0;
      euler.current.set(miradaAbajo.current - sobresalto * 0.35, giroMirada, ladeado);
      rig.cabeza.objeto.quaternion
        .copy(rig.cabeza.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    // Brazo derecho levantado suavemente para acunar el teléfono sobre la barra
    if (rig.brazoR) {
      const pulsoMano = sinMovimiento ? 0 : Math.sin(t * 1.9) * 0.008;
      euler.current.set(0.08 + pulsoMano, -0.06, -0.04);
      rig.brazoR.objeto.quaternion
        .copy(rig.brazoR.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.antebrazoR) {
      euler.current.set(0.18 + sobresalto * 0.25, -0.1, 0.06);
      rig.antebrazoR.objeto.quaternion
        .copy(rig.antebrazoR.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }
    if (rig.manoR) {
      euler.current.set(0.12, -0.08, 0.14);
      rig.manoR.objeto.quaternion
        .copy(rig.manoR.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    // Brazo izquierdo descansando relajado sobre la barra
    if (rig.brazoL) {
      const vaivenIzq = sinMovimiento ? 0 : Math.sin(t * 1.2) * 0.006;
      euler.current.set(vaivenIzq, 0, 0);
      rig.brazoL.objeto.quaternion
        .copy(rig.brazoL.base)
        .multiply(giro.current.setFromEuler(euler.current));
    }

    // Corazones 3D flotando sobre la persona durante alerta y zoom (se disuelven al cambiar al teléfono)
    const corazonesActivos =
      fase === "alerta" || fase === "viajeHombro" || fase === "hombro" || fase === "viajeZoom";
    const metaCorazones = corazonesActivos ? 1 - tramoTrampa(camaraAvance, [1.12, 1.52]) : 0;
    progresoCorazones.current = sinMovimiento
      ? 0
      : THREE.MathUtils.damp(progresoCorazones.current, metaCorazones, 5.5, delta);

    if (grupoCorazones.current) {
      const visibilidad = progresoCorazones.current;
      grupoCorazones.current.visible = visibilidad > 0.01;
      if (visibilidad > 0.01) {
        refsCorazones.current.forEach((malla, idx) => {
          if (!malla) return;
          const cfg = CORAZONES_CONFIG[idx];
          // Ciclo ascendente suave para cada corazón
          const ciclo = (t * 0.42 + cfg.fase * 0.16) % 1;
          const subida = Math.sin(ciclo * Math.PI);
          const escalaPulso = cfg.escala * visibilidad * (0.65 + 0.45 * subida);
          malla.position.set(
            cfg.x + Math.sin(t * 1.3 + cfg.fase) * 0.05,
            cfg.yBase + ciclo * cfg.altura,
            cfg.z + Math.cos(t * 1.1 + cfg.fase) * 0.04,
          );
          malla.rotation.set(
            Math.sin(t * 1.2 + cfg.fase) * 0.14,
            t * 0.75 + cfg.fase,
            Math.cos(t * 1.0 + cfg.fase) * 0.1,
          );
          malla.scale.setScalar(Math.max(0.001, escalaPulso));
        });
      }
    }
  });

  return (
    <group ref={grupo}>
      <group position={POSICION_CAFETERIA}>
        <primitive object={rig.escenaClonada} />
      </group>
      {/* Corazones 3D flotando sobre la cabeza de la persona sentada en la barra */}
      <group ref={grupoCorazones} visible={false}>
        {CORAZONES_CONFIG.map((cfg, idx) => (
          <mesh
            key={cfg.fase}
            ref={(nodo) => {
              refsCorazones.current[idx] = nodo;
            }}
            geometry={geometriaCorazon}
            position={[cfg.x, cfg.yBase, cfg.z]}
          >
            <meshStandardMaterial
              color={cfg.color}
              emissive={cfg.color}
              emissiveIntensity={0.32}
              roughness={0.45}
              metalness={0.05}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

useGLTF.preload(MODELO_CAFETERIA, false);
