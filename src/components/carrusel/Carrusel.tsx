"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import Flecha from "@/components/base/Flecha";
import { ANIMALES } from "@/datos/animales";
import estilos from "./carrusel.module.css";
import Detalle from "./Detalle";
import { useCarrete } from "./useCarrete";

const Escena = dynamic(() => import("./Escena"), { ssr: false });

export default function Carrusel() {
  const pista = useRef<HTMLDivElement>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const [centro, setCentro] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(null);
  const carrete = useCarrete(pista, setCentro);
  const hayAbierto = abierto !== null;

  const abrir = (indice: number) => {
    carrete.marcarAbierto(indice);
    setAbierto(indice);
  };

  const cerrar = () => {
    carrete.marcarAbierto(null);
    setAbierto(null);
    // El teclado regresa al animal que estaba abierto.
    if (hayAbierto)
      requestAnimationFrame(() => botones.current[abierto]?.focus({ preventScroll: true }));
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    if (hayAbierto) {
      if (e.key === "Escape") cerrar();
      return;
    }
    if (e.key === "ArrowRight") carrete.siguiente();
    if (e.key === "ArrowLeft") carrete.anterior();
  };

  return (
    <section
      className={estilos.seccion}
      data-abierto={hayAbierto}
      aria-label="The five animals"
      onKeyDown={alTeclear}
    >
      <div className={estilos.lienzo}>
        <Escena estado={carrete.estado} />
      </div>

      <p className={estilos.marca}>Museum of Scams</p>

      <div className={estilos.carrusel} inert={hayAbierto}>
        <h1 className={estilos.titulo}>Which one texted you?</h1>
        <div ref={pista} className={estilos.pista} onPointerDown={carrete.alPresionar}>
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
                if (e.detail !== 0 && carrete.huboArrastre()) return;
                if (i === centro) abrir(i);
                else carrete.irA(i);
              }}
            >
              <span className={estilos.nombre}>{animal.nombre}</span>
              <span className={estilos.engano}>{animal.engano}</span>
            </button>
          ))}
        </div>
        <div className={estilos.flechas}>
          <button type="button" aria-label="Previous animal" onClick={carrete.anterior}>
            <Flecha izquierda />
          </button>
          <button type="button" aria-label="Next animal" onClick={carrete.siguiente}>
            <Flecha />
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${ANIMALES[centro].nombre}. ${ANIMALES[centro].engano}.`}
      </p>

      {hayAbierto && <Detalle animal={ANIMALES[abierto]} alCerrar={cerrar} />}
    </section>
  );
}
