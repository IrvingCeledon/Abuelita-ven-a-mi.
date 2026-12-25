import { useEffect, type RefObject } from "react";
import { useSinMovimiento } from "@/components/base/useSinMovimiento";
import { dibujar } from "./dibujo";
import { moverLampara, recortesDe, type Lampara } from "./lampara";
import { avanzar, enPose, medir, paseo } from "./movimiento";

/** Segundos sin mover el cursor para que se vaya a pasear. */
const PACIENCIA = 5;

/** La lengua sale dos veces seguidas cada 3 segundos. Va de 0, guardada, a 1. */
function lenguaEn(segundos: number) {
  const t = segundos % 3;
  return t < 0.7 ? Math.abs(Math.sin((t / 0.7) * Math.PI * 2)) : 0;
}

/**
 * Le da vida al footer: el cursor es la lámpara, y la serpiente va a enroscarse en su luz.
 *
 * - `lienzo`: dónde se dibuja.
 * - `claras` y `oscuras`: las dos copias de los textos. Se recortan con la forma de la luz.
 *
 * ? Se detiene cuando el footer no está a la vista, para no gastar batería.
 */
export function useSerpiente(
  lienzo: RefObject<HTMLCanvasElement | null>,
  claras: RefObject<HTMLDivElement | null>,
  oscuras: RefObject<HTMLDivElement | null>,
) {
  const sinMovimiento = useSinMovimiento();

  useEffect(() => {
    const hoja = lienzo.current;
    const pincel = hoja?.getContext("2d");
    if (!hoja || !pincel) return;

    let medidas = medir(1, 1);
    let serpiente = enPose(medidas);
    let lampara: Lampara = { x: 0, y: 0, prendida: 0 };
    let cuadro = 0;
    let anterior = 0;
    const cursor = { x: 0, y: 0, hora: -Infinity };

    /** Dibuja todo, con letras negras donde hay luz y crema donde no. */
    const pintar = (lengua: number) => {
      dibujar(pincel, serpiente, medidas, lampara, lengua);
      const { conLuz, sinLuz } = recortesDe(lampara, medidas);
      if (oscuras.current) oscuras.current.style.clipPath = conLuz;
      if (claras.current) claras.current.style.clipPath = sinLuz;
    };

    /**
     * A dónde ir, en este orden: el enlace activo, el cursor si se movió hace poco, o el paseo.
     */
    const buscarMeta = (ahora: number) => {
      const { left, top, width, height } = hoja.getBoundingClientRect();
      const enlace = hoja.parentElement?.querySelector('a[data-activo="true"]');
      if (enlace) {
        const caja = enlace.getBoundingClientRect();
        return { x: caja.x + caja.width / 2 - left, y: caja.y + caja.height / 2 - top };
      }
      const x = cursor.x - left;
      const y = cursor.y - top;
      const adentro = x >= 0 && y >= 0 && x <= width && y <= height;
      const reciente = ahora - cursor.hora < PACIENCIA * 1000;
      return adentro && reciente ? { x, y } : paseo(medidas, ahora / 1000);
    };

    /** La lámpara prende cuando ya se ve un buen pedazo del footer. */
    const seVe = () => hoja.getBoundingClientRect().top < window.innerHeight * 0.72;

    /** Un cuadro. El tope de `delta` evita un salto al volver de otra pestaña. */
    const animar = (ahora: number) => {
      const delta = Math.min(0.05, (ahora - anterior) / 1000);
      anterior = ahora;
      const meta = buscarMeta(ahora);
      avanzar(serpiente, meta, medidas, delta);
      moverLampara(lampara, meta, seVe(), delta);
      pintar(lenguaEn(ahora / 1000));
      cuadro = requestAnimationFrame(animar);
    };

    const alMover = (e: PointerEvent) => {
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      cursor.hora = performance.now();
    };

    /** Al cambiar de tamaño, empieza otra vez desde la pose. */
    const tamano = new ResizeObserver(() => {
      const { clientWidth: ancho, clientHeight: alto } = hoja;
      if (!ancho || !alto) return;
      const nitidez = Math.min(2, window.devicePixelRatio);
      hoja.width = ancho * nitidez;
      hoja.height = alto * nitidez;
      pincel.setTransform(nitidez, 0, 0, nitidez, 0, 0);
      medidas = medir(ancho, alto);
      serpiente = enPose(medidas);
      lampara = { x: ancho / 2, y: alto / 2, prendida: sinMovimiento ? 1 : 0 };
      pintar(0);
    });
    const vista = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(cuadro);
      if (!isIntersecting || sinMovimiento) return;
      anterior = performance.now();
      cuadro = requestAnimationFrame(animar);
    });

    tamano.observe(hoja);
    vista.observe(hoja);
    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerdown", alMover);
    return () => {
      cancelAnimationFrame(cuadro);
      tamano.disconnect();
      vista.disconnect();
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerdown", alMover);
    };
  }, [lienzo, claras, oscuras, sinMovimiento]);
}
