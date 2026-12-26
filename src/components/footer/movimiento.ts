export type Punto = { x: number; y: number };

/** Las medidas de la serpiente, en pixeles. Salen del tamaño del footer. */
export type Medidas = {
  ancho: number;
  alto: number;
  /** La mitad de lo que mide de ancho el cuerpo. */
  grosor: number;
  /** A qué distancia le da vueltas al cursor. */
  orbita: number;
  /** Cuánto avanza en cada pasito. */
  paso: number;
  /** Cuántos pasitos mide el cuerpo. */
  largo: number;
};

/** La serpiente: el camino que recorrió la cabeza, del más nuevo al más viejo. */
export type Serpiente = {
  camino: Punto[];
  /** Hacia dónde avanza, en radianes. */
  rumbo: number;
  /** De qué lado rodea al cursor: 1 o -1. */
  lado: number;
  /** Pixeles por segundo, suavizado. */
  velocidad: number;
  /** Lo que ya avanzó del siguiente pasito. */
  resto: number;
  recorrido: number;
};

/** Qué tan rápido va, en órbitas por segundo: rodeando de cerca y persiguiendo de lejos. */
const VELOCIDAD = { cerca: 1.4, lejos: 5.9 };

/** Calcula las medidas para que se vea enorme en cualquier pantalla. */
export function medir(ancho: number, alto: number): Medidas {
  const talla = Math.min(ancho, alto * 2);
  const paso = talla * 0.006;
  return {
    ancho,
    alto,
    grosor: talla * 0.045,
    orbita: talla * 0.135,
    paso,
    largo: Math.round((talla * 1.75) / paso),
  };
}

/**
 * La serpiente cruzando la pantalla en forma de S.
 * Es la pose inicial, y la única con movimiento reducido.
 */
export function enPose({ ancho, alto, paso, largo, orbita }: Medidas): Serpiente {
  const camino: Punto[] = [];
  let punto = { x: ancho * 0.84, y: alto * 0.56 };
  for (let i = 0; i < largo + 2; i++) {
    camino.push(punto);
    const curva = Math.PI + 1.05 * Math.sin((i * paso) / (orbita * 0.92) + 0.3);
    punto = { x: punto.x + Math.cos(curva) * paso, y: punto.y + Math.sin(curva) * paso };
  }
  const rumbo = Math.atan2(camino[0].y - camino[1].y, camino[0].x - camino[1].x);
  return { camino, rumbo, lado: 1, velocidad: 0, resto: 0, recorrido: 0 };
}

/** A dónde va cuando nadie mueve el cursor: un paseo lento en forma de ocho. */
export function paseo({ ancho, alto }: Medidas, segundos: number): Punto {
  return {
    x: ancho * (0.5 + 0.34 * Math.sin(segundos * 0.31)),
    y: alto * (0.5 + 0.1 * Math.sin(segundos * 0.47)),
  };
}

/** La diferencia más corta entre dos ángulos, de -PI a PI. */
const giroCorto = (angulo: number) => Math.atan2(Math.sin(angulo), Math.cos(angulo));

/**
 * Hacia dónde debe apuntar para acabar dando vueltas alrededor de `meta`.
 * De lejos apunta a la orilla del círculo; si está adentro, se abre hacia afuera.
 */
function rumboHacia(meta: Punto, cabeza: Punto, lado: number, orbita: number) {
  const x = meta.x - cabeza.x;
  const y = meta.y - cabeza.y;
  const lejos = Math.hypot(x, y);
  const desvio =
    lejos > orbita ? Math.asin(orbita / lejos) : Math.PI / 2 + (1 - lejos / orbita) * 0.9;
  return Math.atan2(y, x) + lado * desvio;
}

/**
 * Mueve la serpiente hacia `meta`. Se llama en cada cuadro.
 *
 * ? El cuerpo pasa justo por donde pasó la cabeza, como en una serpiente de verdad. Por eso
 * ? solo se mueve la cabeza y se guarda su camino.
 *
 * ! El giro tiene un límite. Si lo quitas, el cuerpo se dobla sobre sí mismo y se rompe la forma.
 */
export function avanzar(serpiente: Serpiente, meta: Punto, medidas: Medidas, delta: number) {
  const { paso, orbita, largo } = medidas;
  const { camino } = serpiente;
  const lejos = Math.hypot(meta.x - camino[0].x, meta.y - camino[0].y);
  const prisa = Math.min(1, Math.max(0, (lejos / orbita - 1.2) / 3));
  const deseada = orbita * (VELOCIDAD.cerca + (VELOCIDAD.lejos - VELOCIDAD.cerca) * prisa);
  serpiente.velocidad += (deseada - serpiente.velocidad) * (1 - Math.exp(-4 * delta));
  serpiente.resto += serpiente.velocidad * delta;

  if (lejos > orbita * 2) {
    const haciaMeta = Math.atan2(meta.y - camino[0].y, meta.x - camino[0].x);
    serpiente.lado = giroCorto(haciaMeta - serpiente.rumbo) > 0 ? -1 : 1;
  }

  const giroMaximo = paso / (orbita * 0.72);
  while (serpiente.resto >= paso) {
    serpiente.resto -= paso;
    serpiente.recorrido += paso;
    const cabeza = camino[0];
    const ondula = 0.45 * Math.sin(serpiente.recorrido / (orbita * 0.7));
    const deseado = rumboHacia(meta, cabeza, serpiente.lado, orbita) + ondula;
    const giro = giroCorto(deseado - serpiente.rumbo);
    serpiente.rumbo += Math.min(giroMaximo, Math.max(-giroMaximo, giro));
    camino.unshift({
      x: cabeza.x + Math.cos(serpiente.rumbo) * paso,
      y: cabeza.y + Math.sin(serpiente.rumbo) * paso,
    });
    camino.length = largo + 2;
  }
}
