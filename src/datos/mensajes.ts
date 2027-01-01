import type { AnimalId } from "./animales";

/**
 * Outcome type for each of the four replies in a conversation section:
 * - `jaque`: spots the red flag directly and ends the simulation safely.
 * - `pass`: lowers alert level by 1 and moves to the next section.
 * - `fail`: raises alert level by 1 (and pauses for review at level 4 or on the final step).
 * - `death`: triggers the trap and pauses for safe-point review.
 */
export type TipoOpcion = "jaque" | "pass" | "fail" | "death";

/** One of the four reply choices shown inside the simulated chat. */
export type OpcionRespuesta = {
  id: string;
  texto: string;
  tipo: TipoOpcion;
  /** Immediate reply from the scammer right after the visitor chooses this option. */
  respuestaEstafador: string;
  /** Short, calm explanation of why this reply protects or exposes the visitor. */
  comentario: string;
};

/** One conversation step: a scammer message paired with its red flag and four replies. */
export type PasoConversacion = {
  id: string;
  mensajeEstafador: string;
  hora: string;
  /** Short name of the warning sign. */
  senal: string;
  /** Plain-language explanation of why this tactic works. */
  explicacion: string;
  /** Gentle hint shown when the visitor clicks "Give me a hint". */
  pista: string;
  opciones: OpcionRespuesta[];
};

/** Custom side-panel intro and closing copy for a scam story. */
export type IntroPanelTrampa = {
  titulo: string;
  texto: string;
  instruccion: string;
  victoriaPasoFinal: string;
};

/** Intro overlay copy shown during the 3D camera sequence. */
export type EscenaIntroTrampa = {
  tituloAlerta: string;
  subtituloAlerta: string;
  avanzarAlerta: string;
  avanzarZoom: string;
  /** Short heading for the scene context card. */
  situacionTitulo?: string;
  /** Brief context description written in second person ("you"). */
  situacionTexto?: string;
};

/** Browser forum banner shown above the thread in laptop scenarios. */
export type ContextoForo = {
  dominio: string;
  alerta: string;
  publicacionUsuario: string;
};

/** Complete interactive scam script for a single animal. */
export type ConversacionTrampa = {
  animal: AnimalId;
  /** Device rendered in 3D and 2D (defaults to phone). */
  dispositivo?: "telefono" | "laptop";
  /** Forum post banner when the scam takes place in a laptop browser. */
  contextoForo?: ContextoForo;
  /** Contact name or phone number shown in the chat header. */
  contacto: string;
  /** Secondary status line under the contact name. */
  subtitulo: string;
  /** Initial or symbol shown in the chat avatar (defaults to "?"). */
  avatar?: string;
  /** Starting status bar clock aligned with the opening message. */
  horaBarra?: string;
  introPanel?: IntroPanelTrampa;
  escenaIntro?: EscenaIntroTrampa;
  pasos: PasoConversacion[];
  /** System notice when the visitor stays safe and the scammer disconnects. */
  cierreVictoria: string;
  /** System notice reserved for full trap closure if needed. */
  cierreEstafado: string;
  /** Practical takeaway for real life shown at the end. */
  accion: string;
};

/**
 * Interactive scam scripts indexed by animal ID.
 * Each section provides one `jaque`, one `pass`, one `fail`, and one `death` option.
 */
