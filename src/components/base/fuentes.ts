import { Big_Shoulders, Figtree } from "next/font/google";

const titulo = Big_Shoulders({ variable: "--fuente-titulo", subsets: ["latin"], weight: "900" });
const texto = Figtree({ variable: "--fuente-texto", subsets: ["latin"] });

/** Se pone una sola vez, en `layout.tsx`. En CSS se usan con `var(--fuente-titulo)`. */
export const fuentes = `${titulo.variable} ${texto.variable}`;
