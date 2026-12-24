import type { CSSProperties, MouseEventHandler, Ref } from "react";
import type { Animal } from "@/datos/animales";
import estilos from "./botonAnimal.module.css";

type Props = {
  animal: Animal;
  /** Solo el del centro muestra sus textos. */
  alCentro: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
  ref: Ref<HTMLButtonElement>;
};

/**
 * Los textos de un animal y su zona de clic. El animal en 3D está aparte, en `AnimalEnFila.tsx`.
 *
 * ? Van separados porque el texto es HTML, para que lo lean los lectores de pantalla.
 */
export default function BotonAnimal({ animal, alCentro, onClick, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      className={estilos.boton}
      data-centro={alCentro}
      draggable={false}
      onClick={onClick}
    >
      <span className={estilos.nombre}>{animal.nombre}</span>
      <span className={estilos.pie}>
        <span className={estilos.engano}>{animal.engano}</span>
        <span className={estilos.abrir} style={{ "--color": animal.color } as CSSProperties}>
          See how it works
        </span>
      </span>
    </button>
  );
}
