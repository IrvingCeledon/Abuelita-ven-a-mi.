import Footer from "@/components/footer/Footer";
import Portada from "@/components/portada/Portada";

/**
 * La página principal, de arriba a abajo. `Portada` ya trae adentro el carrusel.
 *
 * TODO: poner las vitrinas entre la portada y el footer, dentro de `main`.
 */
export default function Inicio() {
  return (
    <>
      <main>
        <Portada />
      </main>
      <Footer />
    </>
  );
}
