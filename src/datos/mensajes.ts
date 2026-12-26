import type { AnimalId } from "./animales";

/**
 * Rol que cumple cada respuesta dentro de una sección:
 * - `error`: cae en la trampa y suma `dano` al medidor de peligro (o acaba el juego si `estafado`).
 * - `progreso`: respuesta cautelosa que quita 1 punto de peligro y avanza a la siguiente sección.
 * - `jaque`: respuesta firme que pone en jaque al estafador, quita 2 puntos de peligro y cierra la sección.
 */
export type TipoOpcion = "error" | "progreso" | "jaque";

/** Una de las cuatro respuestas que la persona puede elegir en el chat del teléfono. */
export type OpcionRespuesta = {
  id: string;
  texto: string;
  tipo: TipoOpcion;
  /** Puntos de peligro que suma cuando `tipo === "error"`. Por defecto 1; puede ser 2 o 3. */
  dano?: number;
  /** Si es `true`, esta respuesta termina el juego de inmediato (la persona fue estafada). */
  estafado?: boolean;
  /** Respuesta natural del estafador justo después de elegir esta opción. */
  respuestaEstafador: string;
  /** Explicación breve y respetuosa de por qué esta opción protege o expone. */
  comentario: string;
};

/** Cada sección de la conversación: una trampa del estafador con sus 4 respuestas. */
export type PasoConversacion = {
  id: string;
  mensajeEstafador: string;
  hora: string;
  /** Nombre corto de la señal de alerta. */
  senal: string;
  /** Por qué funciona esta trampa, en una o dos frases simples. */
  explicacion: string;
  /** Pista suave cuando la persona presiona "Give me a hint". */
  pista: string;
  opciones: OpcionRespuesta[];
};

/** Conversación interactiva completa para un animal. */
export type ConversacionTrampa = {
  animal: AnimalId;
  /** Nombre o número que aparece arriba en la app de mensajería. */
  contacto: string;
  /** Línea secundaria bajo el contacto, como en un chat real. */
  subtitulo: string;
  pasos: PasoConversacion[];
  /** Mensaje de sistema cuando el estafador se rinde o se desconecta. */
  cierreVictoria: string;
  /** Mensaje de sistema cuando el estafador consigue lo que quería y desaparece. */
  cierreEstafado: string;
  /** Qué hacer si llega un mensaje así en la vida real. */
  accion: string;
};

/**
 * Mensajes de trampa por animal.
 *
 * Contiene la conversación completa de `avispa` (3 secciones, 4 opciones por sección).
 * Los otros cuatro animales se pueden agregar aquí con la misma estructura.
 */
