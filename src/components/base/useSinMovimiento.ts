import { useSyncExternalStore } from "react";

const CONSULTA = "(prefers-reduced-motion: reduce)";

/** Avisa cuando la persona cambia esa preferencia en su compu. La usa {@link useSinMovimiento}. */
function suscribir(avisar: () => void) {
  const consulta = window.matchMedia(CONSULTA);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

/**
 * Dice si la persona pidió menos movimiento en su compu.
 *
 * ? Hay gente a la que las animaciones le marean. Con `true`, nada debe moverse solo.
 */
export function useSinMovimiento() {
  return useSyncExternalStore(
    suscribir,
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  );
}
