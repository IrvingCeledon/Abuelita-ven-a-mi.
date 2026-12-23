"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { ANIMALES, type Animal } from "./datos";
import type { EstadoCarrusel } from "./estado";

type ConEstado = { estado: RefObject<EstadoCarrusel> };

const NEGRO = new THREE.Color("#0F0C0A");
const CAMARA = 19.8;
const PISO = -2.9;
const DISCO = { radio: 4.9, z: -7 };
/** Tamaño general de los modelos. */
const ESCALA = 0.95;
const { damp, lerp, clamp, smoothstep } = THREE.MathUtils;

/**
 * Animales escalonados en profundidad: el del centro al frente, los demás detrás y más chicos.
 * Entre 2 y 2.5 se encogen hasta desaparecer, y ahí dan la vuelta sin que se note.
 */
function lugarEnFila(lugar: number, paso: number) {
  const d = Math.abs(lugar);
  const z = -2.3 * d;
  const enPantalla = d <= 1 ? d : 1 + (d - 1) * 0.66;
  const escala =
    d <= 1 ? lerp(1, 0.64, d) : d <= 2 ? lerp(0.64, 0.44, d - 1) : lerp(0.44, 0, (d - 2) * 2);
  return {
    x: Math.sign(lugar) * enPantalla * paso * ((CAMARA - z) / CAMARA),
    z,
    escala: Math.max(0.001, escala),
  };
}

/** Todo lo que no es el modelo se tiñe hacia el color del animal al abrirlo. */
function tenir(
  material: THREE.MeshStandardMaterial,
  base: THREE.Color,
  color: THREE.Color,
  t: number,
) {
  material.color
    .copy(base)
    .lerp(color, t)
    .multiplyScalar(1 - 0.9 * t);
  material.emissive.copy(color).multiplyScalar(0.92 * t);
}

