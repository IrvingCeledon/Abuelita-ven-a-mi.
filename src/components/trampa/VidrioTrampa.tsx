"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ORDEN } from "@/components/escenario/medidas";
import { calcularEstatica, type ConEscenaTrampa } from "./estadoTrampa";

/**
 * Sombreador con la misma convención de distorsión que `src/components/portada/Vidrio.tsx`:
 * vidrio curvo, franjas corridas, separación RGB, líneas de monitor, estática, viñeta oscura
 * en estados agresivos y reflejo diagonal de transición.
 *
 * ! `paso` cambia 3 veces por segundo. No lo subas: puede dañar a personas con epilepsia.
 */
const SOMBREADOR = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D uFoto;
    uniform vec3 uColor;
    uniform float uFuerza;
    uniform float uEstatica;
    uniform float uTiempo;
    uniform float uBrillo;
    uniform float uVelo;
    varying vec2 vUv;

    float azar(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centro = vUv - 0.5;
      float r2 = dot(centro, centro);
      float intensidad = clamp(uFuerza + uEstatica * 0.35, 0.0, 1.0);

      vec2 uv = 0.5 + centro * (1.0 - uFuerza * 0.4 * (1.0 - r2 * 2.0));

      float paso = floor(uTiempo * 3.0);
      float franja = floor(vUv.y * 26.0);
      float rota = step(0.72, azar(vec2(franja, paso))) * intensidad;
      uv.x += (azar(vec2(paso, franja)) - 0.5) * 0.16 * rota;
      uv.x += sin(vUv.y * 38.0 + uTiempo * 8.0) * 0.004 * intensidad;

      vec2 corrida = (centro * 0.07 + vec2(0.008, 0.0)) * (uFuerza + uEstatica * 0.25);
      vec3 color = vec3(
        texture2D(uFoto, uv + corrida).r,
        texture2D(uFoto, uv).g,
        texture2D(uFoto, uv - corrida).b);

      float lineas = 0.5 + 0.5 * sin(vUv.y * 900.0);
      color *= 1.0 - (uFuerza * 0.3 + uEstatica * 0.22) * lineas;

      float barra = smoothstep(0.0, 0.25, fract(vUv.y + uTiempo * 0.35));
      color *= mix(1.0, 0.72 + 0.28 * barra, intensidad);

      float grano = azar(floor(gl_FragCoord.xy / 2.0) + paso);
      color = mix(color, uColor * grano * 1.3, uFuerza * 0.28);
      color = mix(color, vec3(grano * 0.55), uEstatica * 0.28);
      color *= 1.0 - rota * 0.25;

      float vineta = smoothstep(0.22, 0.85, length(centro));
      color *= 1.0 - vineta * uEstatica * 0.62;

      float linea = abs(vUv.x + vUv.y * 0.45 - uBrillo);
      color += (1.0 - smoothstep(0.0, 0.16, linea)) * 0.3 * uFuerza;

      color = mix(color, uColor, uVelo);

      gl_FragColor = vec4(color, 1.0);
    }`,
};

const FUERA_DEL_VIDRIO = [-0.2, 1.7] as const;

/**
 * Dibuja la escena 3D y aplica encima la distorsión de vidrio al entrar y la estática ambiental
 * cuando sube el peligro.
 *
 * ! Usa `ORDEN.dibujar` (mayor a 0), así que este componente se encarga de llamar `gl.render`.
 */
export default function VidrioTrampa({ escena }: ConEscenaTrampa) {
  const { gl, size, viewport } = useThree();
  const material = useRef<THREE.ShaderMaterial>(null);
  const [escenaPost, camaraPost] = useMemo(() => [new THREE.Scene(), new THREE.Camera()], []);
  const ancho = Math.floor(size.width * viewport.dpr);
  const alto = Math.floor(size.height * viewport.dpr);

  const recursos = useMemo(() => {
    const foto = new THREE.FramebufferTexture(Math.max(1, ancho), Math.max(1, alto));
    foto.minFilter = foto.magFilter = THREE.LinearFilter;
    const vidrio = new THREE.ShaderMaterial({
      ...SOMBREADOR,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uFoto: { value: foto },
        uColor: { value: new THREE.Color("#D9AA55").convertLinearToSRGB() },
        uFuerza: { value: 0 },
        uEstatica: { value: 0 },
        uTiempo: { value: 0 },
        uBrillo: { value: -0.2 },
        uVelo: { value: 0 },
      },
    });
    const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vidrio);
    cuadro.frustumCulled = false;
    return { foto, vidrio, cuadro };
  }, [ancho, alto]);

  useEffect(() => {
    const { foto, vidrio, cuadro } = recursos;
    escenaPost.add(cuadro);
    material.current = vidrio;
    gl.compile(escenaPost, camaraPost);
    return () => {
      escenaPost.remove(cuadro);
      foto.dispose();
      vidrio.dispose();
      cuadro.geometry.dispose();
    };
  }, [recursos, escenaPost, camaraPost, gl]);

  useFrame(({ gl: pintor, scene, camera, clock }) => {
    pintor.render(scene, camera);
    const estado = escena.current;
    if (estado.sinMovimiento || !material.current) return;

    const estatica = calcularEstatica(estado.climaActual);
    const fuerza = Math.min(1, Math.max(estado.transicion, estado.pulsoError * 0.72));
    if (fuerza < 0.002 && estatica < 0.002) return;

    const { uFoto, uColor, uFuerza, uEstatica, uTiempo, uBrillo, uVelo } =
      material.current.uniforms;
    uColor.value.copy(estado.colorBase).convertLinearToSRGB();
    uFuerza.value = fuerza;
    uEstatica.value = estatica;
    uTiempo.value = clock.elapsedTime % 100;
    uBrillo.value = THREE.MathUtils.lerp(
      FUERA_DEL_VIDRIO[0],
      FUERA_DEL_VIDRIO[1],
      1 - estado.transicion,
    );
    uVelo.value = THREE.MathUtils.smoothstep(estado.transicion, 0.72, 1) * 0.85;

    pintor.copyFramebufferToTexture(uFoto.value);
    const limpiar = pintor.autoClear;
    pintor.autoClear = false;
    pintor.render(escenaPost, camaraPost);
    pintor.autoClear = limpiar;
  }, ORDEN.dibujar);

  return null;
}
