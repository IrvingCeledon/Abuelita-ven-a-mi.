"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Core from "smooothy";
import { ANIMALES } from "./datos";
import { estadoInicial } from "./estado";
import estilos from "./carrusel.module.css";

const Escena = dynamic(() => import("./Escena"), { ssr: false });

const UMBRAL_CLIC = 6;

export default function Carrusel() {
  const seccion = useRef<HTMLElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const volver = useRef<HTMLButtonElement>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const estado = useRef(estadoInicial());
  const arrastre = useRef({ x: 0, objetivo: 0, hora: 0, movido: false });
  const [centro, setCentro] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(null);

  useEffect(() => {
    if (!pista.current) return;
    const compartido = estado.current;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slider = new Core(pista.current, {
      infinite: true,
      snap: true,
      lerpFactor: quieto.matches ? 0.001 : 0.22,
      onSlideChange: (actual) => setCentro(actual),
      // Una pieza de ancho = un paso: el arrastre va pegado al cursor.
      onResize: (core) => {
        core.config.dragSensitivity = 1 / (core.viewport.itemWidth || 1);
      },
    });
    const alCambiar = () => {
      compartido.sinMovimiento = quieto.matches;
      slider.config.lerpFactor = quieto.matches ? 0.001 : 0.22;
    };
    alCambiar();
    quieto.addEventListener("change", alCambiar);
    compartido.slider = slider;
    return () => {
      quieto.removeEventListener("change", alCambiar);
      compartido.slider = null;
      slider.destroy();
    };
  }, []);

  useEffect(() => {
    const alMover = (e: PointerEvent) => {
      estado.current.cursor.x = (e.clientX / window.innerWidth) * 2 - 1;
      estado.current.cursor.y = (e.clientY / window.innerHeight) * 2 - 1;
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

  const irA = useCallback((indice: number) => {
    const { slider } = estado.current;
    if (!slider) return;
    const n = ANIMALES.length;
    const actual = ((Math.round(-slider.target) % n) + n) % n;
    let salto = indice - actual;
    if (salto > n / 2) salto -= n;
    if (salto < -n / 2) salto += n;
    slider.target = Math.round(slider.target) - salto;
  }, []);

  const abrir = useCallback((indice: number) => {
    estado.current.abierto = indice;
    if (estado.current.slider) estado.current.slider.paused = true;
    setAbierto(indice);
  }, []);

  const cerrar = useCallback(() => {
    const anterior = estado.current.abierto;
    estado.current.abierto = null;
    if (estado.current.slider) estado.current.slider.paused = false;
    setAbierto(null);
    if (anterior !== null)
      requestAnimationFrame(() => botones.current[anterior]?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (abierto !== null) volver.current?.focus({ preventScroll: true });
  }, [abierto]);

  const alTeclear = (e: React.KeyboardEvent) => {
    if (abierto !== null) {
      if (e.key === "Escape") cerrar();
      return;
    }
    if (e.key === "ArrowRight") estado.current.slider?.goToNext();
    if (e.key === "ArrowLeft") estado.current.slider?.goToPrev();
  };

  const elegido = abierto === null ? null : ANIMALES[abierto];

  return (
    <section
      ref={seccion}
      className={estilos.seccion}
      data-abierto={abierto !== null}
      aria-label="The five animals"
      onKeyDown={alTeclear}
    >
      <div className={estilos.lienzo}>
        <Escena estado={estado} />
      </div>

      <p className={estilos.marca}>Museum of Scams</p>

      <div className={estilos.carrusel} inert={abierto !== null}>
        <h1 className={estilos.titulo}>Which one texted you?</h1>
        <div
          ref={pista}
          className={estilos.pista}
          onPointerDown={(e) => {
            arrastre.current = {
              x: e.clientX,
              objetivo: estado.current.slider?.target ?? 0,
              hora: performance.now(),
              movido: false,
            };
          }}
        >
          {ANIMALES.map((animal, i) => (
            <button
              key={animal.id}
              ref={(el) => {
                botones.current[i] = el;
              }}
              type="button"
              className={estilos.pieza}
              data-centro={i === centro}
              draggable={false}
              onClick={(e) => {
                // detail 0 = teclado: nunca hubo arrastre.
                if (e.detail !== 0 && arrastre.current.movido) return;
                if (i === centro) abrir(i);
                else irA(i);
              }}
            >
              <span className={estilos.nombre}>{animal.nombre}</span>
              <span className={estilos.engano}>{animal.engano}</span>
            </button>
          ))}
        </div>
        <div className={estilos.flechas}>
          <button
            type="button"
            aria-label="Previous animal"
            onClick={() => estado.current.slider?.goToPrev()}
          >
            <Flecha izquierda />
          </button>
          <button
            type="button"
            aria-label="Next animal"
            onClick={() => estado.current.slider?.goToNext()}
          >
            <Flecha />
          </button>
        </div>
      </div>

      <p className={estilos.oculto} aria-live="polite">
        {`${ANIMALES[centro].nombre}. ${ANIMALES[centro].engano}.`}
      </p>

      {elegido && (
        <div className={estilos.detalle} role="group" aria-labelledby="animal-elegido">
          <h2 id="animal-elegido">{elegido.nombre}</h2>
          <p className={estilos.frase}>{elegido.frase}</p>
          <p>{elegido.descripcion}</p>
          <p className={estilos.consejo}>{elegido.consejo}</p>
          <button ref={volver} type="button" onClick={cerrar}>
            See the other animals
          </button>
        </div>
      )}
    </section>
  );
}

function Flecha({ izquierda = false }: { izquierda?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 32"
      width="48"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden
    >
      <path d={izquierda ? "M46 16H3M18 2 3 16l15 14" : "M2 16h43M30 2l15 14-15 14"} />
    </svg>
  );
}
