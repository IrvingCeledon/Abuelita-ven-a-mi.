import { redirect } from "next/navigation";

/** Por ahora lleva a la portada, que sigue con el carrusel. Aquí se van a unir la portada y las demás secciones. */
export default function Inicio() {
  redirect("/portada");
}
