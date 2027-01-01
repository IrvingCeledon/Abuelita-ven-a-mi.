"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Marca from "@/components/base/Marca";
import Flecha from "@/components/base/Flecha";
import { ANIMALES } from "@/datos/animales";
import BotonAnimal from "./BotonAnimal";
import estilos from "./carrusel.module.css";
import Detalle from "./Detalle";
import { ENTRADA_LISTA, type Entrada } from "./estado";
import { useCarrete } from "./useCarrete";

const EscenaCarrusel = dynamic(() => import("./EscenaCarrusel"), { ssr: false });

type Props = {
  /** Solo con la portada: cómo va la llegada. */
  entrada?: RefObject<Entrada>;
  /** `false` mientras se viene de la portada: se esconde y no se puede tocar. */
  listo?: boolean;
  /** Notifies the host page whenever an animal detail/trap opens or closes. */
  alCambiarAbierto?: (abierto: boolean) => void;
  /** Cosas 3D extra para la misma escena. */
  children?: ReactNode;
};

/**
 * Los textos, las flechas y qué animal está abierto.
 *
 * - Lo 3D está en `EscenaCarrusel.tsx`.
 * - El arrastre está en {@link useCarrete}.
 * - Si `listo` pasa a `false` (se subió a la portada), el animal abierto se cierra.
 *
 * ? La pregunta es `h2` cuando hay portada, porque una página lleva un solo `h1` y ese es el suyo.
 */
export default function Carrusel({ entrada, listo = true, alCambiarAbierto, children }: Props) {
  const Titulo = entrada ? "h2" : "h1";
  const pista = useRef<HTMLDivElement>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const alCambiarAbiertoRef = useRef(alCambiarAbierto);
  const [centro, setCentro] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(null);
  const carrete = useCarrete(pista, setCentro, listo);
  if (!listo && abierto !== null) setAbierto(null);
  const hayAbierto = abierto !== null;

  useEffect(() => {
    alCambiarAbiertoRef.current = alCambiarAbierto;
  }, [alCambiarAbierto]);

  // Report open state changes and always release the lock on unmount.
  useEffect(() => {
    alCambiarAbiertoRef.current?.(hayAbierto);
  }, [hayAbierto]);

  useEffect(() => {
    return () => {
      alCambiarAbiertoRef.current?.(false);
    };
  }, []);

  /** Abre la explicación de un animal. */
  const abrir = (indice: number) => {
    carrete.marcarAbierto(indice);
    setAbierto(indice);
  };

  /** Cierra la explicación y regresa el teclado al animal que estaba abierto. */
  const cerrar = () => {
    carrete.marcarAbierto(null);
    setAbierto(null);
    if (hayAbierto)
      requestAnimationFrame(() => botones.current[abierto]?.focus({ preventScroll: true }));
  };

  /**
   * Clic en un animal: el del centro se abre; los de los lados se van al centro.
   *
   * ? Al soltar después de arrastrar, el navegador también manda un clic: ese se ignora.
   */
  const alTocar = (e: React.MouseEvent, indice: number) => {
    const conTeclado = e.detail === 0;
    if (!conTeclado && carrete.huboArrastre()) return;
    if (indice === centro) abrir(indice);
    else carrete.irA(indice);
  };

  /** Flechas para cambiar de animal y Escape para cerrar. */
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
        <EscenaCarrusel estado={carrete.estado} entrada={entrada ?? ENTRADA_LISTA}>
          {children}
        </EscenaCarrusel>
      </div>

      <Marca oculta={hayAbierto || !listo} />

      <div className={estilos.controles} inert={hayAbierto || !listo}>
        <Titulo className={estilos.pregunta}>Who is behind the message?</Titulo>
        <p className={estilos.cuenta} aria-hidden>{`${centro + 1} of ${ANIMALES.length}`}</p>
        <div ref={pista} className={estilos.pista} onPointerDown={carrete.alPresionar}>
          {ANIMALES.map((animal, i) => (
            <BotonAnimal
              key={animal.id}
              ref={(boton) => {
                botones.current[i] = boton;
              }}
              animal={animal}
              alCentro={i === centro}
              onClick={(e) => alTocar(e, i)}
            />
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
