"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import Marca from "@/components/base/Marca";
import Flecha from "@/components/base/Flecha";
import { ANIMALES } from "@/datos/animales";
import estilos from "./carrusel.module.css";
import Detalle from "./Detalle";
import { ENTRADA_LISTA, type Entrada } from "./estado";
import { useCarrete } from "./useCarrete";

const Escena = dynamic(() => import("./Escena"), { ssr: false });

type Props = {
  /** Solo con la portada: cómo va la llegada. */
  entrada?: RefObject<Entrada>;
  /** `false` mientras se viene de la portada: se esconde y no se puede tocar. */
  listo?: boolean;
  /** Cosas 3D extra para la misma escena. */
  children?: ReactNode;
};

export default function Carrusel({ entrada, listo = true, children }: Props) {
  const Titulo = entrada ? "h2" : "h1";
  const pista = useRef<HTMLDivElement>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const [centro, setCentro] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(null);
  const carrete = useCarrete(pista, setCentro, listo);
  if (!listo && abierto !== null) setAbierto(null);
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
      data-listo={listo}
      aria-label="The five animals"
      onKeyDown={alTeclear}
    >
      <div className={estilos.lienzo}>
        <Escena estado={carrete.estado} entrada={entrada ?? ENTRADA_LISTA}>
          {children}
        </Escena>
      </div>

      <Marca oculta={hayAbierto || !listo} />

      <div className={estilos.carrusel} inert={hayAbierto || !listo}>
        <Titulo className={estilos.titulo}>Who is texting grandma?</Titulo>
        <p className={estilos.cuenta} aria-hidden>{`${centro + 1} of ${ANIMALES.length}`}</p>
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
              <span className={estilos.pie}>
                <span className={estilos.engano}>{animal.engano}</span>
                <span
                  className={estilos.abrir}
                  style={{ "--color": animal.color } as CSSProperties}
                >
                  See how it works
                </span>
              </span>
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
        {`${ANIMALES[centro].nombre}. ${ANIMALES[centro].engano}. ${centro + 1} of ${ANIMALES.length}.`}
      </p>

      {hayAbierto && <Detalle animal={ANIMALES[abierto]} alCerrar={cerrar} />}
    </section>
  );
}
