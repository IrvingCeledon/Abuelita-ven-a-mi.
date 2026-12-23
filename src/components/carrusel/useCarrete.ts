import { useEffect, useRef, type PointerEvent as PunteroReact, type RefObject } from "react";
import Core from "smooothy";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import { ANIMALES } from "@/datos/animales";
import { estadoInicial, indiceEn } from "./estado";

/** Píxeles que hay que mover para que cuente como arrastre y no como clic. */
const UMBRAL_CLIC = 6;
const suavidad = (sinMovimiento: boolean) => (sinMovimiento ? 0.001 : 0.22);

/** El movimiento del carrusel: arrastrar, tirón rápido, flechas y saltar a un animal. */
export function useCarrete(
  pista: RefObject<HTMLDivElement | null>,
  alCentrar: (indice: number) => void,
) {
  const estado = useRef(estadoInicial());
  const arrastre = useRef({ x: 0, objetivo: 0, hora: 0, movido: false });
  const sinMovimiento = useSinMovimiento();

  useEffect(() => {
    if (!pista.current) return;
    const compartido = estado.current;
    const slider = new Core(pista.current, {
      infinite: true,
      snap: true,
      lerpFactor: suavidad(compartido.sinMovimiento),
      onSlideChange: alCentrar,
      // Una pieza de ancho = un paso: el arrastre va pegado al cursor.
      onResize: (core) => {
        core.config.dragSensitivity = 1 / (core.viewport.itemWidth || 1);
      },
    });
    compartido.slider = slider;
    return () => {
      compartido.slider = null;
      slider.destroy();
    };
  }, [pista, alCentrar]);

  useEffect(() => {
    estado.current.sinMovimiento = sinMovimiento;
    if (estado.current.slider) estado.current.slider.config.lerpFactor = suavidad(sinMovimiento);
  }, [sinMovimiento]);

  useEffect(() => {
    const alMover = (e: PointerEvent) => {
      estado.current.cursor = (e.clientX / window.innerWidth) * 2 - 1;
      if (e.buttons && Math.abs(e.clientX - arrastre.current.x) > UMBRAL_CLIC)
        arrastre.current.movido = true;
    };
    // Un tirón corto y rápido también cambia de pieza. Corre antes de que Smooothy ajuste al soltar.
    const alSoltar = (e: PointerEvent) => {
      const { slider } = estado.current;
      const { x, objetivo, hora } = arrastre.current;
      if (!slider?.isDragging) return;
      const distancia = e.clientX - x;
      const pasos = Math.abs(distancia) / (slider.viewport.itemWidth || 1);
      if (Math.abs(distancia) > 40 && pasos < 0.5 && performance.now() - hora < 350) {
        slider.target = Math.round(objetivo) + Math.sign(distancia);
      }
    };
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    return () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
    };
  }, []);

  return {
    estado,
    siguiente: () => estado.current.slider?.goToNext(),
    anterior: () => estado.current.slider?.goToPrev(),
    /** Va al animal por el camino más corto. */
    irA(indice: number) {
      const { slider } = estado.current;
      if (!slider) return;
      const n = ANIMALES.length;
      let salto = indice - indiceEn(slider.target);
      if (salto > n / 2) salto -= n;
      if (salto < -n / 2) salto += n;
      slider.target = Math.round(slider.target) - salto;
    },
    /** Guarda qué animal está abierto y detiene el carrusel mientras tanto. */
    marcarAbierto(indice: number | null) {
      estado.current.abierto = indice;
      if (estado.current.slider) estado.current.slider.paused = indice !== null;
    },
    alPresionar(e: PunteroReact) {
      arrastre.current = {
        x: e.clientX,
        objetivo: estado.current.slider?.target ?? 0,
        hora: performance.now(),
        movido: false,
      };
    },
    huboArrastre: () => arrastre.current.movido,
  };
}
