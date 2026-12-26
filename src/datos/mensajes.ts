import type { AnimalId } from "./animales";

/**
 * Valor que cumple cada una de las 4 respuestas de una sección:
 * - `jaque`: atrapa al estafador y termina la trampa al instante, sin importar la sección.
 * - `pass`: restaura 1 punto de tranquilidad y avanza a la siguiente sección (llegar a Seguro no termina).
 * - `fail`: respuesta errónea, quita 1 punto y provoca cambio a la siguiente sección (al llegar a Estafado se pierde).
 * - `death`: respuesta fatal, termina la trampa de inmediato con victoria del estafador.
 */
export type TipoOpcion = "jaque" | "pass" | "fail" | "death";

/** Una de las cuatro respuestas que la persona puede elegir en el chat del teléfono. */
export type OpcionRespuesta = {
  id: string;
  texto: string;
  tipo: TipoOpcion;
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
 * Cada sección tiene 4 opciones: 1 `jaque`, 1 `pass`, 1 `fail` y 1 `death`.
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
            tipo: "fail",
            respuestaEstafador:
              "Thanks grandma, you're a lifesaver. Listen, I'm still stuck by the road...",
            comentario:
              "Careful: saving an unverified number makes it easier for a stranger to pose as family.",
          },
          {
            id: "preguntar-nombre",
            texto: "Wait—who is this? You didn't even say your name.",
            tipo: "pass",
            respuestaEstafador:
              "Oh sorry, my hands are shaking—it's your oldest! Anyway, I'm in a real bind right now.",
            comentario:
              "Good question. They dodged giving a real name, so stay alert as they keep pushing.",
          },
          {
            id: "dar-nombre-y-dinero",
            texto:
              "Oh no, Leo! Don't worry—here is my card number and PIN, take whatever you need right now.",
            tipo: "death",
            respuestaEstafador: "Got it, thanks grandma. Don't call me.",
            comentario:
              "Fatal mistake: you handed a stranger both a real family name and direct access to your money.",
          },
          {
            id: "llamar-numero-habitual",
            texto: "Hold on—I'm hanging up and calling your usual number right now to check.",
            tipo: "jaque",
            respuestaEstafador: "Wait, no, don't call that one—",
            comentario:
              "Checkmate! Calling the number you already saved breaks the “it’s me” disguise on the spot.",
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
            texto: "I never send money in a rush over text. I'm calling the family to verify this.",
            tipo: "jaque",
            respuestaEstafador: "Forget it, I don't have time for this—",
            comentario:
              "Checkmate! Refusing to act under panic and checking out-of-band ends the scam immediately.",
          },
          {
            id: "ofrecer-mitad",
            texto: "I only have $200 right now—tell me how you want me to send it.",
            tipo: "fail",
            respuestaEstafador:
              "$200 helps right now! Just keep quiet and I'll tell you where to get gift cards...",
            comentario:
              "Risky reply: offering money keeps the scammer hooked and pushes you deeper into the trap.",
          },
          {
            id: "cuestionar-urgencia",
            texto: "Why does it have to be right this second? Can't the driver wait a bit?",
            tipo: "pass",
            respuestaEstafador:
              "No, he says instant transfer only or he's impounding my car! Listen, please...",
            comentario:
              "Smart pause. Questioning the rush exposes how shaky an urgent story really is.",
          },
          {
            id: "enviar-tarjeta",
            texto: "Sending the $400 now—here is my card number so you can pay them right away.",
            tipo: "death",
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
            tipo: "fail",
            respuestaEstafador:
              "I promise. Stay on this chat and don't call anyone—follow my payment steps.",
            comentario:
              "Secrecy isolates you from the people who could confirm the story with one phone call.",
          },
          {
            id: "cuestionar-secreto",
            texto: "Why would Mom be angry if you actually had an accident? That makes no sense.",
            tipo: "pass",
            respuestaEstafador: "Forget it, you're not helping...",
            comentario:
              "Good instincts. Pushing back on the secrecy made the scammer realize the lie wasn’t working.",
          },
          {
            id: "comprar-tarjetas-secreto",
            texto:
              "Don't worry, I won't tell a soul. I'm buying the gift cards now to send the codes.",
            tipo: "death",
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
