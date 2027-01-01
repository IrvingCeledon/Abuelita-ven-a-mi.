import type * as THREE from "three";

const MULT_CAMARA = [1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1, 1, -1, 1, 1] as const;

/** Capas DOM que reciben la proyección 3D de una pantalla HTML sin usar `createRoot`. */
export type CapasPantalla = {
  externo: HTMLDivElement | null;
  camara: HTMLDivElement | null;
  objeto: HTMLDivElement | null;
};

/** Construye los multiplicadores de escala CSS3D para una densidad `pixelesPorUnidad` dada. */
export function crearMultiplicadorObjeto(pixelesPorUnidad: number): readonly number[] {
  const escala = 1 / pixelesPorUnidad;
  return [
    escala,
    escala,
    escala,
    1,
    -escala,
    -escala,
    -escala,
    -1,
    escala,
    escala,
    escala,
    1,
    1,
    1,
    1,
    1,
  ];
}

/** Convierte una matriz 4×4 de Three.js a `matrix3d(...)` para CSS. */
export function matrizCss(
  matriz: THREE.Matrix4,
  multiplicadores: readonly number[],
  prefijo = "",
): string {
  const e = matriz.elements;
  let salida = `${prefijo}matrix3d(`;
  for (let i = 0; i < 16; i += 1) {
    const valor = multiplicadores[i] * e[i];
    salida += (Math.abs(valor) < 1e-10 ? 0 : valor) + (i < 15 ? "," : ")");
  }
  return salida;
}

/** Proyecta una malla de pantalla 3D sobre las capas CSS donde vive el chat interactivo. */
export function proyectarPantalla(
  capas: CapasPantalla,
  pantalla: THREE.Mesh,
  camera: THREE.Camera,
  size: { width: number; height: number },
  opacidad: number,
  interactivo: boolean,
  multObjeto: readonly number[],
): void {
  const { externo, camara, objeto } = capas;
  if (!externo || !camara || !objeto) return;

  if (opacidad <= 0.005) {
    objeto.style.opacity = "0";
    objeto.style.pointerEvents = "none";
    return;
  }

  camera.updateMatrixWorld();
  pantalla.updateWorldMatrix(true, false);

  const mitadAncho = size.width / 2;
  const mitadAlto = size.height / 2;
  const fov = camera.projectionMatrix.elements[5] * mitadAlto;

  externo.style.perspective = `${fov}px`;
  camara.style.transform = `translateZ(${fov}px)${matrizCss(camera.matrixWorldInverse, MULT_CAMARA)}translate(${mitadAncho}px,${mitadAlto}px)`;
  objeto.style.transform = matrizCss(pantalla.matrixWorld, multObjeto, "translate(-50%,-50%)");
  objeto.style.opacity = String(opacidad);
  objeto.style.pointerEvents = interactivo ? "auto" : "none";
}

/** Envuelve texto en un máximo de líneas y agrega `...` si excede el espacio disponible. */
export function partirLineas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMax: number,
  maxLineas: number,
): string[] {
  const palabras = texto.split(" ");
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of palabras) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > anchoMax && actual) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  if (lineas.length > maxLineas) {
    const recortadas = lineas.slice(0, maxLineas);
    let ultima = recortadas[maxLineas - 1];
    while (ultima.length > 1 && ctx.measureText(`${ultima}...`).width > anchoMax) {
      ultima = ultima.slice(0, -1).trimEnd();
    }
    recortadas[maxLineas - 1] = `${ultima}...`;
    return recortadas;
  }
  return lineas;
}
