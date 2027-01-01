"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Shared optimized café scene reused from The Snake. */
const MODELO_CAFETERIA = "/modelos/coffe_shop.glb";

/**
 * Translation and Y rotation of `coffe_shop.glb` that place the construction worker
 * at the origin facing `-Z`, right behind the wooden table and laptop.
 */
const DESPLAZAMIENTO_OBRERO: [number, number, number] = [-11.72, -2.18, 4.15];
const GIRO_OBRERO_Y = 0.346;
/** Worker waist pivot in `coffe_shop.glb` local coordinates for natural breathing/leaning. */
const PIVOTE_OBRERO_LOCAL: [number, number, number] = [11.72, 1.18, -4.15];

/** Material names belonging to the worker and cushion so they can be grouped, animated, and hidden on zoom. */
const MATERIALES_OBRERO = new Set([
  "Worker_Yellow",
  "Skin.007",
  "Moustache",
  "Black.015",
  "Grey.007",
  "Brown2.003",
  "Brown.007",
  "Worker_Vest",
  "LightBrown.001",
  "Eyebrows.002",
  "Eye.002",
  "lambert8SG",
]);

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

/**
 * Rotates the worker's two separated bare-arm vertex islands inside `Skin.007` downward and
 * slightly inward around their sleeve sockets so they rest naturally toward the laptop/table
 * instead of sticking horizontally into mid-air. Does not modify `coffe_shop.glb`.
 */
function reposarBrazosObrero(mallaSkin: THREE.Mesh): THREE.BufferGeometry {
  const geo = mallaSkin.geometry.clone();
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  if (!pos) return geo;

  const matMundo = new THREE.Matrix4()
    .makeRotationY(GIRO_OBRERO_Y)
    .multiply(new THREE.Matrix4().makeTranslation(...DESPLAZAMIENTO_OBRERO));
  const matInv = matMundo.clone().invert();
  const rotMundo = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), GIRO_OBRERO_Y);
  const rotInv = rotMundo.clone().invert();

  const pivoteIzq = new THREE.Vector3(0.44, 0.02, 0.05);
  const pivoteDer = new THREE.Vector3(-0.49, -0.02, 0.05);
  const giroIzq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, 0.2, 0.05, "YXZ"));
  const giroDer = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4, -0.18, -0.05, "YXZ"));

  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matMundo);

    let pivote: THREE.Vector3 | null = null;
    let giro: THREE.Quaternion | null = null;
    if (p.x > 0.28) {
      pivote = pivoteIzq;
      giro = giroIzq;
    } else if (p.x < -0.32) {
      pivote = pivoteDer;
      giro = giroDer;
    }

    if (!pivote || !giro) continue;

    p.sub(pivote).applyQuaternion(giro).add(pivote).applyMatrix4(matInv);
    pos.setXYZ(i, p.x, p.y, p.z);

    if (norm) {
      n.fromBufferAttribute(norm, i)
        .applyQuaternion(rotMundo)
        .applyQuaternion(giro)
        .applyQuaternion(rotInv)
        .normalize();
      norm.setXYZ(i, n.x, n.y, n.z);
    }
  }

  pos.needsUpdate = true;
  if (norm) norm.needsUpdate = true;
  geo.computeBoundingSphere();
  mallaSkin.geometry = geo;
  return geo;
}

/**
 * Clones `coffe_shop.glb` with matte materials, reposes the worker's arms at runtime,
 * and groups the worker meshes around his waist pivot so he can breathe and react smoothly.
 */