function Pieza({ animal, indice, estado }: ConEstado & { animal: Animal; indice: number }) {
  const grupo = useRef<THREE.Group>(null);
  const modelo = useRef<THREE.Group>(null);
  const memoria = useRef({ apertura: 0, salida: 0, enCentro: false });

  const { scene, animations } = useGLTF(animal.modelo, false);
  const clips = useMemo(
    () =>
      animations.map((clip) => {
        const copia = clip.clone();
        copia.name = clip.name.split("|").pop() ?? clip.name;
        return copia;
      }),
    [animations],
  );
  const { actions, mixer } = useAnimations(clips, modelo);
  const mezclador = useRef<THREE.AnimationMixer>(null);

  useEffect(() => {
    scene.traverse((objeto) => {
      if (objeto instanceof THREE.Mesh) {
        objeto.receiveShadow = true;
        objeto.frustumCulled = false;
        // Mate: sin manchas blancas de reflejo sobre las caras planas.
        const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
        for (const material of materiales) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.roughness = 1;
            material.metalness = 0;
          }
        }
      }
    });
  }, [scene]);

  useEffect(() => {
    mezclador.current = mixer;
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

  useFrame(({ viewport, size }, delta) => {
    const { slider, abierto, cursor, sinMovimiento } = estado.current;
    if (!grupo.current || !modelo.current) return;

    const n = ANIMALES.length;
    const inicial = indice > n / 2 ? indice - n : indice;
    const lugar = slider?.parallaxValues?.[indice] ?? inicial;
    const paso = slider
      ? (slider.viewport.itemWidth / size.width) * viewport.width
      : viewport.height * 0.32;
    const foco = smoothstep(1 - Math.abs(lugar), 0, 1);

    const rapidez = sinMovimiento ? 1000 : 5;
    const m = memoria.current;
    m.apertura = damp(m.apertura, abierto === indice ? 1 : 0, rapidez, delta);

    m.salida = damp(m.salida, abierto !== null && abierto !== indice ? 1 : 0, rapidez, delta);
    const { x, z, escala } = lugarEnFila(lugar, paso);
    grupo.current.position.set(x + Math.sign(lugar) * m.salida * viewport.width, 0, z);

    modelo.current.scale.setScalar(animal.escala * ESCALA * escala * lerp(1, 1.05, m.apertura));
    modelo.current.position.set(
      -viewport.width * 0.24 * m.apertura,
      PISO + animal.altura * escala,
      0,
    );
    // Solo el del centro proyecta sombra: es el único bajo el foco.
    modelo.current.traverse((objeto) => {
      objeto.castShadow = foco > 0.4;
    });

    // El del centro mira hacia el cursor; los demás quedan quietos.
    const giro = animal.giro * (1 - foco * 0.35) + (sinMovimiento ? 0 : cursor.x * 0.55 * foco);
    modelo.current.rotation.y = damp(modelo.current.rotation.y, giro, 6, delta);

    if (mezclador.current)
      mezclador.current.timeScale = sinMovimiento ? 0 : clamp(foco * 1.4 - 0.4, 0, 1);

    const enCentro = foco > 0.9;
    if (enCentro && !m.enCentro && slider && !sinMovimiento) {
      const reposo = actions[animal.reposo];
      const llegada = actions[animal.llegada];
      if (reposo && llegada && !llegada.isRunning()) {
        llegada.reset().play();
        llegada.crossFadeFrom(reposo, 0.15, false);
      }
    }
    m.enCentro = foco > (m.enCentro ? 0.5 : 0.9);
  });

  return (
    <group ref={grupo}>
      <group ref={modelo} rotation-y={animal.giro}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

const HAZ = {
  vertexShader: /* glsl */ `
    varying float vAltura;
    varying vec3 vNormal;
    varying vec3 vVista;
    void main() {
      vAltura = uv.y;
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vVista = normalize(-p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uFuerza;
    uniform vec3 uColor;
    varying float vAltura;
    varying vec3 vNormal;
    varying vec3 vVista;
    void main() {
      float borde = pow(abs(dot(normalize(vNormal), normalize(vVista))), 1.8);
      float caida = mix(0.12, 1.0, pow(vAltura, 1.4));
      gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.92, 0.76), 0.35), borde * caida * uFuerza);
    }`,
};

const CIRCULO = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uApertura;
    varying vec2 vUv;
    void main() {
      // Luz de teatro: centro más vivo y orilla que se desvanece. Al abrirse, color parejo.
      float d = length(vUv - 0.5) * 2.0;
      float orilla = 1.0 - smoothstep(0.8, 0.98, d);
      float centro = 1.0 - smoothstep(0.0, 0.95, d);
      vec3 vivo = mix(uColor * 0.62, mix(uColor, vec3(1.0, 0.95, 0.84), 0.1), centro);
      gl_FragColor = vec4(mix(vivo, uColor, uApertura), orilla);
      #include <colorspace_fragment>
    }`,
};

function Foco({ estado }: ConEstado) {
  const luz = useRef<THREE.SpotLight>(null);
  const proyector = useRef<THREE.SpotLight>(null);
  const haz = useRef<THREE.ShaderMaterial>(null);
  const cono = useRef<THREE.Mesh>(null);
  const disco = useRef<THREE.Mesh>(null);
  const materialDisco = useRef<THREE.ShaderMaterial>(null);
  const sombra = useRef<THREE.ShadowMaterial>(null);
  const piso = useRef<THREE.MeshStandardMaterial>(null);
  const fondo = useRef<THREE.Color>(null);
  const niebla = useRef<THREE.Fog>(null);
  const color = useRef(new THREE.Color(ANIMALES[0].color));
  const basePiso = useMemo(() => new THREE.Color("#4A3D33"), []);
  const tintePiso = useRef(new THREE.Color());
  const uniformsHaz = useMemo(
    () => ({ uFuerza: { value: 0 }, uColor: { value: new THREE.Color(ANIMALES[0].color) } }),
    [],
  );
  const uniformsDisco = useMemo(
    () => ({
      uColor: { value: new THREE.Color(ANIMALES[0].color) },
      uApertura: { value: 0 },
    }),
    [],
  );
  const memoria = useRef({ apertura: 0, prendido: 0 });

  useFrame(({ viewport }, delta) => {
    const { slider, abierto, sinMovimiento } = estado.current;
    if (!luz.current || !proyector.current || !haz.current || !cono.current) return;
    if (!disco.current || !materialDisco.current || !sombra.current || !piso.current) return;
    const m = memoria.current;
    m.apertura = damp(m.apertura, abierto === null ? 0 : 1, sinMovimiento ? 1000 : 5, delta);

    // Entre un animal y otro el círculo se cierra; al centrarse, se abre con su color.
    const posicion = slider?.current ?? 0;
    const n = ANIMALES.length;
    const cercano = ((Math.round(-posicion) % n) + n) % n;
    const lejos = Math.abs(posicion - Math.round(posicion));
    const meta = sinMovimiento ? 1 : 1 - smoothstep(lejos, 0.05, 0.42);
    m.prendido = damp(m.prendido, meta, sinMovimiento ? 1000 : 12, delta);
    color.current.set(ANIMALES[abierto ?? cercano].color);

    const x = -viewport.width * 0.24 * m.apertura;
    luz.current.position.x = x;
    luz.current.target.position.set(x, -1, 0);
    luz.current.target.updateMatrixWorld();
    luz.current.intensity = lerp(0.5, 3.4, m.prendido);
    luz.current.angle = lerp(0.27, 0.62, m.apertura);
    proyector.current.intensity = 0.8 * m.prendido;
    proyector.current.position.x = x;
    proyector.current.position.y = ANIMALES[abierto ?? cercano].alturaLuz;
    proyector.current.target.position.set(x, 0, DISCO.z);
    proyector.current.target.updateMatrixWorld();

    disco.current.scale.setScalar(
      Math.max(0.001, m.prendido * lerp(1, (viewport.width / DISCO.radio) * 1.8, m.apertura)),
    );
    disco.current.visible = m.prendido > 0.06;
    disco.current.position.x = x;
    disco.current.position.y = ANIMALES[abierto ?? cercano].alturaDisco * 1.35 * (1 - m.apertura);
    materialDisco.current.uniforms.uColor.value.copy(color.current);
    materialDisco.current.uniforms.uApertura.value = m.apertura;
    sombra.current.opacity = 0.8 * m.prendido * Math.max(0, 1 - m.apertura * 4);

    haz.current.uniforms.uFuerza.value = 0.2 * m.prendido * (1 - m.apertura);
    haz.current.uniforms.uColor.value.copy(color.current);
    cono.current.visible = m.apertura < 0.98;
    // El charco de luz del piso toma el color del animal.
    tenir(
      piso.current,
      tintePiso.current.copy(basePiso).lerp(color.current, m.prendido * 0.75),
      color.current,
      m.apertura,
    );
    fondo.current?.copy(NEGRO).lerp(color.current, m.apertura);
    niebla.current?.color.copy(NEGRO).lerp(color.current, m.apertura);
  });

  return (
    <>
      <color ref={fondo} attach="background" args={["#0F0C0A"]} />
      <fog ref={niebla} attach="fog" args={["#0F0C0A", 20, 31]} />
      <hemisphereLight args={["#FFF3DC", "#3A2E26", 0.13]} />
      {/* Casi horizontales: dibujan a los animales en penumbra sin aclarar el piso. */}
      <directionalLight position={[-4, 1, 10]} intensity={0.5} color="#FFE9C9" />
      <directionalLight position={[0, 1.2, -10]} intensity={1.3} color="#FFE9C9" />
      <spotLight
        ref={luz}
        position={[0, 11, 5]}
        color="#FFEFD0"
        angle={0.27}
        penumbra={0.5}
        decay={0}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-camera-near={2}
        shadow-camera-far={26}
      />
      {/* Este foco solo existe para proyectar la sombra gigante en la pared. */}
      <spotLight
        ref={proyector}
        position={[0, -1.6, 12]}
        color="#FFEFD0"
        intensity={0.8}
        angle={0.36}
        penumbra={0.4}
        decay={0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={7}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
        shadow-camera-near={2}
        shadow-camera-far={30}
      />
      <mesh ref={disco} position={[0, 0, DISCO.z]}>
        <planeGeometry args={[DISCO.radio * 2, DISCO.radio * 2]} />
        <shaderMaterial
          ref={materialDisco}
          args={[CIRCULO]}
          uniforms={uniformsDisco}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh position-z={DISCO.z + 0.01} receiveShadow renderOrder={1}>
        <planeGeometry args={[12, 12]} />
        <shadowMaterial ref={sombra} color="#0F0C0A" opacity={0} fog={false} />
      </mesh>
      <mesh ref={cono} position={[0, 2.1, 0]} renderOrder={2}>
        <cylinderGeometry args={[0.7, 2.9, 10, 64, 1, true]} />
        <shaderMaterial
          ref={haz}
          args={[HAZ]}
          uniforms={uniformsHaz}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, PISO, 0]} receiveShadow>
        <planeGeometry args={[90, 40]} />
        <meshStandardMaterial ref={piso} color="#4A3D33" roughness={0.95} />
      </mesh>
    </>
  );
}

/** Un solo reloj: Smooothy avanza en el mismo cuadro que la escena. */
function Reloj({ estado }: ConEstado) {
  useFrame(() => estado.current.slider?.update(), -1);
  return null;
}

export default function Escena({ estado }: ConEstado) {
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 28, position: [0, 0, CAMARA] }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      aria-hidden
    >
      <Reloj estado={estado} />
      <Foco estado={estado} />
      {ANIMALES.map((animal, indice) => (
        <Suspense key={animal.id} fallback={null}>
          <Pieza animal={animal} indice={indice} estado={estado} />
        </Suspense>
      ))}
    </Canvas>
  );
}

ANIMALES.forEach(({ modelo }) => useGLTF.preload(modelo, false));
