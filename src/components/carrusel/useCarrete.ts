import { useEffect, useRef, type PointerEvent as PunteroReact, type RefObject } from "react";
import Core from "smooothy";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import { ANIMALES } from "@/datos/animales";
import { estadoInicial, indiceEn } from "./estado";

/** Píxeles que hay que mover para que cuente como arrastre y no como clic. */
const UMBRAL_CLIC = 6;
/** Qué tan pegado va el carrusel al cursor. Sin movimiento, salta directo. */
const suavidad = (sinMovimiento: boolean) => (sinMovimiento ? 0.001 : 0.22);

/**
 * Va a un animal por el camino más corto, porque el carrusel da vueltas sin fin.
 * Del primero al quinto es un paso a la izquierda, no cuatro a la derecha.
 */
function saltarA(slider: Core | null, indice: number) {
  if (!slider) return;
  const n = ANIMALES.length;
  let salto = indice - indiceEn(slider.target);
  if (salto > n / 2) salto -= n;
  if (salto < -n / 2) salto += n;
  slider.target = Math.round(slider.target) - salto;
}

/**
 * El movimiento del carrusel: arrastrar, tirón rápido, flechas y saltar a un animal.
 *
 * - `pista`: el elemento que se arrastra.
 * - `alCentrar`: se llama cuando otro animal llega al centro.
 * - `listo`: `false` mientras se ve la portada.
 *
 * Usa la librería Smooothy. Lo que se guarda en `estado` lo leen `EscenaCarrusel` y `AnimalEnFila`.
 */
export function useCarrete(
  pista: RefObject<HTMLDivElement | null>,
  alCentrar: (indice: number) => void,
  listo: boolean,
) {
  const estado = useRef(estadoInicial());
  const arrastre = useRef({ x: 0, objetivo: 0, hora: 0, movido: false });
  const sinMovimiento = useSinMovimiento();

  /**
   * Crea el carrusel de Smooothy, y lo destruye al salir de la página.
   *
   * ? `dragSensitivity` hace que arrastrar el ancho de un animal avance justo un animal.
   */
  useEffect(() => {
    if (!pista.current) return;
    const compartido = estado.current;
    const slider = new Core(pista.current, {
      infinite: true,
      snap: true,
      lerpFactor: suavidad(compartido.sinMovimiento),
      onSlideChange: alCentrar,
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

  /** Mantiene al día la preferencia de menos movimiento. */
  useEffect(() => {
    estado.current.sinMovimiento = sinMovimiento;
    if (estado.current.slider) estado.current.slider.config.lerpFactor = suavidad(sinMovimiento);
  }, [sinMovimiento]);

  /**
   * Al subir de vuelta a la portada, cierra todo y regresa al primer animal.
   *
   * ! Tiene que ser el primero: su color es el de la pantalla del estafador.
   */
  useEffect(() => {
    if (listo) return;
    const { slider } = estado.current;
    estado.current.abierto = null;
    if (slider) slider.paused = false;
    saltarA(slider, 0);
  }, [listo]);

  /** Escucha el mouse en toda la ventana, por si se suelta fuera del carrusel. */
  useEffect(() => {
    /** Guarda dónde va el cursor y si ya cuenta como arrastre. */
    const alMover = (e: PointerEvent) => {
      estado.current.cursor = (e.clientX / window.innerWidth) * 2 - 1;
      if (e.buttons && Math.abs(e.clientX - arrastre.current.x) > UMBRAL_CLIC)
        arrastre.current.movido = true;
    };
    /** Un tirón corto y rápido también cambia de animal, aunque no llegue a la mitad. */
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
    /** Un animal a la derecha. */
    siguiente: () => estado.current.slider?.goToNext(),
    /** Un animal a la izquierda. */
    anterior: () => estado.current.slider?.goToPrev(),
    /** Directo a un animal. Ver {@link saltarA}. */
    irA: (indice: number) => saltarA(estado.current.slider, indice),
    /** Guarda qué animal está abierto y detiene el carrusel mientras tanto. */
    marcarAbierto(indice: number | null) {
      estado.current.abierto = indice;
      if (estado.current.slider) estado.current.slider.paused = indice !== null;
    },
    /** Recuerda dónde y cuándo empezó el arrastre. */
    alPresionar(e: PunteroReact) {
      arrastre.current = {
        x: e.clientX,
        objetivo: estado.current.slider?.target ?? 0,
        hora: performance.now(),
        movido: false,
      };
    },
    /** `true` si el último clic en realidad fue un arrastre. */
    huboArrastre: () => arrastre.current.movido,
  };
}