function clonarCafeteriaParaRata(original: THREE.Object3D) {
  const copia = clone(original);
  const pivoteObrero = new THREE.Group();
  pivoteObrero.name = "obreroCafeteria";
  pivoteObrero.position.set(...PIVOTE_OBRERO_LOCAL);

  const offsetObrero = new THREE.Group();
  offsetObrero.position.set(
    -PIVOTE_OBRERO_LOCAL[0],
    -PIVOTE_OBRERO_LOCAL[1],
    -PIVOTE_OBRERO_LOCAL[2],
  );
  pivoteObrero.add(offsetObrero);

  const mallasObrero: THREE.Mesh[] = [];
  const geometriasClonadas: THREE.BufferGeometry[] = [];

  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;

    const matOriginal = Array.isArray(objeto.material) ? objeto.material[0] : objeto.material;
    const nombreMat = matOriginal?.name ?? "";
    if (nombreMat && MATERIALES_OBRERO.has(nombreMat)) {
      mallasObrero.push(objeto);
      if (nombreMat === "Skin.007") {
        geometriasClonadas.push(reposarBrazosObrero(objeto));
      }
    }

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

  const padreObrero = mallasObrero[0]?.parent;
  if (padreObrero) {
    padreObrero.add(pivoteObrero);
    for (const malla of mallasObrero) {
      offsetObrero.add(malla);
    }
  }

  return { copia, pivoteObrero, geometriasClonadas };
}

/**
 * 3D café scene (`coffe_shop.glb`) adapted for The Rat:
 * - Reposes the worker's arms toward the table/laptop and animates subtle breathing and reactions.
 * - Replaces blocky furniture with rounded beveled cushions, tabletop, mug/saucer, wireless mouse,
 *   and soft contact shadows so every prop feels grounded.
 * - Hides the worker and armchair on final zoom so the laptop screen stays unobstructed.
 */
export default function ModeloCafeteriaRata({ escena }: ConEscenaTrampa) {
  const { scene } = useGLTF(MODELO_CAFETERIA, false);
  const grupo = useRef<THREE.Group>(null);
  const grupoSillon = useRef<THREE.Group>(null);
  const grupoAlertas = useRef<THREE.Group>(null);
  const refsAlertas = useRef<(THREE.Group | null)[]>([]);
  const obreroRef = useRef<THREE.Group | null>(null);
  const inclinacionObrero = useRef(0);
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

  const datosEscena = useMemo(() => clonarCafeteriaParaRata(scene), [scene]);

  useEffect(() => {
    obreroRef.current = datosEscena.pivoteObrero;

    return () => {
      obreroRef.current = null;
      Object.values(geometrias).forEach((g) => g.dispose());
      datosEscena.geometriasClonadas.forEach((g) => g.dispose());
      datosEscena.copia.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return;
        const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [datosEscena, geometrias]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, estaticaAvance, camaraAvance, fase, reaccion, alertaPulso } =
      escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;
    if (!visible) return;

    const obrero = obreroRef.current;
    const mostrarObrero = camaraAvance < 1.32;
    if (obrero && obrero.visible !== mostrarObrero) {
      obrero.visible = mostrarObrero;
    }
    if (grupoSillon.current && grupoSillon.current.visible !== mostrarObrero) {
      grupoSillon.current.visible = mostrarObrero;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;

    // Subtle breathing, forward lean toward the laptop, and calm recoil on alert.
    if (obrero && mostrarObrero) {
      const sobresalto = sinMovimiento ? 0 : alertaPulso * 0.055;
      const metaInclinacion =
        reaccion === "estafado" || reaccion === "error"
          ? 0.045
          : fase === "alerta" || fase === "viajeHombro" || fase === "hombro"
            ? -0.045 + sobresalto
            : -0.02;
      inclinacionObrero.current = sinMovimiento
        ? metaInclinacion
        : THREE.MathUtils.damp(inclinacionObrero.current, metaInclinacion, 4.5, delta);

      const respiracion = sinMovimiento ? 0 : Math.sin(t * 1.6) * 0.008;
      const vaivenY = sinMovimiento ? 0 : Math.sin(t * 0.72) * 0.015;
      obrero.position.set(
        PIVOTE_OBRERO_LOCAL[0],
        PIVOTE_OBRERO_LOCAL[1] + respiracion,
        PIVOTE_OBRERO_LOCAL[2],
      );
      obrero.rotation.set(inclinacionObrero.current + respiracion * 1.4, vaivenY, 0);
    }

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
      {/* Original café aligned to the worker facing -Z */}
      <group rotation-y={GIRO_OBRERO_Y}>
        <primitive object={datosEscena.copia} position={DESPLAZAMIENTO_OBRERO} />
      </group>

      {/* Rounded low-poly blue armchair with contoured cushions, tilted backrest, and contact shadow */}
      <group ref={grupoSillon} position={[-0.04, 0, 0.26]}>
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
