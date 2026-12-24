import Boton from "@/components/base/Boton";
import { ANIMALES, type AnimalId } from "@/datos/animales";

type Props = {
  animal: AnimalId;
  /** Se llama cuando la persona termina el juego. */
  alTerminar: () => void;
};

/**
 * TODO: aquí va el juego "Encuentra la trampa".
 *
 * Lo abre `Detalle.tsx`. Se puede cambiar todo lo de adentro sin tocar el carrusel.
 *
 * ! No cambies los nombres de `animal` y `alTerminar`: así lo llama el carrusel.
 */
export default function Trampa({ animal, alTerminar }: Props) {
  const nombre = ANIMALES.find(({ id }) => id === animal)?.nombre;
  return (
    <>
      <h2 id="animal-elegido">Coming soon</h2>
      <p style={{ marginBottom: "2rem" }}>{nombre}’s message will be here.</p>
      <Boton onClick={alTerminar}>See the other animals</Boton>
    </>
  );
}
