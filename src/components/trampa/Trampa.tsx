import Boton from "@/components/base/Boton";
import { ANIMALES, type AnimalId } from "@/datos/animales";

type Props = {
  animal: AnimalId;
  /** Se llama cuando la persona termina el juego. */
  alTerminar: () => void;
};

/**
 * PROVISIONAL: aquí va el juego "Encuentra la trampa".
 * El carrusel ya lo abre así; se puede cambiar todo lo de adentro sin tocar el carrusel.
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
