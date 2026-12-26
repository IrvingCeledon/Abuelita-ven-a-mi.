import type { AnimalId } from "@/datos/animales";
import { REPOSITORIO } from "@/datos/equipo";
import { ESTADOS_ALERTA, type EstadoAlerta } from "./estadoTrampa";

/** Estado de cada trampa para construir el resumen y la captura compartible. */
export type ResumenTrampa = {
  senal: string;
  estado: "pendiente" | "jaque" | "pass" | "fail" | "death";
};

/** Datos necesarios para armar el texto y la captura final al presionar "Show it to someone". */
export type DatosCompartir = {
  animal: AnimalId;
  nombreAnimal: string;
  colorAnimal: string;
  resultado: "ganado" | "estafado";
  estadoFinal: EstadoAlerta;
  etiquetaEstado: string;
  trampas: ResumenTrampa[];
  lienzo3D: HTMLCanvasElement | null;
};

/** Redes sociales disponibles desde el panel de compartir. */
export type RedSocial = "whatsapp" | "instagram" | "facebook" | "x";

/** Respuesta mostrada en el panel tras compartir, copiar o guardar la captura. */
export type ResultadoCompartir = {
  mensaje: string;
  enlaceAlternativo?: {
    etiqueta: string;
    url: string;
  };
};

type EstadoPortapapeles = "ambos" | "imagen" | "texto" | "ninguno";

/** Obtiene la URL directa de esta trampa (y distingue si estamos en desarrollo local). */
function obtenerUrlTrampa(animal: AnimalId): {
  urlPublica: string | null;
  urlFacebook: string;
  etiquetaPie: string;
} {
  const baseEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (baseEnv) {
    const url = `${baseEnv}/trampa?animal=${animal}`;
    try {
      const parsed = new URL(url);
      return { urlPublica: url, urlFacebook: url, etiquetaPie: parsed.host };
    } catch {
      return { urlPublica: url, urlFacebook: url, etiquetaPie: baseEnv };
    }
  }

  if (typeof window !== "undefined") {
    const esLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(window.location.hostname);
    if (!esLocal && window.location.protocol.startsWith("http")) {
      const url = `${window.location.origin}/trampa?animal=${animal}`;
      return { urlPublica: url, urlFacebook: url, etiquetaPie: window.location.host };
    }
  }

  // En desarrollo local, Facebook exige una URL pública https:// para abrir el diálogo de compartir.
  return {
    urlPublica: null,
    urlFacebook: REPOSITORIO,
    etiquetaPie: "museumofscams",
  };
}

/** Frase principal compartida tanto en texto plano como integrada dentro de la captura PNG. */
function construirEncabezado(datos: DatosCompartir): string {
  return datos.resultado === "ganado"
    ? `Look what I got! I outsmarted ${datos.nombreAnimal} at the Museum of Scams.`
    : `Look what I got! ${datos.nombreAnimal} caught me at the Museum of Scams.`;
}

/** Línea de estado y resultado final (compartida entre el texto y la tarjeta PNG). */
function construirDetalleEstado(datos: DatosCompartir): string {
  const jaque = datos.trampas.some((t) => t.estado === "jaque");
  if (jaque) return `★ Scammer checkmated · Final status: ${datos.etiquetaEstado}`;
  if (datos.resultado === "ganado") {
    return `✓ You outsmarted the scammer · Final status: ${datos.etiquetaEstado}`;
  }
  return `! Caught by the scam · Final status: ${datos.etiquetaEstado}`;
}

/** Arma el mensaje completo en inglés con resultados y enlace (cuando el sitio está publicado). */
export function construirTextoCompartir(datos: DatosCompartir): string {
  const jaque = datos.trampas.some((t) => t.estado === "jaque");
  const encabezado = construirEncabezado(datos);
  const detalle = jaque
    ? `Outcome: Scammer checkmated · Final status: ${datos.etiquetaEstado}.`
    : `Final status: ${datos.etiquetaEstado}.`;
  const lista = datos.trampas
    .map((t) => {
      const icono =
        t.estado === "jaque"
          ? "★"
          : t.estado === "pass"
            ? "✓"
            : t.estado === "fail" || t.estado === "death"
              ? "!"
              : "·";
      return `${icono} ${t.senal}`;
    })
    .join(" | ");
  const { urlPublica } = obtenerUrlTrampa(datos.animal);
  const lineas = [encabezado, detalle, lista, "Can you spot the scam?"];
  if (urlPublica) lineas.push(urlPublica);
  return lineas.join("\n");
}

