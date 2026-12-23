import { redirect } from "next/navigation";

/** Por ahora lleva al carrusel. Aquí se van a unir la portada y las demás secciones. */
export default function Inicio() {
  redirect("/carrusel");
}
