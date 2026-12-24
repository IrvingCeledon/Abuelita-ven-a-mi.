import estilos from "./marca.module.css";

/** El nombre del museo, arriba a la izquierda. */
export default function Marca({ oculta = false }: { oculta?: boolean }) {
  return (
    <p className={estilos.marca} data-oculta={oculta}>
      Museum of Scams
    </p>
  );
}
