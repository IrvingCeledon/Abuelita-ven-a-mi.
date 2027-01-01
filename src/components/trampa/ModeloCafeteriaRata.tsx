"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Shared optimized café scene reused from The Snake (without the old worker). */
const MODELO_CAFETERIA = "/modelos/coffe_shop.glb";
/** Dedicated Blender-rigged original construction worker aligned to The Rat scene. */
const MODELO_OBRERO = "/modelos/obrero.glb";

/**
 * Translation and Y rotation of `coffe_shop.glb` that place the café seating corner
 * at the origin facing `-Z`, right behind the wooden table and laptop.
 */
const DESPLAZAMIENTO_OBRERO: [number, number, number] = [-11.72, -2.18, 4.15];
const GIRO_OBRERO_Y = 0.346;

/** Forward seating nudge so the worker's hands comfortably reach the laptop keyboard. */
const POSICION_OBRERO: [number, number, number] = [0, 0, -0.22];

/** Subtle typing cadence inspired by `portada/Estafador.tsx`, applied only during `calma`. */
const TECLEO = { rapidez: 11.2, fuerzaMano: 0.075, fuerzaAntebrazo: 0.022 };

/** 3D virus warning icons floating over the laptop during the initial alert. */
const ALERTAS_VIRUS_CONFIG = [
  { x: -0.04, yBase: 0.14, z: -1.52, escala: 0.14, color: "#F24464", fase: 0.0, altura: 0.32 },
  { x: -0.34, yBase: 0.22, z: -1.46, escala: 0.105, color: "#F29B38", fase: 1.3, altura: 0.36 },
  { x: 0.28, yBase: 0.2, z: -1.48, escala: 0.11, color: "#6FA3D8", fase: 2.5, altura: 0.34 },
  { x: -0.2, yBase: 0.42, z: -1.58, escala: 0.085, color: "#FF6B57", fase: 3.8, altura: 0.3 },
  { x: 0.16, yBase: 0.44, z: -1.44, escala: 0.09, color: "#F29B38", fase: 5.0, altura: 0.28 },
] as const;

