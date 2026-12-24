import { useEffect, useRef, useState } from "react";
import Boton from "@/components/base/Boton";
import Flecha from "@/components/base/Flecha";
import Trampa from "@/components/trampa/Trampa";
import type { Animal } from "@/datos/animales";
import estilos from "./detalle.module.css";

/**
 * La explicación de un animal y, desde ahí, su juego ({@link Trampa}).
 *
 * "Back" regresa un paso: del juego a la explicación, y de la explicación al carrusel.
 * `alCerrar` es la función `cerrar` de `Carrusel.tsx`.
 */
export default function Detalle({ animal, alCerrar }: { animal: Animal; alCerrar: () => void }) {
  const volver = useRef<HTMLButtonElement>(null);
  const [jugando, setJugando] = useState(false);

  /** Al cambiar de pantalla, el teclado queda en "Back". */
  useEffect(() => volver.current?.focus({ preventScroll: true }), [jugando]);

  return (
    <div className={estilos.detalle} role="group" aria-labelledby="animal-elegido">
      <button
        ref={volver}
        type="button"
        className={estilos.volver}
        onClick={jugando ? () => setJugando(false) : alCerrar}
      >
        <Flecha izquierda />
        Back
      </button>
      <div key={String(jugando)} className={estilos.texto}>
        {jugando ? (
          <Trampa animal={animal.id} alTerminar={alCerrar} />
        ) : (
          <>
            <h2 id="animal-elegido">{animal.nombre}</h2>
            <p className={estilos.frase}>{animal.frase}</p>
            <p>{animal.descripcion}</p>
            <p className={estilos.consejo}>{animal.consejo}</p>
            <Boton onClick={() => setJugando(true)}>Show me the message</Boton>
          </>
        )}
      </div>
    </div>
  );
}
