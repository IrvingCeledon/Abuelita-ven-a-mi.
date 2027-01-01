"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ORDEN } from "@/components/escenario/medidas";
import { GUION_ESTATICA, tramoTrampa } from "./camaraTrampa";
import { calcularEstatica, type ConEscenaTrampa } from "./estadoTrampa";

/**
 * Sombreador de transición e interferencia ambiental (misma familia visual que `portada/Vidrio.tsx`):
 * - Fase 1 (`uModoCobertura = 1`): genera estática creciente sobre el animal hasta cubrirlo casi todo.
 * - Fase 2 (`uModoCobertura = 0`): despeja la estática revelando a la abuelita y aplica estática
 *   ambiental reactiva según los 5 estados (Seguro -> Estafado) más pulso al llegar la alerta.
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
    uniform float uCobertura;
    uniform float uModoCobertura;
    uniform float uTiempo;
    uniform float uBrillo;
    varying vec2 vUv;

    float azar(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centro = vUv - 0.5;
      float paso = floor(uTiempo * 3.0);
      float franja = floor(vUv.y * 28.0);
      float grano = azar(floor(gl_FragCoord.xy / 2.0) + paso);
      float lineas = 0.5 + 0.5 * sin(vUv.y * 900.0);

      // Fase 1: estática que crece sobre el animal (lienzo transparente encima del carrusel)
      if (uModoCobertura > 0.5) {
        float banda = step(0.66 - uCobertura * 0.35, azar(vec2(franja, paso)));
        float mascaraRuido = smoothstep(1.0 - uCobertura * 1.12, 1.0 - uCobertura * 0.15, grano);
        float alfa = clamp(uCobertura * 0.62 + mascaraRuido * uCobertura * 0.45 + banda * uCobertura * 0.25, 0.0, 0.96);

        vec3 nieve = mix(vec3(0.08, 0.05, 0.04), uColor * 0.9 + vec3(0.45), grano);
        nieve *= 1.0 - 0.32 * lineas;
        nieve = mix(nieve, vec3(0.95, 0.9, 0.84) * grano, banda * 0.45);
        float barra = smoothstep(0.0, 0.22, fract(vUv.y + uTiempo * 0.4));
        nieve *= 0.72 + 0.28 * barra;

        gl_FragColor = vec4(nieve, alfa);
        return;
      }

      // Fase 2 y juego activo: efecto de vidrio y estática sobre la escena 3D de la abuelita
      float r2 = dot(centro, centro);
      float intensidad = clamp(uFuerza + uEstatica * 0.4, 0.0, 1.0);

      vec2 uv = 0.5 + centro * (1.0 - uFuerza * 0.38 * (1.0 - r2 * 2.0));
      float rota = step(0.72, azar(vec2(franja, paso))) * intensidad;
      uv.x += (azar(vec2(paso, franja)) - 0.5) * 0.16 * rota;
      uv.x += sin(vUv.y * 38.0 + uTiempo * 8.0) * 0.004 * intensidad;

      vec2 corrida = (centro * 0.07 + vec2(0.008, 0.0)) * (uFuerza + uEstatica * 0.28);
      vec3 color = vec3(
        texture2D(uFoto, uv + corrida).r,
        texture2D(uFoto, uv).g,
        texture2D(uFoto, uv - corrida).b);

      color *= 1.0 - (uFuerza * 0.32 + uEstatica * 0.22) * lineas;

      float barra = smoothstep(0.0, 0.25, fract(vUv.y + uTiempo * 0.35));
      color *= mix(1.0, 0.72 + 0.28 * barra, intensidad);

      color = mix(color, uColor * grano * 1.2 + vec3(grano * 0.25), uFuerza * 0.55);
      color = mix(color, vec3(grano * 0.52), uEstatica * 0.3);
      color *= 1.0 - rota * 0.25;

      float vineta = smoothstep(0.24, 0.88, length(centro));
      color *= 1.0 - vineta * uEstatica * 0.58;

      float linea = abs(vUv.x + vUv.y * 0.45 - uBrillo);
      color += (1.0 - smoothstep(0.0, 0.16, linea)) * 0.28 * uFuerza;

      gl_FragColor = vec4(color, 1.0);
    }`,
};

const FUERA_DEL_VIDRIO = [-0.2, 1.7] as const;

/**
 * Dibuja la escena 3D y aplica encima la estática sobre el animal, el despeje hacia la abuelita
 * y la estática ambiental de los 5 estados.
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
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uFoto: { value: foto },
        uColor: { value: new THREE.Color("#D9AA55").convertLinearToSRGB() },
        uFuerza: { value: 0 },
        uEstatica: { value: 0 },
        uCobertura: { value: 0 },
        uModoCobertura: { value: 0 },
        uTiempo: { value: 0 },
        uBrillo: { value: -0.2 },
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
    const estado = escena.current;
    const enFaseEstatica =
      !estado.sinMovimiento && estado.estaticaAvance < GUION_ESTATICA.cambioEscena;

    if (enFaseEstatica) {
      pintor.setClearColor(0x000000, 0);
      pintor.render(scene, camera);
      if (!material.current) return;

      const coberturaLineal = tramoTrampa(estado.estaticaAvance, GUION_ESTATICA.sube);
      const cobertura = coberturaLineal ** 1.45;
      const { uColor, uCobertura, uModoCobertura, uTiempo } = material.current.uniforms;
      uColor.value.copy(estado.colorBase).convertLinearToSRGB();
      uCobertura.value = cobertura;
      uModoCobertura.value = 1;
      uTiempo.value = clock.elapsedTime % 100;

      const limpiar = pintor.autoClear;
      pintor.autoClear = false;
      pintor.render(escenaPost, camaraPost);
      pintor.autoClear = limpiar;
      return;
    }

    pintor.setClearColor(0x000000, 1);
    pintor.render(scene, camera);
    if (estado.sinMovimiento || !material.current) return;

    const salidaEstatica = 1 - tramoTrampa(estado.estaticaAvance, GUION_ESTATICA.baja);
    const estatica = calcularEstatica(estado.nivelActual);
    // Smooth rise-and-fall static wave during diegetic rewind (shader step stays capped at 3 Hz).
    const ondaRebobinado =
      estado.rebobinadoAvance > 0 ? Math.sin(estado.rebobinadoAvance * Math.PI) : 0;
    const fuerza = Math.min(
      1,
      Math.max(salidaEstatica, estado.pulsoError * 0.72, ondaRebobinado * 0.88),
    );
    if (fuerza < 0.002 && estatica < 0.002) return;

    const { uFoto, uColor, uFuerza, uEstatica, uModoCobertura, uTiempo, uBrillo } =
      material.current.uniforms;
    uColor.value.copy(estado.colorBase).convertLinearToSRGB();
    uModoCobertura.value = 0;
    uFuerza.value = fuerza;
    uEstatica.value = estatica;
    uTiempo.value = clock.elapsedTime % 100;
    uBrillo.value =
      estado.rebobinadoAvance > 0
        ? THREE.MathUtils.lerp(FUERA_DEL_VIDRIO[1], FUERA_DEL_VIDRIO[0], estado.rebobinadoAvance)
        : THREE.MathUtils.mapLinear(
            estado.estaticaAvance,
            ...GUION_ESTATICA.reflejo,
            ...FUERA_DEL_VIDRIO,
          );

    pintor.copyFramebufferToTexture(uFoto.value);
    const limpiar = pintor.autoClear;
    pintor.autoClear = false;
    pintor.render(escenaPost, camaraPost);
    pintor.autoClear = limpiar;
  }, ORDEN.dibujar);

  return null;
}
