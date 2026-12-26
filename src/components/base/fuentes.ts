import localFont from "next/font/local";

const titulo = localFont({
  src: "./letras/big-shoulders-900.woff2",
  weight: "900",
  variable: "--fuente-titulo",
});
const texto = localFont({
  src: "./letras/figtree.woff2",
  weight: "300 900",
  variable: "--fuente-texto",
});

/**
 * Se pone una sola vez, en `layout.tsx`. En CSS se usan con `var(--fuente-titulo)`.
 *
 * ? Están guardadas en el proyecto. Antes se bajaban de Google al arrancar y, si fallaba
 * ? internet, el sitio salía con otras letras.
 */
export const fuentes = `${titulo.variable} ${texto.variable}`;
