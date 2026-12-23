import { useEffect, useRef } from "react";
import Boton from "@/components/base/Boton";
import type { Animal } from "@/datos/animales";
import estilos from "./carrusel.module.css";

/** La explicación de un animal. Al aparecer, el teclado queda en el botón de regresar. */
export default function Detalle({ animal, alCerrar }: { animal: Animal; alCerrar: () => void }) {
  const volver = useRef<HTMLButtonElement>(null);

  useEffect(() => volver.current?.focus({ preventScroll: true }), []);

  return (
    <div className={estilos.detalle} role="group" aria-labelledby="animal-elegido">
      <h2 id="animal-elegido">{animal.nombre}</h2>
      <p className={estilos.frase}>{animal.frase}</p>
      <p>{animal.descripcion}</p>
      <p className={estilos.consejo}>{animal.consejo}</p>
      <Boton ref={volver} onClick={alCerrar}>
        See the other animals
      </Boton>
    </div>
  );
}