/** Builds a centered rounded beveled block for organic cushions, armrests, and tabletops. */
function crearBloqueRedondeado(
  ancho: number,
  alto: number,
  profundidad: number,
  radio: number,
  bisel: number,
): THREE.ExtrudeGeometry {
  const hw = ancho / 2;
  const hh = alto / 2;
  const r = Math.min(radio, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, profundidad - bisel * 2),
    bevelEnabled: true,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** Creates a hollow low-poly 3D warning triangle matching the café aesthetic. */
function crearGeometriaTrianguloAlerta(): THREE.ExtrudeGeometry {
  const r = 0.72;
  const forma = new THREE.Shape();
  forma.moveTo(0, r);
  forma.lineTo(-r * 0.92, -r * 0.65);
  forma.lineTo(r * 0.92, -r * 0.65);
  forma.closePath();

  const hueco = new THREE.Path();
  const ri = 0.38;
  hueco.moveTo(0, ri * 0.85);
  hueco.lineTo(ri * 0.82, -ri * 0.62);
  hueco.lineTo(-ri * 0.82, -ri * 0.62);
  hueco.closePath();
  forma.holes.push(hueco);

  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/** Clones a GLTF scene with consistent matte materials while keeping skeletons intact. */
function clonarEscenaMate(original: THREE.Object3D) {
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
 * 3D café scene (`coffe_shop.glb`) paired with the Blender-rigged worker (`obrero.glb`) for The Rat:
 * - Poses `obreroClavicula*`, `obreroBrazo*`, `obreroAntebrazo*`, `obreroMano*`, `obreroTorso`,
 *   and `obreroCabeza` so the shoulders drop smoothly and both palms face down over the laptop keys.
 * - Animates subtle breathing, light typing during `calma`, and a surprised pause on alert.
 * - Hides the worker, back cushion, and `grupoSillon` when zooming into the laptop.
 */
export default function ModeloCafeteriaRata({ escena }: ConEscenaTrampa) {
  const { scene: escenaCafeOriginal } = useGLTF(MODELO_CAFETERIA, false);
  const { scene: escenaObreroOriginal } = useGLTF(MODELO_OBRERO, false);
  const grupo = useRef<THREE.Group>(null);
  const grupoObrero = useRef<THREE.Group>(null);
  const grupoSillon = useRef<THREE.Group>(null);
  const grupoAlertas = useRef<THREE.Group>(null);
  const refsAlertas = useRef<(THREE.Group | null)[]>([]);
  const cojinRef = useRef<THREE.Object3D | null>(null);
  const giro = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());
  const mezclaSorpresa = useRef(0);
  const progresoAlertas = useRef(0);

  const geometrias = useMemo(
    () => ({
      triangulo: crearGeometriaTrianguloAlerta(),
      asiento: crearBloqueRedondeado(1.48, 0.36, 1.12, 0.14, 0.055),
      baseSillon: crearBloqueRedondeado(1.64, 0.16, 1.2, 0.08, 0.025),
      respaldo: crearBloqueRedondeado(1.62, 1.14, 0.28, 0.16, 0.055),
      cojinLumbar: crearBloqueRedondeado(1.18, 0.42, 0.16, 0.14, 0.05),
      brazoSillon: crearBloqueRedondeado(0.24, 0.68, 1.18, 0.09, 0.04),
      cubiertaMesa: crearBloqueRedondeado(1.62, 0.92, 0.08, 0.11, 0.022),
      marcoMesa: crearBloqueRedondeado(1.44, 0.74, 0.08, 0.07, 0.015),
      mouse: crearBloqueRedondeado(0.082, 0.128, 0.032, 0.034, 0.012),
    }),
    [],
  );

  const escenaCafeteria = useMemo(
    () => clonarEscenaMate(escenaCafeOriginal),
    [escenaCafeOriginal],
  );

  const rig = useMemo(() => {
    const escenaObrero = clonarEscenaMate(escenaObreroOriginal);
    const buscar = (nombre: string) => {
      const objeto = escenaObrero.getObjectByName(nombre);
      return objeto ? { objeto, base: objeto.quaternion.clone() } : null;
    };

    return {
      escenaObrero,
      torso: buscar("obreroTorso"),
      cabeza: buscar("obreroCabeza"),
      claviculaL: buscar("obreroClaviculaL"),
      brazoL: buscar("obreroBrazoL"),
      antebrazoL: buscar("obreroAntebrazoL"),
      manoL: buscar("obreroManoL"),
      claviculaR: buscar("obreroClaviculaR"),
      brazoR: buscar("obreroBrazoR"),
      antebrazoR: buscar("obreroAntebrazoR"),
      manoR: buscar("obreroManoR"),
    };
  }, [escenaObreroOriginal]);

  useEffect(() => {
    cojinRef.current = escenaCafeteria.getObjectByName("cojinObrero") ?? null;

    return () => {
      cojinRef.current = null;
      Object.values(geometrias).forEach((g) => g.dispose());
      [escenaCafeteria, rig.escenaObrero].forEach((raiz) => {
        raiz.traverse((objeto) => {
          if (!(objeto instanceof THREE.Mesh)) return;
          const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
          lista.forEach((m) => m.dispose());
        });
      });
    };
  }, [escenaCafeteria, rig, geometrias]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, estaticaAvance, camaraAvance, fase, reaccion, alertaPulso } =
      escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;
    if (!visible) return;

    const mostrarObrero = camaraAvance < 1.32;
    if (grupoObrero.current && grupoObrero.current.visible !== mostrarObrero) {
      grupoObrero.current.visible = mostrarObrero;
    }
    if (cojinRef.current && cojinRef.current.visible !== mostrarObrero) {
      cojinRef.current.visible = mostrarObrero;
    }
    if (grupoSillon.current && grupoSillon.current.visible !== mostrarObrero) {
      grupoSillon.current.visible = mostrarObrero;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;
    const sorprendido =
      fase === "alerta" ||
      fase === "viajeHombro" ||
      fase === "hombro" ||
      reaccion === "estafado" ||
      reaccion === "error";
    const metaSorpresa = sorprendido ? 1 : 0;
    mezclaSorpresa.current = sinMovimiento
      ? metaSorpresa
      : THREE.MathUtils.damp(mezclaSorpresa.current, metaSorpresa, 5.2, delta);

    const s = mezclaSorpresa.current;
    const sobresalto = sinMovimiento ? 0 : alertaPulso * 0.055;
    const respiracion = sinMovimiento ? 0 : Math.sin(t * 1.45) * 0.012;
    const tecleando = !sinMovimiento && fase === "calma";

    const aplicar = (
      hueso: { objeto: THREE.Object3D; base: THREE.Quaternion } | null,
      rx: number,
      ry: number,
      rz: number,
    ) => {
      if (!hueso) return;
      // Three.js ZXY matches Blender YXZ (Y pronation first, X pitch, Z inward swing).
      euler.current.set(rx, ry, rz, "ZXY");
      hueso.objeto.quaternion
        .copy(hueso.base)
        .multiply(giro.current.setFromEuler(euler.current));
    };

    // Gentle forward lean while typing; straightens slightly on alert.
    aplicar(rig.torso, THREE.MathUtils.lerp(-0.15, -0.04, s) + sobresalto + respiracion, 0, 0);

    // Head looks down toward the laptop screen, then lifts slightly toward the warning pop-up.
    const cabeceo =
      THREE.MathUtils.lerp(-0.18, -0.06, s) + (sinMovimiento ? 0 : Math.sin(t * 0.9) * 0.018);
    const giroMirada = sinMovimiento ? 0 : Math.sin(t * 0.55) * 0.03 * (1 - s * 0.65);
    aplicar(rig.cabeza, cabeceo, giroMirada, 0);

    // Alternating key taps during `calma`; both hands pause and lift gently on alert.
    const pulsoIzq = tecleando ? Math.max(0, Math.sin(t * TECLEO.rapidez)) : 0;
    const pulsoDer = tecleando ? Math.max(0, Math.sin(t * (TECLEO.rapidez + 2.1) + 1.9)) : 0;
    const levanta = s * 0.13 + sobresalto * 0.8;

    // Left arm (-X): relaxed dropped clavicle, bent elbow, pronated forearm & downward palm over keys.
    aplicar(rig.claviculaL, -0.17 + s * 0.03, 0, -0.08);
    aplicar(rig.brazoL, -0.16 + s * 0.04, 0, -0.04);
    aplicar(
      rig.antebrazoL,
      -0.49 + levanta + pulsoIzq * TECLEO.fuerzaAntebrazo,
      0.8,
      -0.24 + s * 0.04,
    );
    aplicar(rig.manoL, 0.46 - pulsoIzq * TECLEO.fuerzaMano + s * 0.06, 0.76, 0.06);

    // Right arm (+X): symmetric relaxed posture with downward palm over the right keyboard half.
    aplicar(rig.claviculaR, -0.21 + s * 0.03, 0, 0.08);
    aplicar(rig.brazoR, -0.16 + s * 0.04, 0, 0.04);
    aplicar(
      rig.antebrazoR,
      -0.61 + levanta + pulsoDer * TECLEO.fuerzaAntebrazo,
      -0.8,
      0.18 - s * 0.04,
    );
    aplicar(rig.manoR, 0.56 - pulsoDer * TECLEO.fuerzaMano + s * 0.06, -0.76, -0.06);

    const alertasActivas =
      fase === "alerta" || fase === "viajeHombro" || fase === "hombro" || fase === "viajeZoom";
    const metaAlertas = alertasActivas ? 1 - tramoTrampa(camaraAvance, [1.1, 1.5]) : 0;
    progresoAlertas.current = sinMovimiento
      ? 0
      : THREE.MathUtils.damp(progresoAlertas.current, metaAlertas, 5.5, delta);

    if (grupoAlertas.current) {
      const visibilidad = progresoAlertas.current;
      grupoAlertas.current.visible = visibilidad > 0.01;
      if (visibilidad > 0.01) {
        refsAlertas.current.forEach((nodo, idx) => {
          if (!nodo) return;
          const cfg = ALERTAS_VIRUS_CONFIG[idx];
          const ciclo = (t * 0.48 + cfg.fase * 0.16) % 1;
          const subida = Math.sin(ciclo * Math.PI);
          const escalaPulso = cfg.escala * visibilidad * (0.7 + 0.38 * subida);
          nodo.position.set(
            cfg.x + Math.sin(t * 1.6 + cfg.fase) * 0.045,
            cfg.yBase + ciclo * cfg.altura,
            cfg.z + Math.cos(t * 1.2 + cfg.fase) * 0.035,
          );
          nodo.rotation.set(
            Math.sin(t * 1.4 + cfg.fase) * 0.12,
            t * 0.95 + cfg.fase,
            Math.cos(t * 1.1 + cfg.fase) * 0.08,
          );
          nodo.scale.setScalar(Math.max(0.001, escalaPulso));
        });
      }
    }
  });

  return (
    <group ref={grupo}>
      {/* Original café aligned to the seating corner facing -Z */}
      <group rotation-y={GIRO_OBRERO_Y}>
        <primitive object={escenaCafeteria} position={DESPLAZAMIENTO_OBRERO} />
      </group>

      {/* Dedicated Blender-rigged worker seated behind the wooden table and laptop */}
      <group ref={grupoObrero} position={POSICION_OBRERO}>
        <primitive object={rig.escenaObrero} />
      </group>

      {/* Rounded low-poly blue armchair with contoured cushions, tilted backrest, and contact shadow */}
      <group ref={grupoSillon} position={[-0.04, 0, 0.04]}>
        <mesh position={[0, -2.125, 0.04]} rotation-x={-Math.PI / 2} scale={[1.15, 0.88, 1]}>
          <circleGeometry args={[0.96, 24]} />
          <meshBasicMaterial color="#0F0A07" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <mesh geometry={geometrias.asiento} position={[0, -1.36, -0.02]}>
          <meshStandardMaterial color="#364F68" roughness={0.9} metalness={0.02} />
        </mesh>
        <mesh geometry={geometrias.baseSillon} position={[0, -1.62, 0.02]}>
          <meshStandardMaterial color="#26394D" roughness={0.92} metalness={0.02} />
        </mesh>
        <mesh geometry={geometrias.respaldo} position={[0, -0.84, 0.62]} rotation-x={0.14}>
          <meshStandardMaterial color="#2E445B" roughness={0.9} metalness={0.02} />
        </mesh>
        <mesh geometry={geometrias.cojinLumbar} position={[0, -1.04, 0.45]} rotation-x={0.16}>
          <meshStandardMaterial color="#405D78" roughness={0.88} metalness={0.02} />
        </mesh>
        <mesh geometry={geometrias.brazoSillon} position={[0.78, -1.12, 0.02]}>
          <meshStandardMaterial color="#2C4157" roughness={0.9} metalness={0.02} />
        </mesh>
        <mesh geometry={geometrias.brazoSillon} position={[-0.78, -1.12, 0.02]}>
          <meshStandardMaterial color="#2C4157" roughness={0.9} metalness={0.02} />
        </mesh>
        {[
          [-0.66, -1.91, -0.44, 0.06, -0.06],
          [0.66, -1.91, -0.44, 0.06, 0.06],
          [-0.66, -1.91, 0.48, -0.06, -0.06],
          [0.66, -1.91, 0.48, -0.06, 0.06],
        ].map(([px, py, pz, rx, rz]) => (
          <mesh key={`${px}-${pz}`} position={[px, py, pz]} rotation={[rx, 0, rz]}>
            <cylinderGeometry args={[0.044, 0.028, 0.45, 10]} />
            <meshStandardMaterial color="#34261E" roughness={0.84} metalness={0.06} />
          </mesh>
        ))}
      </group>

      {/* Beveled wooden café table with props and grounded contact shadows */}
      <group position={[-0.04, 0, -1.44]}>
        <mesh position={[0, -2.125, 0]} rotation-x={-Math.PI / 2} scale={[1.22, 0.78, 1]}>
          <circleGeometry args={[0.92, 24]} />
          <meshBasicMaterial color="#0F0A07" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        {/* Rounded tabletop whose top face sits flush at y = -0.62 */}
        <mesh geometry={geometrias.cubiertaMesa} position={[0, -0.66, 0]} rotation-x={Math.PI / 2}>
          <meshStandardMaterial color="#764C34" roughness={0.84} metalness={0.03} />
        </mesh>
        <mesh geometry={geometrias.marcoMesa} position={[0, -0.74, 0]} rotation-x={Math.PI / 2}>
          <meshStandardMaterial color="#523220" roughness={0.88} metalness={0.02} />
        </mesh>
        {/* Tapered cylindrical wooden legs */}
        {[
          [-0.63, -1.44, -0.31],
          [0.63, -1.44, -0.31],
          [-0.63, -1.44, 0.31],
          [0.63, -1.44, 0.31],
        ].map(([px, py, pz]) => (
          <mesh key={`${px}-${pz}`} position={[px, py, pz]}>
            <cylinderGeometry args={[0.042, 0.03, 1.38, 10]} />
            <meshStandardMaterial color="#4A2D1C" roughness={0.88} metalness={0.03} />
          </mesh>
        ))}

        {/* Ceramic coffee mug + saucer + contact shadow */}
        <group position={[0.56, -0.62, 0.14]}>
          <mesh position={[0, 0.002, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.125, 20]} />
            <meshBasicMaterial color="#120A06" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.112, 0.088, 0.018, 20]} />
            <meshStandardMaterial color="#E6DCCE" roughness={0.68} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.07, 0.054, 0.16, 18]} />
            <meshStandardMaterial color="#D68B46" roughness={0.72} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.168, 0]}>
            <cylinderGeometry args={[0.062, 0.062, 0.012, 18]} />
            <meshStandardMaterial color="#361E11" roughness={0.45} metalness={0.05} />
          </mesh>
          <mesh position={[0.072, 0.098, 0]} rotation-z={Math.PI / 2}>
            <torusGeometry args={[0.042, 0.012, 10, 16, Math.PI]} />
            <meshStandardMaterial color="#D68B46" roughness={0.72} metalness={0.05} />
          </mesh>
        </group>

        {/* Compact wireless mouse beside the laptop with scroll wheel and contact shadow */}
        <group position={[-0.45, -0.62, 0.13]} rotation-y={0.14}>
          <mesh position={[0, 0.002, 0]} rotation-x={-Math.PI / 2} scale={[0.8, 1.18, 1]}>
            <circleGeometry args={[0.068, 16]} />
            <meshBasicMaterial color="#120A06" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          <mesh geometry={geometrias.mouse} position={[0, 0.018, 0]} rotation-x={Math.PI / 2}>
            <meshStandardMaterial color="#2C323E" roughness={0.55} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.036, -0.026]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.007, 0.007, 0.01, 10]} />
            <meshStandardMaterial color="#14181F" roughness={0.8} metalness={0.1} />
          </mesh>
        </group>
      </group>

      {/* 3D virus warning triangles pulsing over the laptop */}
      <group ref={grupoAlertas} visible={false}>
        {ALERTAS_VIRUS_CONFIG.map((cfg, idx) => (
          <group
            key={cfg.fase}
            ref={(nodo) => {
              refsAlertas.current[idx] = nodo;
            }}
            position={[cfg.x, cfg.yBase, cfg.z]}
          >
            <mesh geometry={geometrias.triangulo}>
              <meshStandardMaterial
                color={cfg.color}
                emissive={cfg.color}
                emissiveIntensity={0.42}
                roughness={0.42}
                metalness={0.08}
              />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[0.14, 0.36, 0.22]} />
              <meshStandardMaterial
                color="#FBF3E6"
                emissive="#FBF3E6"
                emissiveIntensity={0.35}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <boxGeometry args={[0.14, 0.14, 0.22]} />
              <meshStandardMaterial
                color="#FBF3E6"
                emissive="#FBF3E6"
                emissiveIntensity={0.35}
                roughness={0.4}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

useGLTF.preload(MODELO_CAFETERIA, false);
