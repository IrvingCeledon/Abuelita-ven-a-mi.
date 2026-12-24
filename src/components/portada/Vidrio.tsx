"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ORDEN } from "@/components/escenario/medidas";
import { GUION, tramo, type ConViaje } from "./guion";

/**
 * El efecto de cruzar la pantalla. `uFuerza` va de 0, nada, a 1, todo. En orden:
 * 1. Vidrio curvo: agranda el centro, como una lupa.
 * 2. Señal mala: algunas franjas se corren de lado.
 * 3. El rojo y el azul se separan hacia las orillas.
 * 4. Líneas de monitor, una barra que baja y estática.
 * 5. Un reflejo que cruza en diagonal.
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
    uniform float uTiempo;
    uniform float uBrillo;
    varying vec2 vUv;

    float azar(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centro = vUv - 0.5;
      float r2 = dot(centro, centro);

      vec2 uv = 0.5 + centro * (1.0 - uFuerza * 0.4 * (1.0 - r2 * 2.0));

      float paso = floor(uTiempo * 3.0);
      float franja = floor(vUv.y * 26.0);
      float rota = step(0.72, azar(vec2(franja, paso))) * uFuerza;
      uv.x += (azar(vec2(paso, franja)) - 0.5) * 0.16 * rota;
      uv.x += sin(vUv.y * 38.0 + uTiempo * 8.0) * 0.004 * uFuerza;

      vec2 corrida = (centro * 0.07 + vec2(0.008, 0.0)) * uFuerza;
      vec3 color = vec3(
        texture2D(uFoto, uv + corrida).r,
        texture2D(uFoto, uv).g,
        texture2D(uFoto, uv - corrida).b);

      color *= 1.0 - uFuerza * 0.3 * (0.5 + 0.5 * sin(vUv.y * 900.0));
      float barra = smoothstep(0.0, 0.25, fract(vUv.y + uTiempo * 0.35));
      color *= mix(1.0, 0.72 + 0.28 * barra, uFuerza);
      float grano = azar(floor(gl_FragCoord.xy / 2.0) + paso);
      color = mix(color, uColor * grano * 1.3, uFuerza * 0.28);
      color *= 1.0 - rota * 0.25;

      float linea = abs(vUv.x + vUv.y * 0.45 - uBrillo);
      color += (1.0 - smoothstep(0.0, 0.16, linea)) * 0.3 * uFuerza;

      gl_FragColor = vec4(color, 1.0);
    }`,
};

/** El reflejo empieza y termina afuera de la pantalla, para que entre y salga completo. */
const FUERA_DEL_VIDRIO = [-0.2, 1.7] as const;

/**
 * Dibuja la escena, le toma una foto y la vuelve a dibujar a través del vidrio.
 * Cuando no hay efecto se salta la foto, para no gastar.
 *
 * ! Mientras exista, es quien dibuja TODO el 3D. React Three Fiber deja de hacerlo solo
 * ! porque aquí se usa un orden mayor a 0. Ver {@link ORDEN}.
 */
export default function Vidrio({ viaje, color }: ConViaje & { color: string }) {
  const { gl, size, viewport } = useThree();
  const material = useRef<THREE.ShaderMaterial>(null);
  const [escena, camara] = useMemo(() => [new THREE.Scene(), new THREE.Camera()], []);
  const ancho = Math.floor(size.width * viewport.dpr);
  const alto = Math.floor(size.height * viewport.dpr);

  /**
   * La foto y el vidrio. Se hacen de nuevo si cambia el tamaño de la ventana.
   *
   * ? El color se convierte porque la foto ya viene como se ve en pantalla.
   */
  const recursos = useMemo(() => {
    const foto = new THREE.FramebufferTexture(Math.max(1, ancho), Math.max(1, alto));
    foto.minFilter = foto.magFilter = THREE.LinearFilter;
    const vidrio = new THREE.ShaderMaterial({
      ...SOMBREADOR,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uFoto: { value: foto },
        uColor: { value: new THREE.Color(color).convertLinearToSRGB() },
        uFuerza: { value: 0 },
        uTiempo: { value: 0 },
        uBrillo: { value: 0 },
      },
    });
    const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vidrio);
    cuadro.frustumCulled = false;
    return { foto, vidrio, cuadro };
  }, [ancho, alto, color]);

  /** Prepara el efecto desde el inicio, para que no haya un tirón la primera vez que se ve. */
  useEffect(() => {
    const { foto, vidrio, cuadro } = recursos;
    escena.add(cuadro);
    material.current = vidrio;
    gl.compile(escena, camara);
    return () => {
      escena.remove(cuadro);
      foto.dispose();
      vidrio.dispose();
      cuadro.geometry.dispose();
    };
  }, [recursos, escena, camara, gl]);

  /** Dibuja la escena normal y, si toca, el vidrio encima. */
  useFrame(({ gl: pintor, scene, camera, clock }) => {
    pintor.render(scene, camera);
    const { avance, sinMovimiento } = viaje.current;
    const fuerza = tramo(avance, GUION.entraVidrio) * (1 - tramo(avance, GUION.saleVidrio));
    if (sinMovimiento || fuerza < 0.002 || !material.current) return;

    const { uFoto, uFuerza, uTiempo, uBrillo } = material.current.uniforms;
    uFuerza.value = fuerza;
    uTiempo.value = clock.elapsedTime % 100;
    uBrillo.value = THREE.MathUtils.mapLinear(avance, ...GUION.reflejo, ...FUERA_DEL_VIDRIO);
    pintor.copyFramebufferToTexture(uFoto.value);
    const limpiar = pintor.autoClear;
    pintor.autoClear = false;
    pintor.render(escena, camara);
    pintor.autoClear = limpiar;
  }, ORDEN.dibujar);

  return null;
}
