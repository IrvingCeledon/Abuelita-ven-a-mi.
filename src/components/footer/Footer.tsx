"use client";

import { useRef, useState } from "react";
import { EQUIPO, REPOSITORIO } from "@/datos/equipo";
import estilos from "./footer.module.css";
import { useSerpiente } from "./useSerpiente";

/** Qué enlace tiene el cursor o el teclado encima. */
type ConActivo = { activo: string | null; alActivar: (url: string | null) => void };

/**
 * El final de la página: un piso a oscuras donde el cursor es la lámpara.
 *
 * De atrás hacia adelante:
 * 1. La luz y la serpiente.
 * 2. Los textos en crema, recortados para verse solo a oscuras.
 * 3. Los textos en negro, recortados para verse solo en la luz.
 * 4. Los textos de verdad, transparentes: son los que se leen en voz alta y se tocan.
 *
 * ? Los de verdad van aparte porque lo que está recortado no recibe clics.
 */
export default function Footer() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const claras = useRef<HTMLDivElement>(null);
  const oscuras = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState<string | null>(null);
  useSerpiente(lienzo, claras, oscuras);
  const enlaces = { activo, alActivar: setActivo };

  return (
    <footer className={estilos.footer}>
      <canvas ref={lienzo} className={estilos.serpiente} aria-hidden />
      <div ref={claras} className={estilos.claras} aria-hidden inert>
        <Textos {...enlaces} />
      </div>
      <div ref={oscuras} className={estilos.oscuras} aria-hidden inert>
        <Textos {...enlaces} />
      </div>
      <div className={estilos.reales}>
        <Textos {...enlaces} />
      </div>
    </footer>
  );
}

/** Todo lo que se lee. Las personas y sus enlaces están en `src/datos/equipo.ts`. */
function Textos(enlaces: ConActivo) {
  return (
    <div className={estilos.textos}>
      <div className={estilos.fila}>
        <h2 className={estilos.consejo}>
          If they rush you, <br />
          don’t trust them.
        </h2>
        <Enlace url={REPOSITORIO} {...enlaces}>
          See the code
        </Enlace>
      </div>
      <div className={estilos.abajo}>
        <ul className={estilos.fila}>
          {EQUIPO.map(({ nombre, url }) => (
            <li key={url} className={estilos.nombre}>
              <Enlace url={url} etiqueta={`${nombre} on GitHub`} {...enlaces}>
                {nombre}
              </Enlace>
            </li>
          ))}
        </ul>
        <div className={estilos.fila}>
          <p>Museum of Scams, made for the Amplify Your Ideas hackathon.</p>
          <p>
            3D models by Quaternius, Polygonal Mind and Charlie (
            <Enlace url="https://poly.pizza/m/Bw55oYsbp8" {...enlaces}>
              Computer 90s
            </Enlace>
            , CC-BY, via Poly Pizza).
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Un enlace que avisa cuando está activo, para que sus dos copias cambien juntas.
 *
 * ! `data-activo` también lo lee `useSerpiente.ts`: la serpiente va a rodear ese enlace.
 */
function Enlace({
  url,
  etiqueta,
  children,
  activo,
  alActivar,
}: ConActivo & { url: string; etiqueta?: string; children: string }) {
  return (
    <a
      href={url}
      aria-label={etiqueta}
      className={estilos.enlace}
      data-activo={activo === url}
      onPointerEnter={() => alActivar(url)}
      onPointerLeave={() => alActivar(null)}
      onFocus={() => alActivar(url)}
      onBlur={() => alActivar(null)}
    >
      {children}
    </a>
  );
}
