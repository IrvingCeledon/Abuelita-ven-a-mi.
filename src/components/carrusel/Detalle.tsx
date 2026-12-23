import { useEffect, useRef, useState } from "react";
import Boton from "@/components/base/Boton";
import Flecha from "@/components/base/Flecha";
import Trampa from "@/components/trampa/Trampa";
import type { Animal } from "@/datos/animales";
import estilos from "./carrusel.module.css";

/** La explicación de un animal y, desde ahí, su juego. Al cambiar, el teclado queda en regresar. */
export default function Detalle({ animal, alCerrar }: { animal: Animal; alCerrar: () => void }) {
  const volver = useRef<HTMLButtonElement>(null);
  const [jugando, setJugando] = useState(false);

  useEffect(() => volver.current?.focus({ preventScroll: true }), [jugando]);

  return (
    <div className={estilos.abierto} role="group" aria-labelledby="animal-elegido">
      {/* Regresa un paso: del juego a la explicación, y de la explicación al carrusel. */}
      <button
        ref={volver}
        type="button"
        className={estilos.volver}
        onClick={jugando ? () => setJugando(false) : alCerrar}
      >
        <Flecha izquierda />
        Back
      </button>
      <div key={String(jugando)} className={estilos.detalle}>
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