export const CONVERSACIONES: Partial<Record<AnimalId, ConversacionTrampa>> = {
  avispa: {
    animal: "avispa",
    contacto: "+1 (555) 014-8923",
    subtitulo: "Unknown number",
    pasos: [
      {
        id: "numero-nuevo",
        mensajeEstafador:
          "Hi grandma, it's me! I had a minor car accident and my phone broke, so I'm texting from a friend's number.",
        hora: "2:14 PM",
        senal: "New number, no name",
        explicacion:
          "Scammers say “it’s me” so you fill in a family member’s name yourself. Always call the number you already know.",
        pista:
          "Notice they never said their own name, and they are texting from an unknown number.",
        opciones: [
          {
            id: "guardar-numero",
            texto: "Okay, I'll save this new number right now so I have it.",
            tipo: "error",
            dano: 1,
            respuestaEstafador:
              "Thanks grandma, you're a lifesaver. Listen, I'm still stuck by the road...",
            comentario:
              "Watch out: saving an unverified number makes it easier for a stranger to stay in your contacts as family.",
          },
          {
            id: "preguntar-nombre",
            texto: "Wait—who is this? You didn't even say your name.",
            tipo: "progreso",
            respuestaEstafador:
              "Oh sorry, my hands are shaking—it's your oldest! Anyway, I'm in a real bind right now.",
            comentario:
              "Good question. They dodged giving a real name, so stay on guard as they push forward.",
          },
          {
            id: "dar-nombre-y-dinero",
            texto: "Oh no, Leo! Are you hurt? Tell me what you need—I'll pay whatever it takes.",
            tipo: "error",
            dano: 2,
            respuestaEstafador:
              "Yes, it's Leo! Thank goodness you answered—I really do need money fast.",
            comentario:
              "Double risk (+2 danger): you handed them a real family name they didn’t know and offered to pay right away.",
          },
          {
            id: "llamar-numero-habitual",
            texto: "Hold on—I'm hanging up and calling your usual number right now to check.",
            tipo: "jaque",
            respuestaEstafador:
              "No, don't call that one! It's completely smashed—please just hear me out for one second.",
            comentario:
              "Check! Calling the number you already saved breaks the “it’s me” disguise immediately.",
          },
        ],
      },
      {
        id: "dinero-hoy",
        mensajeEstafador:
          "The tow truck is about to leave and my wallet is locked in the car. I need $400 sent in the next 15 minutes—please hurry!",
        hora: "2:15 PM",
        senal: "Money in a rush",
        explicacion:
          "Urgency shuts down calm thinking. When someone pushes you to pay in minutes, they don’t want you to pause and verify.",
        pista: "Look at the 15-minute countdown—they want money before you have time to think.",
        opciones: [
          {
            id: "frenar-prisa",
            texto: "I never send money in a rush over text. Wait until I can verify this.",
            tipo: "jaque",
            respuestaEstafador:
              "Grandma, I don't have time to wait! Look, if you won't send it yet, just promise me one thing...",
            comentario:
              "Check! Refusing to act under panic takes away the scammer’s strongest weapon.",
          },
          {
            id: "ofrecer-mitad",
            texto: "I only have $200 right now—tell me where to wire that.",
            tipo: "error",
            dano: 2,
            respuestaEstafador:
              "$200 helps right now! Grab a gift card at the nearest store and text me the code—hurry!",
            comentario:
              "Major risk (+2 danger): scammers gladly take whatever you offer first, then keep pushing for more.",
          },
          {
            id: "cuestionar-urgencia",
            texto: "Why does it have to be right this second? Can't the driver wait a bit?",
            tipo: "progreso",
            respuestaEstafador:
              "No, he says instant transfer only or he's impounding my car! Listen, please...",
            comentario:
              "Smart pause. Asking basic questions exposes how shaky a rushed story really is.",
          },
          {
            id: "enviar-tarjeta",
            texto: "Sending the $400 now—here is my card number so you can pay them right away.",
            tipo: "error",
            dano: 3,
            estafado: true,
            respuestaEstafador: "Got it. Thanks.",
            comentario: "Once a stranger has your card number or money, they vanish in seconds.",
          },
        ],
      },
      {
        id: "no-digas-nada",
        mensajeEstafador:
          "Please don't tell Mom or anyone else in the family—she'll be furious about the car. Keep this just between us, okay?",
        hora: "2:16 PM",
        senal: "Ask for secrecy",
        explicacion:
          "Keeping it secret stops you from checking with another relative who would spot the lie in seconds.",
        pista: "Ask yourself why a real family emergency would need to be hidden from Mom.",
        opciones: [
          {
            id: "prometer-silencio",
            texto: "Okay, I'll stay quiet for now if you promise to be careful.",
            tipo: "error",
            dano: 1,
            respuestaEstafador:
              "I promise. Just don't call anyone—stay on this chat and follow my payment steps.",
            comentario:
              "Secrecy isolates you from the people who could confirm the story with one phone call.",
          },
          {
            id: "cuestionar-secreto",
            texto: "Why would Mom be angry if you actually had an accident? That makes no sense.",
            tipo: "progreso",
            respuestaEstafador: "Forget it, you're not helping...",
            comentario:
              "Good instincts. Pushing back on the secrecy made the scammer realize the lie wasn’t working.",
          },
          {
            id: "comprar-tarjetas-secreto",
            texto:
              "Don't worry, I won't tell a soul. I'm buying the gift cards now to send the codes.",
            tipo: "error",
            dano: 3,
            estafado: true,
            respuestaEstafador: "Perfect. Send photos of the codes on the back right away.",
            comentario:
              "Secrecy plus gift cards is the scammer’s finish line—once the codes are sent, the money is gone.",
          },
          {
            id: "llamar-mama",
            texto: "No secrets. I'm calling your mom right now to check on you.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't call her—",
            comentario:
              "Checkmate! Bringing another family member into the loop ends this scam on the spot.",
          },
        ],
      },
    ],
    cierreVictoria: "Unknown number left the chat.",
    cierreEstafado: "Unknown number blocked you.",
    accion:
      "Hang up and call the number you already had. If someone rushes you for money and asks for secrecy, always check with family first.",
  },
};

/** Devuelve la conversación de un animal si ya está escrita. */
export function obtenerConversacion(animal: AnimalId): ConversacionTrampa | undefined {
  return CONVERSACIONES[animal];
}