export const CONVERSACIONES: Partial<Record<AnimalId, ConversacionTrampa>> = {
  avispa: {
    animal: "avispa",
    contacto: "+1 (555) 014-8923",
    subtitulo: "Unknown number",
    horaBarra: "2:14 PM",
    introPanel: {
      titulo: "Read carefully before replying",
      texto:
        "You just received an urgent text from an unknown number claiming to be family. Pick your reply in the phone.",
      instruccion: "Choose your reply inside the phone.",
      victoriaPasoFinal: "You stayed safe from The Wasp",
    },
    pasos: [
      {
        id: "numero-nuevo",
        mensajeEstafador:
          "Hi grandma, it's me! I had a minor car accident and my phone broke, so I'm texting from a friend's number.",
        hora: "2:14 PM",
        senal: "New number, no name",
        explicacion:
          "Scammers say “it’s me” so you guess a family member’s name yourself. Always call the number you already know.",
        pista:
          "Notice they never said their own name, and they are texting from an unknown number.",
        opciones: [
          {
            id: "guardar-numero",
            texto: "Okay, I'll save this new number right now.",
            tipo: "fail",
            respuestaEstafador:
              "Thanks grandma, you're a lifesaver. Listen, I'm still stuck by the road...",
            comentario:
              "Saving an unverified number makes it easier for a stranger to keep posing as family.",
          },
          {
            id: "preguntar-nombre",
            texto: "Wait—who is this? You didn't say your name.",
            tipo: "pass",
            respuestaEstafador:
              "Sorry, my hands are shaking—it's your oldest! Anyway, I'm in a real bind right now.",
            comentario:
              "Good reply. They dodged giving a real name, so stay alert for what comes next.",
          },
          {
            id: "dar-nombre-y-dinero",
            texto: "Oh no, are you hurt? Tell me where to send money right now.",
            tipo: "death",
            respuestaEstafador:
              "I'm okay, just shaken up. I'll send you the transfer link right away—please hurry.",
            comentario:
              "Offering money right away skips verifying who is actually behind an unknown number.",
          },
          {
            id: "llamar-numero-habitual",
            texto: "I'm closing this chat and calling your usual number to check.",
            tipo: "jaque",
            respuestaEstafador: "Wait, no, don't call that one—",
            comentario:
              "You spotted the red flag. Calling the number you already saved breaks the “it’s me” disguise right away.",
          },
        ],
      },
      {
        id: "dinero-hoy",
        mensajeEstafador:
          "The tow truck is about to leave and my wallet is locked in the car. I need $400 sent in 15 minutes—please hurry!",
        hora: "2:15 PM",
        senal: "Money in a rush",
        explicacion:
          "Urgency shuts down calm thinking. When someone pushes you to pay in minutes, they want you to act before checking.",
        pista: "Look at the 15-minute deadline—they want money before you have time to verify.",
        opciones: [
          {
            id: "frenar-prisa",
            texto: "I never send money in a rush. I'm calling family to check.",
            tipo: "jaque",
            respuestaEstafador: "Forget it, I don't have time for this—",
            comentario:
              "You spotted the red flag. Refusing to rush and checking with a number you already know stops the scam.",
          },
          {
            id: "ofrecer-mitad",
            texto: "I only have $200 right now. How should I send it?",
            tipo: "fail",
            respuestaEstafador:
              "$200 helps right now! Stay quiet and I'll tell you where to get gift cards...",
            comentario:
              "Offering even a smaller amount keeps the scammer hooked and invites bigger demands.",
          },
          {
            id: "cuestionar-urgencia",
            texto: "Why right this second? Can't the tow driver wait a bit?",
            tipo: "pass",
            respuestaEstafador:
              "No, he says instant transfer only or he's impounding my car! Listen, please...",
            comentario:
              "Good reply. Questioning the rush shows how shaky an urgent story really is.",
          },
          {
            id: "enviar-tarjeta",
            texto: "Here is my card number so you can pay the $400 now.",
            tipo: "death",
            respuestaEstafador: "Got it. Thanks.",
            comentario: "Once a stranger has your card number, they can drain your money in seconds.",
          },
        ],
      },
      {
        id: "no-digas-nada",
        mensajeEstafador:
          "Please don't tell Mom or anyone in the family—she'll be furious about the car. Keep this just between us, okay?",
        hora: "2:16 PM",
        senal: "Ask for secrecy",
        explicacion:
          "Keeping it secret stops you from checking with another relative who would spot the lie right away.",
        pista: "Ask yourself why a real family emergency would need to be hidden from Mom.",
        opciones: [
          {
            id: "prometer-silencio",
            texto: "Okay, I'll stay quiet if you promise to be careful.",
            tipo: "fail",
            respuestaEstafador:
              "I promise. Stay on this chat and don't call anyone—follow my payment steps.",
            comentario:
              "Secrecy isolates you from the relatives who could confirm the story with one call.",
          },
          {
            id: "cuestionar-secreto",
            texto: "Why hide an accident from Mom? That makes no sense.",
            tipo: "pass",
            respuestaEstafador:
              "Because she'll panic! Please, just trust me—I only have a few minutes left...",
            comentario:
              "Good reply. Pushing back on secrecy keeps you calm and stops them from isolating you.",
          },
          {
            id: "comprar-tarjetas-secreto",
            texto: "I won't tell anyone. I'm buying the gift cards right now.",
            tipo: "death",
            respuestaEstafador: "Perfect. Send photos of the codes on the back right away.",
            comentario:
              "Secrecy plus gift cards is the scammer’s goal—once codes are shared, the money is gone.",
          },
          {
            id: "llamar-mama",
            texto: "No secrets. I'm calling your mom right now to check on you.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't call her—",
            comentario:
              "You spotted the red flag. Looping in another family member ends this scam right away.",
          },
        ],
      },
    ],
    cierreVictoria: "Unknown number left the chat.",
    cierreEstafado: "Unknown number blocked you.",
    accion:
      "Stop texting and call the number you already know. If someone rushes you for money or asks for secrecy, check with family first.",
  },
  serpiente: {
    animal: "serpiente",
    contacto: "Alex Rivera",
    subtitulo: "Online · Chatting for 4 months",
    avatar: "A",
    horaBarra: "4:02 PM",
    introPanel: {
      titulo: "Read carefully before replying",
      texto: "Review each message from Alex and choose how you want to respond inside the phone.",
      instruccion: "Choose your reply inside the phone.",
      victoriaPasoFinal: "You stayed safe from The Snake",
    },
    escenaIntro: {
      tituloAlerta: "New message · Alex",
      subtituloAlerta: "Coffee shop date",
      avanzarAlerta: "Press any key to get closer",
      situacionTitulo: "Months of texting, another sudden change",
      situacionTexto:
        "You have texted Alex every day for four months. They canceled your first two plans at the last minute, and now another message arrives while you wait at the café.",
      avanzarZoom: "Press any key to look at the phone",
    },
    pasos: [
      {
        id: "cancelacion-encanto",
        mensajeEstafador:
          "Sweetheart, I'm heartbroken. My flight got held up at the departure gate over a ticket issue, so I'll miss our café date. You're the only one who truly gets me.",
        hora: "4:02 PM",
        senal: "Last-minute cancel & flattery",
        explicacion:
          "Romance scammers build warmth for months, then invent last-minute excuses so you never meet or see them live.",
        pista:
          "After months of texting, they canceled right before meeting while showering you with flattery.",
        opciones: [
          {
            id: "consolar-sin-dudar",
            texto: "Oh no, I'm sorry! What happened at the departure gate?",
            tipo: "fail",
            respuestaEstafador:
              "Thank you for being so patient, my love. You have the kindest heart...",
            comentario:
              "Accepting another sudden excuse without questions lets them steer the chat toward a crisis.",
          },
          {
            id: "pedir-videollamada",
            texto: "This is the third time you've canceled. Can we video call?",
            tipo: "pass",
            respuestaEstafador:
              "I wish I could! My phone camera broke on the trip and the airport Wi-Fi is awful...",
            comentario:
              "Good reply. Asking for a live video call exposes how they always hide their face.",
          },
          {
            id: "exigir-video-ahora",
            texto: "Four months with no video call is enough. Call me live now.",
            tipo: "jaque",
            respuestaEstafador: "Wow, after everything we shared you don't trust me? Fine—",
            comentario:
              "You spotted the red flag. Insisting on seeing them live breaks the disguise before money comes up.",
          },
          {
            id: "ofrecer-boleto",
            texto: "I trust you, Alex. Send the airline details and I'll buy a ticket.",
            tipo: "death",
            respuestaEstafador:
              "You truly are my angel. Let me send you my agent's instant transfer details.",
            comentario:
              "Paying for someone you have never met in person is the exact moment romance scammers wait months for.",
          },
        ],
      },
      {
        id: "crisis-en-secreto",
        mensajeEstafador:
          "My bank froze my travel card over a paperwork mix-up and I'm so embarrassed. Please don't mention this to your friends or family—they wouldn't understand us.",
        hora: "4:04 PM",
        senal: "Sudden crisis & secrecy",
        explicacion:
          "They invent an embarrassing problem and ask you to hide it so friends or family cannot warn you.",
        pista:
          "Notice the sudden frozen card—and how they asked you to hide it from people you trust.",
        opciones: [
          {
            id: "cuestionar-secreto-cita",
            texto: "Why hide a card mix-up? Your bank or airline should fix it.",
            tipo: "pass",
            respuestaEstafador:
              "I tried the bank and they put me on hold for 48 hours... I have nowhere else to turn.",
            comentario:
              "Good reply. Questioning secrecy breaks the isolation bubble romance scammers rely on.",
          },
          {
            id: "romper-aislamiento",
            texto: "Hiding a money issue is a red flag. I'm asking family and stopping.",
            tipo: "jaque",
            respuestaEstafador: "No, wait, please don't bring anyone else into this—",
            comentario:
              "You spotted the red flag. Refusing secrecy and talking with someone you trust stops the scam.",
          },
          {
            id: "guardar-secreto-alex",
            texto: "Don't be embarrassed, I won't tell anyone. How much trouble is it?",
            tipo: "fail",
            respuestaEstafador: "You're the only one I can count on. That means the world to me...",
            comentario:
              "Promising secrecy isolates you and opens the door for them to ask for money next.",
          },
          {
            id: "pagar-aduana-secreto",
            texto: "I'll keep it between us. Send the account number and I'll cover it.",
            tipo: "death",
            respuestaEstafador:
              "Thank you, my love. Send it by instant transfer right now so I can board.",
            comentario:
              "Secrecy plus an instant transfer to an online-only contact means both the money and “Alex” disappear.",
          },
        ],
      },
      {
        id: "culpa-y-transferencia",
        mensajeEstafador:
          "I hate asking, my love, but if you wire $600 for the rebooking fee, I'll pay you back double the second I land tonight. If you really care about me, please help.",
        hora: "4:07 PM",
        senal: "Guilt & a wire transfer",
        explicacion:
          "After months of affection, the real goal appears: an untraceable transfer wrapped in guilt and a promise to repay.",
        pista:
          "They are using your feelings (“if you really care about me”) to push for a $600 wire transfer.",
        opciones: [
          {
            id: "enviar-600",
            texto: "Of course I care. I'm wiring the $600 now—see you tonight!",
            tipo: "death",
            respuestaEstafador: "Received! Boarding now, talk soon.",
            comentario:
              "Once a wire transfer is sent, it cannot be reversed—and the flight never existed.",
          },
          {
            id: "enviar-parte",
            texto: "I can't send $600, but maybe I can send $150 to start?",
            tipo: "fail",
            respuestaEstafador:
              "Send the $150 right now and I'll show you how to cover the rest with gift cards...",
            comentario:
              "Sending a smaller amount shows the guilt tactic works and leads to bigger demands.",
          },
          {
            id: "limite-firme",
            texto: "I never wire money to someone I haven't met. Goodbye.",
            tipo: "jaque",
            respuestaEstafador: "Wait, please, don't block me—",
            comentario:
              "You spotted the red flag. A firm rule against wiring money to online-only contacts keeps your savings safe.",
          },
          {
            id: "rechazar-culpa",
            texto: "Real care doesn't use guilt for $600. I'm not sending money.",
            tipo: "pass",
            respuestaEstafador: "Fine, forget I ever asked...",
            comentario:
              "Good reply. Calling out the guilt trip and refusing to pay leaves the scammer with nothing to pull on.",
          },
        ],
      },
    ],
    cierreVictoria: "Alex Rivera went offline.",
    cierreEstafado: "Alex Rivera deleted their account.",
    accion:
      "Never send money, wire transfers, or gift cards to someone you have not met in person. Talk it over with a friend or family member first.",
  },
  rata: {
    animal: "rata",
    dispositivo: "laptop",
    contextoForo: {
      dominio: "deals-forum.example.com/streaming-promo",
      alerta: "Pop-up warning: “3 critical viruses found on this PC!”",
      publicacionUsuario:
        "You posted: “Clicked the promo link here and got a virus pop-up—how do I clear it?”",
    },
    contacto: "TechHelper_Sam",
    subtitulo: "Forum reply · Offered to help 10s ago",
    avatar: "S",
    horaBarra: "3:18 PM",
    introPanel: {
      titulo: "Read carefully before replying",
      texto:
        "A stranger replied to your forum post offering to fix the virus warning. Pick your answer inside the laptop.",
      instruccion: "Choose your reply inside the laptop.",
      victoriaPasoFinal: "You stayed safe from The Rat",
    },
    escenaIntro: {
      tituloAlerta: "Virus Warning · 1 new forum reply",
      subtituloAlerta: "TechHelper_Sam replied to your post",
      avanzarAlerta: "Press any key to get closer",
      situacionTitulo: "One promo link, one loud pop-up",
      situacionTexto:
        "You clicked a streaming promo link in a forum and a loud virus warning popped up. You asked for help in the thread, and someone offered to fix your laptop right away.",
      avanzarZoom: "Press any key to look at the laptop",
    },
    pasos: [
      {
        id: "ayuda-inmediata",
        mensajeEstafador:
          "Hey! Saw your comment on the promo thread. Don't close that tab or restart—that virus steals banking passwords in minutes. I fix these every day, I can clean it for you for free.",
        hora: "3:18 PM",
        senal: "Fake virus & instant rescue",
        explicacion:
          "Scammers post the bait link and wait in the same thread pretending to help. A browser warning is just a webpage—closing the tab removes it.",
        pista:
          "Notice how fast a stranger jumped in under the exact same post where the shady link came from.",
        opciones: [
          {
            id: "seguir-instrucciones-foro",
            texto: "Thanks! I won't touch anything—tell me what to do first.",
            tipo: "fail",
            respuestaEstafador:
              "Good call, stay calm. You caught it just in time—here is the quick fix...",
            comentario:
              "Trusting a stranger who appeared under a shady link lets them guide you deeper into the trap.",
          },
          {
            id: "dudar-diagnostico",
            texto: "How can you diagnose a virus from one comment? It's just a pop-up.",
            tipo: "pass",
            respuestaEstafador:
              "I've seen that exact streaming pop-up all week, trust me it hides in your system files too!",
            comentario:
              "Good reply. Nobody can diagnose your laptop from a single forum comment.",
          },
          {
            id: "cerrar-pestana-bloquear",
            texto: "That's a fake browser pop-up. I'm closing the tab and leaving.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't close it! You'll lose all your—",
            comentario:
              "You spotted the red flag. Fake virus alerts live inside the webpage—closing the tab stops the scam right away.",
          },
          {
            id: "compartir-contrasena-laptop",
            texto: "Thanks! Here is my email and laptop password so you can check.",
            tipo: "death",
            respuestaEstafador: "Got them, thanks! Leave your laptop on while I log in.",
            comentario:
              "Sharing your login password hands a stranger full access to your accounts and files.",
          },
        ],
      },
      {
        id: "instalar-acceso-remoto",
        mensajeEstafador:
          "It's super easy: download QuickFix Remote from fix-tools.example.com and send me the 9-digit code on your screen. I'll jump in and clean it in two minutes.",
        hora: "3:19 PM",
        senal: "Remote-access program",
        explicacion:
          "Remote-access apps let a stranger control your mouse, keyboard, and saved passwords. Never install one for someone you met online.",
        pista:
          "Ask yourself why a stranger in a forum wants remote control of your laptop and an access code.",
        opciones: [
          {
            id: "negar-control-remoto",
            texto: "I don't want remote control on my laptop. I'll run my own antivirus.",
            tipo: "pass",
            respuestaEstafador:
              "Built-in antivirus won't catch this one—and the countdown on your screen is already ticking!",
            comentario:
              "Good reply. Refusing remote access keeps the stranger locked outside your computer.",
          },
          {
            id: "instalar-y-enviar-codigo",
            texto: "I installed QuickFix Remote—the code is 482-917-305. Go ahead!",
            tipo: "death",
            respuestaEstafador:
              "Connected! Don't touch your mouse while I open your browser and files.",
            comentario:
              "Once you share a remote-access code, a stranger controls your entire computer, including passwords and banking.",
          },
          {
            id: "descargar-enlace-extrano",
            texto: "I downloaded the file from your link. Where is the code?",
            tipo: "fail",
            respuestaEstafador:
              "Awesome! Double-click it, hit Allow on every prompt, and read me the numbers...",
            comentario:
              "Downloading files from a stranger’s link can harm your computer even before you share a code.",
          },
          {
            id: "rechazar-programa-salir",
            texto: "No stranger gets remote access to my laptop. I'm blocking you.",
            tipo: "jaque",
            respuestaEstafador: "Hold on, I'm only trying to help—",
            comentario:
              "You spotted the red flag. Refusing remote-access software blocks The Rat’s way into your laptop.",
          },
        ],
      },
      {
        id: "panico-y-banco",
        mensajeEstafador:
          "My scanner shows your bank login is exposed! Open your bank page or enter your card into the free cleaner now, or your laptop locks permanently in 5 minutes.",
        hora: "3:21 PM",
        senal: "Panic & fake cleanup fee",
        explicacion:
          "Fake countdowns and threats about locked files are built to cause panic. Real security tools never ask for your bank login or card.",
        pista:
          "Look at the 5-minute threat and the sudden push to open your bank or type in your card number.",
        opciones: [
          {
            id: "exponer-escaneo-falso",
            texto: "You can't scan my laptop from a forum, and I won't share my bank.",
            tipo: "jaque",
            respuestaEstafador: "Whatever, good luck with your broken laptop—",
            comentario:
              "You spotted the red flag. Calling out the fake scan and protecting your banking details ends the scam.",
          },
          {
            id: "preguntar-costo-limpiador",
            texto: "Wait, how much does the cleaner cost? I can't lose my work files.",
            tipo: "fail",
            respuestaEstafador:
              "Just $29.99 with your card and I'll stay on screen to unlock everything for you...",
            comentario:
              "Letting fear steer you into asking about a fee keeps you hooked while they push for your card.",
          },
          {
            id: "ingresar-tarjeta-y-banco",
            texto: "Okay, I'm entering my card and opening my bank page now.",
            tipo: "death",
            respuestaEstafador: "Perfect, keep that bank tab open and don't move the mouse.",
            comentario:
              "Once a stranger has your card or sees your open bank session, they can drain your account in minutes.",
          },
          {
            id: "ignorar-cuenta-regresiva",
            texto: "A 5-minute lock sounds fake. I'm closing this and asking a real shop.",
            tipo: "pass",
            respuestaEstafador: "Fine, don't say I didn't warn you...",
            comentario:
              "Good reply. Ignoring fake countdowns and keeping your financial info private keeps you safe.",
          },
        ],
      },
    ],
    cierreVictoria: "TechHelper_Sam deleted their forum account.",
    cierreEstafado: "Remote session started · TechHelper_Sam took control.",
    accion:
      "Close the warning tab and do not install anything. Never give a stranger remote access, passwords, or your card to “fix” a computer.",
  },
};

/** Returns the interactive script for an animal when available. */
export function obtenerConversacion(animal: AnimalId): ConversacionTrampa | undefined {
  return CONVERSACIONES[animal];
}
