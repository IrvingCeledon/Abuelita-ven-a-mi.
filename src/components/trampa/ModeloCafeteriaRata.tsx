"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import type { ConEscenaTrampa } from "./estadoTrampa";

/** Reutilizamos el mismo modelo optimizado de la cafetería que en La Serpiente. */
const MODELO_CAFETERIA = "/modelos/coffe_shop.glb";

/**
 * Desplazamiento y giro de `coffe_shop.glb` para centrar al constructor en el origen
 * mirando hacia `-Z`, frente a su mesa con la laptop.
 */
const DESPLAZAMIENTO_OBRERO: [number, number, number] = [-11.72, -2.18, 4.15];
const GIRO_OBRERO_Y = 0.346;

/** Materiales pertenecientes al constructor (y el cojín detrás de su espalda) para ocultarlos al hacer zoom. */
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

/** Configuración de los 5 iconos 3D de alerta de virus que brotan sobre la laptop. */
const ALERTAS_VIRUS_CONFIG = [
  { x: -0.04, yBase: 0.14, z: -1.52, escala: 0.14, color: "#F24464", fase: 0.0, altura: 0.32 },
  { x: -0.34, yBase: 0.22, z: -1.46, escala: 0.105, color: "#F29B38", fase: 1.3, altura: 0.36 },
  { x: 0.28, yBase: 0.2, z: -1.48, escala: 0.11, color: "#6FA3D8", fase: 2.5, altura: 0.34 },
  { x: -0.2, yBase: 0.42, z: -1.58, escala: 0.085, color: "#FF6B57", fase: 3.8, altura: 0.3 },
  { x: 0.16, yBase: 0.44, z: -1.44, escala: 0.09, color: "#F29B38", fase: 5.0, altura: 0.28 },
] as const;

