/** Flecha dibujada en SVG. Apunta a la derecha, o a la izquierda con `izquierda`. */
export default function Flecha({ izquierda = false }: { izquierda?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 32"
      width="48"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden
    >
      <path d={izquierda ? "M46 16H3M18 2 3 16l15 14" : "M2 16h43M30 2l15 14-15 14"} />
    </svg>
  );
}
