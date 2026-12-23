import type { ComponentProps } from "react";
import estilos from "./boton.module.css";

/** Botón negro con letra clara. Acepta todo lo que acepta un `<button>`. */
export default function Boton(props: ComponentProps<"button">) {
  return <button type="button" className={estilos.boton} {...props} />;
}