/** Crea un triángulo de advertencia 3D limpio (misma estética low-poly que los corazones de La Serpiente). */
function crearGeometriaTrianguloAlerta(): THREE.ExtrudeGeometry {
  const r = 0.72;
  const forma = new THREE.Shape();
  forma.moveTo(0, r);
  forma.lineTo(-r * 0.92, -r * 0.65);
  forma.lineTo(r * 0.92, -r * 0.65);
  forma.closePath();

  // Hueco triangular interior para que el icono de advertencia se lea claro desde cualquier ángulo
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

/** Clona `coffe_shop.glb` con materiales mates y agrupa las mallas del constructor para ocultarlas al acercar la cámara. */
function clonarCafeteriaParaRata(original: THREE.Object3D) {
  const copia = clone(original);
  const grupoObrero = new THREE.Group();
  grupoObrero.name = "obreroCafeteria";
  const mallasObrero: THREE.Mesh[] = [];

  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;

    const matOriginal = Array.isArray(objeto.material) ? objeto.material[0] : objeto.material;
    if (matOriginal?.name && MATERIALES_OBRERO.has(matOriginal.name)) {
      mallasObrero.push(objeto);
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
    padreObrero.add(grupoObrero);
    for (const malla of mallasObrero) {
      grupoObrero.add(malla);
    }
  }

  return copia;
}

/**
 * Escena 3D de la cafetería (`coffe_shop.glb`) reutilizada para la trampa de La Rata:
 * - Centra la vista en el constructor sentado en la zona de sillones.
 * - Completa su sillón azul (a juego con el sillón vecino) y la mesa de madera frente a él para la laptop.
 * - Muestra triángulos de advertencia 3D pulsando sobre la laptop cuando salta el aviso falso de virus.
 * - Oculta al constructor y su sillón al acercarse a la pantalla de la laptop para dejar la vista despejada.
 */
export default function ModeloCafeteriaRata({ escena }: ConEscenaTrampa) {
  const { scene } = useGLTF(MODELO_CAFETERIA, false);
  const grupo = useRef<THREE.Group>(null);
  const grupoSillon = useRef<THREE.Group>(null);
  const grupoAlertas = useRef<THREE.Group>(null);
  const refsAlertas = useRef<(THREE.Group | null)[]>([]);
  const obreroRef = useRef<THREE.Object3D | null>(null);
  const progresoAlertas = useRef(0);

  const geometriaTriangulo = useMemo(() => crearGeometriaTrianguloAlerta(), []);

  const escenaClonada = useMemo(() => clonarCafeteriaParaRata(scene), [scene]);

  useEffect(() => {
    obreroRef.current = escenaClonada.getObjectByName("obreroCafeteria") ?? null;

    return () => {
      obreroRef.current = null;
      geometriaTriangulo.dispose();
      escenaClonada.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return;
        const lista = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        lista.forEach((m) => m.dispose());
      });
    };
  }, [escenaClonada, geometriaTriangulo]);

  useFrame(({ clock }, delta) => {
    const { sinMovimiento, estaticaAvance, camaraAvance, fase } = escena.current;
    const visible = sinMovimiento || estaticaAvance >= GUION_ESTATICA.cambioEscena;
    if (grupo.current) grupo.current.visible = visible;
    if (!visible) return;

    // Al hacer zoom directo hacia la pantalla de la laptop, oculta al obrero y su sillón para evitar obstrucciones
    const obrero = obreroRef.current;
    const mostrarObrero = camaraAvance < 1.32;
    if (obrero && obrero.visible !== mostrarObrero) {
      obrero.visible = mostrarObrero;
    }
    if (grupoSillon.current && grupoSillon.current.visible !== mostrarObrero) {
      grupoSillon.current.visible = mostrarObrero;
    }

    const t = sinMovimiento ? 0 : clock.elapsedTime;

    // Triángulos de advertencia 3D sobre la laptop durante la alerta y el acercamiento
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
      {/* Cafetería original alineada al constructor mirando hacia -Z */}
      <group rotation-y={GIRO_OBRERO_Y}>
        <primitive object={escenaClonada} position={DESPLAZAMIENTO_OBRERO} />
      </group>

      {/* Sillón azul low-poly bajo el constructor (a juego con el sillón azul vecino en coffe_shop.glb) */}
      <group ref={grupoSillon} position={[-0.04, 0, 0.26]}>
        {/* Cojín del asiento */}
        <mesh position={[0, -1.36, -0.02]}>
          <boxGeometry args={[1.48, 0.44, 1.16]} />
          <meshStandardMaterial color="#344B63" roughness={0.92} metalness={0.02} />
        </mesh>
        {/* Base inferior del sillón */}
        <mesh position={[0, -1.62, 0.02]}>
          <boxGeometry args={[1.66, 0.16, 1.24]} />
          <meshStandardMaterial color="#273A4E" roughness={0.92} metalness={0.02} />
        </mesh>
        {/* Respaldo detrás del cojín rojo */}
        <mesh position={[0, -0.84, 0.62]} rotation-x={0.08}>
          <boxGeometry args={[1.68, 1.16, 0.28]} />
          <meshStandardMaterial color="#2C4157" roughness={0.92} metalness={0.02} />
        </mesh>
        {/* Descansabrazos izquierdo y derecho */}
        <mesh position={[0.78, -1.1, 0.02]}>
          <boxGeometry args={[0.22, 0.72, 1.22]} />
          <meshStandardMaterial color="#2C4157" roughness={0.92} metalness={0.02} />
        </mesh>
        <mesh position={[-0.78, -1.1, 0.02]}>
          <boxGeometry args={[0.22, 0.72, 1.22]} />
          <meshStandardMaterial color="#2C4157" roughness={0.92} metalness={0.02} />
        </mesh>
        {/* Cuatro patas oscuras apoyadas sobre la alfombra (y = -2.13) */}
        {[
          [-0.68, -1.91, -0.44],
          [0.68, -1.91, -0.44],
          [-0.68, -1.91, 0.48],
          [0.68, -1.91, 0.48],
        ].map(([px, py, pz]) => (
          <mesh key={`${px}-${pz}`} position={[px, py, pz]}>
            <cylinderGeometry args={[0.045, 0.032, 0.44, 8]} />
            <meshStandardMaterial color="#2B2420" roughness={0.85} metalness={0.08} />
          </mesh>
        ))}
      </group>

      {/* Mesa de madera frente al constructor sobre la alfombra redonda */}
      <group position={[-0.04, 0, -1.44]}>
        {/* Cubierta superior (superficie en y = -0.62) */}
        <mesh position={[0, -0.66, 0]}>
          <boxGeometry args={[1.56, 0.08, 0.88]} />
          <meshStandardMaterial color="#704730" roughness={0.88} metalness={0.02} />
        </mesh>
        {/* Marco inferior de la mesa */}
        <mesh position={[0, -0.74, 0]}>
          <boxGeometry args={[1.42, 0.09, 0.74]} />
          <meshStandardMaterial color="#523220" roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Cuatro patas apoyadas en la alfombra (y = -2.13) */}
        {[
          [-0.64, -1.44, -0.32],
          [0.64, -1.44, -0.32],
          [-0.64, -1.44, 0.32],
          [0.64, -1.44, 0.32],
        ].map(([px, py, pz]) => (
          <mesh key={`${px}-${pz}`} position={[px, py, pz]}>
            <boxGeometry args={[0.08, 1.38, 0.08]} />
            <meshStandardMaterial color="#4A2D1C" roughness={0.9} metalness={0.02} />
          </mesh>
        ))}
        {/* Taza de café del obrero a un lado de la laptop */}
        <group position={[0.54, -0.62, 0.14]}>
          <mesh position={[0, 0.085, 0]}>
            <cylinderGeometry args={[0.068, 0.056, 0.17, 12]} />
            <meshStandardMaterial color="#D68B46" roughness={0.78} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.155, 0]}>
            <cylinderGeometry args={[0.058, 0.058, 0.015, 12]} />
            <meshStandardMaterial color="#3A2012" roughness={0.6} metalness={0.05} />
          </mesh>
          <mesh position={[0.072, 0.085, 0]} rotation-z={Math.PI / 2}>
            <torusGeometry args={[0.042, 0.014, 8, 12, Math.PI]} />
            <meshStandardMaterial color="#D68B46" roughness={0.78} metalness={0.05} />
          </mesh>
        </group>
      </group>

      {/* Triángulos de advertencia 3D flotando sobre la laptop cuando salta el falso aviso de virus */}
      <group ref={grupoAlertas} visible={false}>
        {ALERTAS_VIRUS_CONFIG.map((cfg, idx) => (
          <group
            key={cfg.fase}
            ref={(nodo) => {
              refsAlertas.current[idx] = nodo;
            }}
            position={[cfg.x, cfg.yBase, cfg.z]}
          >
            <mesh geometry={geometriaTriangulo}>
              <meshStandardMaterial
                color={cfg.color}
                emissive={cfg.color}
                emissiveIntensity={0.42}
                roughness={0.42}
                metalness={0.08}
              />
            </mesh>
            {/* Signo de exclamación en el centro del triángulo */}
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