function hexARgba(hex: string, alfa: number): string {
  const limpio = hex.replace("#", "");
  const valor =
    limpio.length === 3
      ? limpio
          .split("")
          .map((c) => c + c)
          .join("")
      : limpio;
  const num = Number.parseInt(valor, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alfa})`;
}

function obtenerFuentes(): { titulo: string; texto: string } {
  if (typeof window === "undefined") {
    return { titulo: "sans-serif", texto: "sans-serif" };
  }
  const estilos = getComputedStyle(document.documentElement);
  const titulo = estilos.getPropertyValue("--fuente-titulo").trim();
  const texto = estilos.getPropertyValue("--fuente-texto").trim();
  return {
    titulo: titulo ? `${titulo}, sans-serif` : "sans-serif",
    texto: texto ? `${texto}, sans-serif` : "sans-serif",
  };
}

function rectanguloRedondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function partirLineas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMax: number,
  maxLineas: number,
): string[] {
  const palabras = texto.split(" ");
  const lineas: string[] = [];
  let actual = "";
  for (let i = 0; i < palabras.length; i += 1) {
    const palabra = palabras[i];
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > anchoMax && actual) {
      lineas.push(actual);
      if (lineas.length === maxLineas - 1) {
        const resto = palabras.slice(i).join(" ");
        lineas.push(truncarTexto(ctx, resto, anchoMax));
        return lineas;
      }
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(truncarTexto(ctx, actual, anchoMax));
  return lineas;
}

function truncarTexto(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number): string {
  if (ctx.measureText(texto).width <= anchoMax) return texto;
  let recorte = texto;
  while (recorte.length > 1 && ctx.measureText(`${recorte}…`).width > anchoMax) {
    recorte = recorte.slice(0, -1);
  }
  return `${recorte.trimEnd()}…`;
}

/**
 * Dibuja una tarjeta PNG de 1200×675 con la captura actual del lienzo 3D, el estado final,
 * el mensaje completo "Look what I got!" integrado en la imagen y el resumen de trampas.
 */
async function generarCapturaPng(datos: DatosCompartir): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const ancho = 1200;
  const alto = 675;
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  const infoEstado = ESTADOS_ALERTA.find((e) => e.id === datos.estadoFinal) ?? ESTADOS_ALERTA[4];
  const esClaro = infoEstado.tono === "claro";
  const esVictoria = datos.resultado === "ganado";
  const colorFondo = infoEstado.colorFondo;
  const fuentes = obtenerFuentes();

  // Fondo completo acorde al estado final de la trampa
  ctx.fillStyle = colorFondo;
  ctx.fillRect(0, 0, ancho, alto);

  // Mitad izquierda: captura real de la escena 3D con fundido suave hacia el panel derecho
  const anchoEscena = 590;
  if (datos.lienzo3D && datos.lienzo3D.width > 0 && datos.lienzo3D.height > 0) {
    try {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, anchoEscena, alto);
      ctx.clip();
      const escala = Math.max(anchoEscena / datos.lienzo3D.width, alto / datos.lienzo3D.height);
      const dw = datos.lienzo3D.width * escala;
      const dh = datos.lienzo3D.height * escala;
      ctx.drawImage(datos.lienzo3D, (anchoEscena - dw) * 0.24, (alto - dh) / 2, dw, dh);
      ctx.restore();
    } catch {
      ctx.fillStyle = esClaro ? datos.colorAnimal : "#290A0E";
      ctx.fillRect(0, 0, anchoEscena, alto);
    }
  } else {
    ctx.fillStyle = esClaro ? datos.colorAnimal : "#290A0E";
    ctx.fillRect(0, 0, anchoEscena, alto);
  }

  const fundido = ctx.createLinearGradient(420, 0, anchoEscena, 0);
  fundido.addColorStop(0, hexARgba(colorFondo, 0));
  fundido.addColorStop(1, hexARgba(colorFondo, 1));
  ctx.fillStyle = fundido;
  ctx.fillRect(420, 0, anchoEscena - 420, alto);

  // Franja superior con el color del animal (o rojo alerta al ser estafado)
  ctx.fillStyle = esVictoria ? datos.colorAnimal : "#F24464";
  ctx.fillRect(0, 0, ancho, 8);

  const xTexto = 615;
  const anchoTexto = 535;
  const tinta = esClaro ? "#0F0C0A" : "#FBF3E6";
  const tintaSuave = esClaro ? "#4A3F35" : "#D6C9B8";
  const acentoExito = esClaro ? "#2F5E1E" : "#CEF280";
  const acentoAlerta = esClaro ? "#B83324" : "#F26B5B";

  // Título principal del animal (Big Shoulders 900)
  ctx.fillStyle = tinta;
  ctx.font = `900 72px ${fuentes.titulo}`;
  ctx.fillText(datos.nombreAnimal, xTexto, 92);

  // Línea de resultado y estado final
  ctx.fillStyle = esVictoria ? acentoExito : acentoAlerta;
  ctx.font = `800 21px ${fuentes.texto}`;
  ctx.fillText(truncarTexto(ctx, construirDetalleEstado(datos), anchoTexto), xTexto, 134);

  // Bloque del mensaje compartible integrado directamente en la captura
  const yCajaMensaje = 160;
  const altoCajaMensaje = 100;
  rectanguloRedondeado(ctx, xTexto, yCajaMensaje, anchoTexto, altoCajaMensaje, 12);
  ctx.fillStyle = esClaro ? "rgba(15, 12, 10, 0.08)" : "rgba(251, 243, 230, 0.1)";
  ctx.fill();

  ctx.fillStyle = esVictoria ? acentoExito : acentoAlerta;
  ctx.fillRect(xTexto, yCajaMensaje, 5, altoCajaMensaje);

  ctx.fillStyle = tinta;
  ctx.font = `700 23px ${fuentes.texto}`;
  const lineasMensaje = partirLineas(ctx, construirEncabezado(datos), anchoTexto - 38, 3);
  const altoLinea = 31;
  const inicioTextoY = yCajaMensaje + (altoCajaMensaje - lineasMensaje.length * altoLinea) / 2 + 23;
  lineasMensaje.forEach((linea, idx) => {
    ctx.fillText(linea, xTexto + 20, inicioTextoY + idx * altoLinea);
  });

  // Resumen de las 3 trampas sin solapamiento entre señal y estado
  datos.trampas.forEach((trampa, i) => {
    const yFila = 286 + i * 64;
    const altoFila = 52;
    const etiqueta =
      trampa.estado === "jaque"
        ? "★ Checkmated"
        : trampa.estado === "pass"
          ? "✓ Passed"
          : trampa.estado === "death"
            ? "✕ Fatal"
            : trampa.estado === "fail"
              ? "! Missed"
              : "—";

    rectanguloRedondeado(ctx, xTexto, yFila, anchoTexto, altoFila, 10);
    ctx.fillStyle = esClaro ? "rgba(15, 12, 10, 0.07)" : "rgba(251, 243, 230, 0.09)";
    ctx.fill();

    ctx.font = `700 18px ${fuentes.texto}`;
    const anchoEtiqueta = ctx.measureText(etiqueta).width;

    ctx.fillStyle = tinta;
    ctx.font = `700 21px ${fuentes.texto}`;
    const anchoDisponible = anchoTexto - anchoEtiqueta - 48;
    const tituloTrampa = truncarTexto(ctx, `${i + 1}. ${trampa.senal}`, anchoDisponible);
    ctx.fillText(tituloTrampa, xTexto + 16, yFila + 33);

    ctx.fillStyle =
      trampa.estado === "fail" || trampa.estado === "death"
        ? acentoAlerta
        : trampa.estado === "pendiente"
          ? tintaSuave
          : acentoExito;
    ctx.font = `700 18px ${fuentes.texto}`;
    ctx.textAlign = "right";
    ctx.fillText(etiqueta, xTexto + anchoTexto - 16, yFila + 32);
    ctx.textAlign = "left";
  });

  // Invitación final y pie de Museum of Scams
  ctx.fillStyle = tinta;
  ctx.font = `800 23px ${fuentes.texto}`;
  ctx.fillText("Can you spot the scam before it’s too late?", xTexto, 536);

  ctx.strokeStyle = esClaro ? "rgba(15, 12, 10, 0.2)" : "rgba(251, 243, 230, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(xTexto, 570);
  ctx.lineTo(xTexto + anchoTexto, 570);
  ctx.stroke();

  const { urlPublica, etiquetaPie } = obtenerUrlTrampa(datos.animal);
  ctx.fillStyle = tintaSuave;
  ctx.font = `700 20px ${fuentes.texto}`;
  ctx.fillText("Museum of Scams", xTexto, 614);

  if (urlPublica) {
    ctx.textAlign = "right";
    ctx.font = `600 18px ${fuentes.texto}`;
    ctx.fillText(truncarTexto(ctx, etiquetaPie, 280), xTexto + anchoTexto, 614);
    ctx.textAlign = "left";
  }

  return new Promise((resolver) => {
    lienzo.toBlob((blob) => resolver(blob), "image/png");
  });
}

function nombreArchivoCaptura(animal: AnimalId): string {
  return `museum-of-scams-${animal}.png`;
}

function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Intenta copiar imagen + texto al portapapeles, con respaldos ordenados. */
async function copiarAlPortapapeles(
  promesaImagen: Promise<Blob | null>,
  texto: string,
): Promise<{ estado: EstadoPortapapeles; imagen: Blob | null }> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      // Inicia el ClipboardItem en el mismo turno del clic para mantener compatibilidad con Safari.
      const imagenObligatoria = promesaImagen.then((blob) => {
        if (!blob) throw new Error("Sin imagen");
        return blob;
      });
      // Evita rechazos no manejados si ClipboardItem falla antes de consumir la promesa.
      imagenObligatoria.catch(() => undefined);
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": imagenObligatoria,
          "text/plain": new Blob([texto], { type: "text/plain" }),
        }),
      ]);
      return { estado: "ambos", imagen: await promesaImagen };
    } catch {
      const imagen = await promesaImagen;
      if (imagen) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": imagen })]);
          return { estado: "imagen", imagen };
        } catch {
          // Continúa al respaldo de texto plano.
        }
      }
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(texto);
          return { estado: "texto", imagen };
        } catch {
          return { estado: "ninguno", imagen };
        }
      }
      return { estado: "ninguno", imagen };
    }
  }

  const imagen = await promesaImagen;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return { estado: "texto", imagen };
    } catch {
      return { estado: "ninguno", imagen };
    }
  }
  return { estado: "ninguno", imagen };
}

async function copiarTextoSilencioso(texto: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

/** Intenta copiar solo la imagen PNG al portapapeles (útil cuando la red ya prellena el texto). */
async function copiarImagenAlPortapapeles(
  promesaImagen: Promise<Blob | null>,
): Promise<{ copiada: boolean; imagen: Blob | null }> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      const imagenObligatoria = promesaImagen.then((blob) => {
        if (!blob) throw new Error("Sin imagen");
        return blob;
      });
      imagenObligatoria.catch(() => undefined);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": imagenObligatoria })]);
      return { copiada: true, imagen: await promesaImagen };
    } catch {
      const imagen = await promesaImagen;
      if (imagen) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": imagen })]);
          return { copiada: true, imagen };
        } catch {
          return { copiada: false, imagen };
        }
      }
      return { copiada: false, imagen: null };
    }
  }

  return { copiada: false, imagen: await promesaImagen };
}

function esDispositivoMovil(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const tactil = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const uaMovil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  return tactil || uaMovil;
}

/** Intenta abrir el menú nativo del dispositivo compartiendo el PNG y el texto juntos. */
async function intentarCompartirNativo(
  imagen: Blob,
  datos: DatosCompartir,
  texto: string,
): Promise<"compartido" | "cancelado" | "no-soportado"> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "no-soportado";
  }
  if (typeof File === "undefined") return "no-soportado";

  const archivo = new File([imagen], nombreArchivoCaptura(datos.animal), { type: "image/png" });
  const carga: ShareData = {
    title: `${datos.nombreAnimal} · Museum of Scams`,
    text: texto,
    files: [archivo],
  };

  if (typeof navigator.canShare === "function" && !navigator.canShare({ files: [archivo] })) {
    return "no-soportado";
  }

  try {
    await navigator.share(carga);
    return "compartido";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "cancelado";
    }
    return "no-soportado";
  }
}

/**
 * Copia la captura PNG (con el texto ya integrado en la imagen) y el mensaje al portapapeles.
 * Si el navegador no permite copiar imágenes, intenta compartir nativamente o descarga la captura.
 */
export async function copiarCapturaConTexto(datos: DatosCompartir): Promise<ResultadoCompartir> {
  const texto = construirTextoCompartir(datos);
  const promesaImagen = generarCapturaPng(datos);
  const { estado, imagen } = await copiarAlPortapapeles(promesaImagen, texto);

  if (estado === "ambos") {
    return { mensaje: "Snapshot and message copied! Paste it in any chat or post." };
  }
  if (estado === "imagen") {
    return { mensaje: "Snapshot copied! The full message is included inside the image." };
  }

  if (imagen) {
    const nativo = await intentarCompartirNativo(imagen, datos, texto);
    if (nativo === "compartido") {
      return { mensaje: "Snapshot and message shared!" };
    }
    if (nativo === "cancelado") {
      return { mensaje: "Share canceled." };
    }

    descargarBlob(imagen, nombreArchivoCaptura(datos.animal));
    return {
      mensaje:
        estado === "texto"
          ? "Snapshot saved and message copied! Attach the image wherever you share."
          : "Snapshot saved! The full message is included inside the image.",
    };
  }

  if (estado === "texto") {
    return { mensaje: "Result message copied to clipboard!" };
  }

  return { mensaje: "Could not copy or generate the snapshot in this browser." };
}

/** Descarga la captura PNG (con el texto integrado) y copia el mensaje para pegarlo rápido. */
export async function descargarCapturaConTexto(datos: DatosCompartir): Promise<ResultadoCompartir> {
  const texto = construirTextoCompartir(datos);
  const imagen = await generarCapturaPng(datos);
  const textoCopiado = await copiarTextoSilencioso(texto);

  if (!imagen) {
    return {
      mensaje: textoCopiado
        ? "Could not render image, so your message was copied instead."
        : "Could not generate the snapshot in this browser.",
    };
  }

  descargarBlob(imagen, nombreArchivoCaptura(datos.animal));
  return {
    mensaje: textoCopiado
      ? "Snapshot saved and message copied! Ready to upload anywhere."
      : "Snapshot saved! Ready to upload anywhere.",
  };
}

/**
 * Comparte la trampa en WhatsApp, Instagram, Facebook o X intentando incluir siempre la captura PNG:
 * - En celular (Web Share con archivos): envía la imagen PNG y el texto juntos desde el menú nativo.
 * - En computadora: abre la red con el texto prellenado y copia la captura PNG al portapapeles
 *   (o la descarga automáticamente si el navegador bloquea copiar imágenes) para pegarla/subirla.
 */
export async function compartirEnRed(
  red: RedSocial,
  datos: DatosCompartir,
): Promise<ResultadoCompartir> {
  const texto = construirTextoCompartir(datos);
  const { urlFacebook } = obtenerUrlTrampa(datos.animal);
  const nombresRed: Record<RedSocial, string> = {
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    facebook: "Facebook",
    x: "X",
  };
  const nombreRed = nombresRed[red];
  const usarNativoConArchivo = red === "instagram" || esDispositivoMovil();

  if (usarNativoConArchivo) {
    const imagen = await generarCapturaPng(datos);
    const textoCopiado = await copiarTextoSilencioso(texto);

    if (imagen) {
      const nativo = await intentarCompartirNativo(imagen, datos, texto);
      if (nativo === "compartido") {
        return {
          mensaje: textoCopiado
            ? `Snapshot and message shared! Pick ${nombreRed} (caption also copied).`
            : `Snapshot and message shared to ${nombreRed}!`,
        };
      }
      if (nativo === "cancelado") {
        return { mensaje: `${nombreRed} share canceled.` };
      }

      if (red === "instagram") {
        descargarBlob(imagen, nombreArchivoCaptura(datos.animal));
      }
    }

    if (red === "instagram") {
      const urlInstagram = "https://www.instagram.com/";
      const ventana = window.open(urlInstagram, "_blank", "noopener,noreferrer");
      const guia = textoCopiado
        ? "Snapshot saved and caption copied — upload the image and paste your caption."
        : "Snapshot saved — upload the image on Instagram to share.";

      if (!ventana) {
        return {
          mensaje: `Pop-up blocked. ${guia}`,
          enlaceAlternativo: { etiqueta: "Open Instagram", url: urlInstagram },
        };
      }

      return { mensaje: `Instagram opened! ${guia}` };
    }
  }

  // En WhatsApp y X el texto ya viaja prellenado en el enlace: copiamos solo la imagen PNG para
  // que al presionar Ctrl+V adjunte la foto en vez de pegar el texto duplicado.
  if (red === "whatsapp" || red === "x") {
    const promesaImagen = generarCapturaPng(datos);
    const { copiada, imagen } = await copiarImagenAlPortapapeles(promesaImagen);
    let descargada = false;
    if (!copiada && imagen) {
      descargarBlob(imagen, nombreArchivoCaptura(datos.animal));
      descargada = true;
    }

    const url =
      red === "whatsapp"
        ? `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`
        : `https://x.com/intent/post?text=${encodeURIComponent(texto)}`;
    const ventana = window.open(url, "_blank", "noopener,noreferrer");
    const extra = copiada
      ? "Snapshot copied — paste (Ctrl+V) to attach the image too."
      : descargada
        ? "Snapshot saved — drag or attach the downloaded image to your message."
        : "Use Save image if you also want to attach the snapshot.";

    if (!ventana) {
      return {
        mensaje: `Pop-up blocked. ${extra}`,
        enlaceAlternativo: { etiqueta: `Open ${nombreRed}`, url },
      };
    }
    return { mensaje: `${nombreRed} opened with your message! ${extra}` };
  }

  // Facebook en escritorio: copia imagen + texto (o descarga la imagen si el portapapeles la bloquea).
  const promesaImagen = generarCapturaPng(datos);
  const { estado, imagen } = await copiarAlPortapapeles(promesaImagen, texto);
  const tieneImagenEnPortapapeles = estado === "ambos" || estado === "imagen";
  let descargada = false;
  if (!tieneImagenEnPortapapeles && imagen) {
    descargarBlob(imagen, nombreArchivoCaptura(datos.animal));
    descargada = true;
  }

  const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(urlFacebook)}&quote=${encodeURIComponent(texto)}`;
  const ventana = window.open(url, "_blank", "noopener,noreferrer");
  const extra = tieneImagenEnPortapapeles
    ? "Snapshot and message copied — paste (Ctrl+V) into your post."
    : descargada
      ? estado === "texto"
        ? "Snapshot saved and message copied — attach the image and paste your text."
        : "Snapshot saved — attach the downloaded image to your post."
      : "Your link is ready to post.";

  if (!ventana) {
    return {
      mensaje: `Pop-up blocked. ${extra}`,
      enlaceAlternativo: { etiqueta: "Open Facebook", url },
    };
  }
  return { mensaje: `Facebook opened! ${extra}` };
}
