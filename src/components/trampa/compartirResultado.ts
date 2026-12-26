/** Estado de cada trampa para construir el resumen y la captura compartible. */
export type ResumenTrampa = {
  senal: string;
  estado: "pendiente" | "progreso" | "jaque";
};

/** Datos necesarios para armar el texto y la captura final al presionar "Show it to someone". */
export type DatosCompartir = {
  nombreAnimal: string;
  colorAnimal: string;
  resultado: "ganado" | "estafado";
  peligroFinal: number;
  maxPeligro: number;
  trampas: ResumenTrampa[];
  lienzo3D: HTMLCanvasElement | null;
};

/** Arma un mensaje corto en inglés con los resultados de la partida para pegar en cualquier red. */
export function construirTextoCompartir(datos: DatosCompartir): string {
  const jaques = datos.trampas.filter((t) => t.estado === "jaque").length;
  const superadas = datos.trampas.filter((t) => t.estado !== "pendiente").length;
  const encabezado =
    datos.resultado === "ganado"
      ? `Look what I got! I outsmarted ${datos.nombreAnimal} at the Museum of Scams.`
      : `Look what I got! ${datos.nombreAnimal} almost fooled me at the Museum of Scams.`;
  const detalle =
    datos.resultado === "ganado"
      ? `Traps passed: ${superadas}/${datos.trampas.length} · Scammer checkmated: ${jaques}/${datos.trampas.length} · Final danger: ${datos.peligroFinal}/${datos.maxPeligro}.`
      : `Traps passed: ${superadas}/${datos.trampas.length} · Danger reached ${datos.maxPeligro}/${datos.maxPeligro}.`;
  const lista = datos.trampas
    .map((t) => {
      const icono = t.estado === "jaque" ? "★" : t.estado === "progreso" ? "✓" : "!";
      return `${icono} ${t.senal}`;
    })
    .join(" | ");
  return `${encabezado}\n${detalle}\n${lista}\nCan you spot all 3 traps?`;
}

/**
 * Dibuja una tarjeta PNG de 1200×675 con la captura actual del lienzo 3D, el estado final
 * de la trampa, los resultados y el mensaje "Look what I got!".
 */
async function generarCapturaPng(datos: DatosCompartir): Promise<Blob | null> {
  const ancho = 1200;
  const alto = 675;
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;

  const esVictoria = datos.resultado === "ganado";
  ctx.fillStyle = esVictoria ? "#F6EFE0" : "#140B07";
  ctx.fillRect(0, 0, ancho, alto);

  if (datos.lienzo3D && datos.lienzo3D.width > 0 && datos.lienzo3D.height > 0) {
    try {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 620, alto);
      ctx.clip();
      const escala = Math.max(620 / datos.lienzo3D.width, alto / datos.lienzo3D.height);
      const dw = datos.lienzo3D.width * escala;
      const dh = datos.lienzo3D.height * escala;
      ctx.drawImage(datos.lienzo3D, (620 - dw) * 0.25, (alto - dh) / 2, dw, dh);
      ctx.restore();
    } catch {
      ctx.fillStyle = datos.colorAnimal;
      ctx.fillRect(0, 0, 620, alto);
    }
  } else {
    ctx.fillStyle = esVictoria ? datos.colorAnimal : "#2B1B0F";
    ctx.fillRect(0, 0, 620, alto);
  }

  const xTexto = 665;
  const tinta = esVictoria ? "#0F0C0A" : "#FBF3E6";
  const tintaSuave = esVictoria ? "#4A3F35" : "#D6C9B8";

  ctx.fillStyle = tintaSuave;
  ctx.font = "700 22px sans-serif";
  ctx.fillText("MUSEUM OF SCAMS · LOOK WHAT I GOT!", xTexto, 84);

  ctx.fillStyle = tinta;
  ctx.font = "900 66px sans-serif";
  ctx.fillText(datos.nombreAnimal, xTexto, 156);

  ctx.fillStyle = esVictoria ? "#0F0C0A" : "#E87A52";
  ctx.font = "800 30px sans-serif";
  ctx.fillText(
    esVictoria ? "You outsmarted the scammer" : "You got caught by the scam",
    xTexto,
    210,
  );

  const jaques = datos.trampas.filter((t) => t.estado === "jaque").length;
  const superadas = datos.trampas.filter((t) => t.estado !== "pendiente").length;
  ctx.fillStyle = tintaSuave;
  ctx.font = "600 24px sans-serif";
  ctx.fillText(
    `Traps passed: ${superadas}/${datos.trampas.length} · Checkmates: ${jaques} · Danger: ${datos.peligroFinal}/${datos.maxPeligro}`,
    xTexto,
    256,
  );

  datos.trampas.forEach((trampa, i) => {
    const y = 330 + i * 74;
    const etiqueta =
      trampa.estado === "jaque"
        ? "★ Checkmated"
        : trampa.estado === "progreso"
          ? "✓ Passed safely"
          : "! Missed";
    ctx.fillStyle = esVictoria ? "rgba(15, 12, 10, 0.08)" : "rgba(251, 243, 230, 0.1)";
    ctx.fillRect(xTexto, y - 34, 485, 56);

    ctx.fillStyle = tinta;
    ctx.font = "700 24px sans-serif";
    ctx.fillText(`${i + 1}. ${trampa.senal}`, xTexto + 16, y + 2);

    ctx.fillStyle = trampa.estado === "pendiente" ? "#E87A52" : esVictoria ? "#2F5E1E" : "#CEF280";
    ctx.font = "700 18px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(etiqueta, xTexto + 468, y + 1);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = tintaSuave;
  ctx.font = "600 21px sans-serif";
  ctx.fillText("Can you spot the 3 traps before it’s too late?", xTexto, 610);

  return new Promise((resolver) => {
    lienzo.toBlob((blob) => resolver(blob), "image/png");
  });
}

/**
 * Copia al portapapeles la captura PNG del estado final junto con el mensaje "Look what I got!".
 * Si el navegador no permite copiar imagen y texto juntos, hace respaldo limpio a imagen o texto.
 */
export async function copiarResultadoAlPortapapeles(datos: DatosCompartir): Promise<string> {
  const texto = construirTextoCompartir(datos);
  const imagen = await generarCapturaPng(datos);

  if (imagen && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": imagen,
          "text/plain": new Blob([texto], { type: "text/plain" }),
        }),
      ]);
      return "Copied snapshot and message to clipboard!";
    } catch {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": imagen })]);
        return "Copied snapshot image to clipboard!";
      } catch {
        // Continúa al respaldo de texto plano si el navegador bloquea imágenes en portapapeles.
      }
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return "Copied result message to clipboard!";
  }

  return "Could not access clipboard in this browser.";
}

/** Copia únicamente el texto corto del resultado al portapapeles. */
export async function copiarSoloTexto(datos: DatosCompartir): Promise<string> {
  const texto = construirTextoCompartir(datos);
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return "Copied “Look what I got!” message to clipboard!";
  }
  return "Could not access clipboard in this browser.";
}
