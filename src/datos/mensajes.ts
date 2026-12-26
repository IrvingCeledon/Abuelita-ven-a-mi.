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

/** Textos del panel derecho personalizados para cada historia. */
export type IntroPanelTrampa = {
  titulo: string;
  texto: string;
  instruccion: string;
  victoriaPasoFinal: string;
};

/** Textos de la secuencia inicial 3D adaptados a cada escenario. */
export type EscenaIntroTrampa = {
  tituloAlerta: string;
  subtituloAlerta: string;
  avanzarAlerta: string;
  avanzarZoom: string;
  /** Título breve sobre la situación del personaje durante el zoom. */
  situacionTitulo?: string;
  /** Descripción corta de la situación (en inglés, palabras simples). */
  situacionTexto?: string;
};

/** Contexto visible en la parte superior del navegador de la laptop (foro + alerta). */
export type ContextoForo = {
  dominio: string;
  alerta: string;
  publicacionUsuario: string;
};

/** Conversación interactiva completa para un animal. */
export type ConversacionTrampa = {
  animal: AnimalId;
  /** Dispositivo 3D que usa el personaje en su escenario (por defecto teléfono). */
  dispositivo?: "telefono" | "laptop";
  /** Contexto breve del hilo del foro cuando el escenario ocurre en una laptop. */
  contextoForo?: ContextoForo;
  /** Nombre o número que aparece arriba en la app de mensajería. */
  contacto: string;
  /** Línea secundaria bajo el contacto, como en un chat real. */
  subtitulo: string;
  /** Símbolo o inicial dentro del avatar del chat (por defecto "?"). */
  avatar?: string;
  /** Hora mostrada en la barra superior del teléfono. */
  horaBarra?: string;
  introPanel?: IntroPanelTrampa;
  escenaIntro?: EscenaIntroTrampa;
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
  serpiente: {
    animal: "serpiente",
    contacto: "Alex Rivera",
    subtitulo: "Online · Chatting for 4 months",
    avatar: "A",
    horaBarra: "4:07 PM",
    introPanel: {
      titulo: "Read carefully before replying",
      texto:
        "Alex just texted while you wait at the coffee shop. Choose your reply inside the phone to stay safe.",
      instruccion: "Choose your reply inside the phone.",
      victoriaPasoFinal: "You stayed safe from The Snake",
    },
    escenaIntro: {
      tituloAlerta: "New message · Alex",
      subtituloAlerta: "Just arrived at the café",
      avanzarAlerta: "Press any key to get closer",
      situacionTitulo: "Months of texting, one first date",
      situacionTexto:
        "You’ve been talking with Alex every day for months. Today is finally the day you meet at the coffee shop—and a new message just popped up.",
      avanzarZoom: "Press any key to look at the phone",
    },
    pasos: [
      {
        id: "cancelacion-encanto",
        mensajeEstafador:
          "Sweetheart, I'm heartbroken. My flight got held up at customs and I won't make it to the café today. You're the only person who truly understands me.",
        hora: "4:02 PM",
        senal: "Last-minute cancel & flattery",
        explicacion:
          "Romance scammers build affection for months, then always invent a last-minute excuse so you never meet or see them live.",
        pista:
          "After months of talking, they canceled right before meeting while showering you with sweet words.",
        opciones: [
          {
            id: "consolar-sin-dudar",
            texto: "Oh no, I'm so sorry! Don't worry about today—tell me what happened at customs.",
            tipo: "fail",
            respuestaEstafador:
              "Thank you for being so patient with me, my love. You have the kindest heart...",
            comentario:
              "Careful: accepting another sudden cancellation without questions lets them steer the story toward a crisis.",
          },
          {
            id: "pedir-videollamada",
            texto:
              "This is the third time you've canceled right before meeting. Can we at least do a quick video call?",
            tipo: "pass",
            respuestaEstafador:
              "I wish I could! My phone camera broke on the trip and the airport Wi-Fi is awful...",
            comentario:
              "Good instinct. Asking for a live video call exposes how they always have an excuse to hide their face.",
          },
          {
            id: "exigir-video-ahora",
            texto:
              "Four months of texting and zero meetings or video calls is too much. Video call me right now or I'm done.",
            tipo: "jaque",
            respuestaEstafador: "Wow, after everything we shared you don't trust me? Fine—",
            comentario:
              "Checkmate! Insisting on seeing them live breaks the illusion before the scammer can spring the money trap.",
          },
          {
            id: "ofrecer-boleto",
            texto:
              "I trust you completely, Alex. Send me the airline details and I'll buy you a new ticket right now.",
            tipo: "death",
            respuestaEstafador:
              "You truly are my angel. Let me send you my agent's instant transfer details.",
            comentario:
              "Fatal mistake: offering to pay for someone you have never met in person is the exact moment romance scammers wait months for.",
          },
        ],
      },
      {
        id: "crisis-en-secreto",
        mensajeEstafador:
          "The officers froze my travel card over a paperwork mix-up and I'm so embarrassed. Please don't mention this to your friends or family—they wouldn't understand what we have.",
        hora: "4:05 PM",
        senal: "Sudden crisis & secrecy",
        explicacion:
          "They introduce an embarrassing problem and ask you to hide it so friends or family can’t spot the pattern and warn you.",
        pista:
          "Notice how a frozen card suddenly appeared—and they asked you to keep it secret from the people who care about you.",
        opciones: [
          {
            id: "cuestionar-secreto-cita",
            texto:
              "Why would my friends judge a travel mix-up? An airline or bank should fix that, not a secret chat.",
            tipo: "pass",
            respuestaEstafador:
              "I tried the bank and they put me on hold for 48 hours... I just have nowhere else to turn.",
            comentario:
              "Smart pause. Pushing back on secrecy breaks the isolation bubble romance scammers rely on.",
          },
          {
            id: "romper-aislamiento",
            texto:
              "Asking me to hide a money problem from my family is a red flag. I'm talking to someone I trust and ending this.",
            tipo: "jaque",
            respuestaEstafador: "No, wait, please don't bring anyone else into this—",
            comentario:
              "Checkmate! Refusing secrecy and looping in someone you trust stops a romance scam cold.",
          },
          {
            id: "guardar-secreto-alex",
            texto: "Don't be embarrassed, I won't tell a soul. How much trouble are you in?",
            tipo: "fail",
            respuestaEstafador: "You're the only one I can count on. That means the world to me...",
            comentario:
              "Risky reply: promising to keep it secret isolates you and invites them to ask for money next.",
          },
          {
            id: "pagar-aduana-secreto",
            texto:
              "I'll keep it just between us. Send me the account number and I'll cover the fee for you.",
            tipo: "death",
            respuestaEstafador:
              "Thank you, my love. Send it by instant transfer right now so they let me go.",
            comentario:
              "Fatal mistake: secrecy plus an instant transfer to someone you’ve never met means both the money and “Alex” vanish.",
          },
        ],
      },
      {
        id: "culpa-y-transferencia",
        mensajeEstafador:
          "I hate asking you this, my love, but if you wire $600 for the release fee, I'll pay you back double the second I land tonight. If you really care about me, please help.",
        hora: "4:07 PM",
        senal: "Guilt & a wire transfer",
        explicacion:
          "After months of warmth, the real goal finally shows up: an untraceable transfer wrapped in guilt and a promise to repay that never comes.",
        pista:
          "They are using your feelings (“if you really care about me”) to push for a $600 wire transfer.",
        opciones: [
          {
            id: "enviar-600",
            texto: "Of course I care about you. I'm wiring the $600 right now—see you tonight!",
            tipo: "death",
            respuestaEstafador: "Received! Boarding now, talk soon.",
            comentario:
              "Once a wire transfer is sent, it can’t be reversed—and the flight never existed.",
          },
          {
            id: "enviar-parte",
            texto: "I can't send $600, maybe I can send $150 to help you get started?",
            tipo: "fail",
            respuestaEstafador:
              "Send the $150 right now and I'll show you how to cover the rest with gift cards...",
            comentario:
              "Careful: sending even a smaller amount shows the guilt tactic works and leads to bigger demands.",
          },
          {
            id: "limite-firme",
            texto:
              "I never send money to someone I haven't met in person, and real care doesn't use guilt. Goodbye.",
            tipo: "jaque",
            respuestaEstafador: "Wait, please, don't block me—",
            comentario:
              "Checkmate! A firm rule against sending money to online-only contacts protects both your heart and your savings.",
          },
          {
            id: "rechazar-culpa",
            texto:
              "If you really cared about me, you wouldn't guilt me into wiring $600. I'm not sending anything.",
            tipo: "pass",
            respuestaEstafador: "Fine, forget I ever asked...",
            comentario:
              "Well done. Calling out the guilt trip and refusing to pay leaves the scammer with nothing to pull on.",
          },
        ],
      },
    ],
    cierreVictoria: "Alex Rivera went offline.",
    cierreEstafado: "Alex Rivera deleted their account.",
    accion:
      "Never send money, wire transfers, or gift cards to someone you haven’t met in person. Always talk it through with a friend or family member first.",
  },
  rata: {
    animal: "rata",
    dispositivo: "laptop",
    contextoForo: {
      dominio: "deals-forum.example.com/streaming-promo",
      alerta: "Pop-up warning: “3 critical viruses found on this PC!”",
      publicacionUsuario:
        "You posted: “Clicked the streaming promo link here and got a virus pop-up—anyone know how to clear it?”",
    },
    contacto: "TechHelper_Sam",
    subtitulo: "Forum reply · Offered to help 10s ago",
    avatar: "S",
    horaBarra: "3:21 PM",
    introPanel: {
      titulo: "Read carefully before replying",
      texto:
        "A loud virus pop-up hit your laptop after clicking a streaming promo link. Choose how to answer the stranger offering help.",
      instruccion: "Choose your reply inside the laptop.",
      victoriaPasoFinal: "You stayed safe from The Rat",
    },
    escenaIntro: {
      tituloAlerta: "Virus Warning · 1 new forum reply",
      subtituloAlerta: "TechHelper_Sam offered to fix your laptop",
      avanzarAlerta: "Press any key to get closer",
      situacionTitulo: "One promo link, one scary pop-up",
      situacionTexto:
        "You clicked a streaming promo link in a forum and a loud virus warning popped up. You asked for help in the same thread—and someone offered to fix it right away.",
      avanzarZoom: "Press any key to look at the laptop",
    },
    pasos: [
      {
        id: "ayuda-inmediata",
        mensajeEstafador:
          "Hey! Saw your comment on the promo thread. Don't close that tab or restart—that virus steals banking passwords in minutes. I fix these every day, I can walk you through cleaning it right now for free.",
        hora: "3:18 PM",
        senal: "Fake virus & instant rescue",
        explicacion:
          "Scammers post the bait link and wait in the same thread pretending to be helpful strangers. A browser warning is just a webpage—closing the tab removes it.",
        pista:
          "Notice how fast a stranger jumped in to help on the exact same post where the shady promo link came from.",
        opciones: [
          {
            id: "seguir-instrucciones-foro",
            texto: "Oh man, thanks! I won't touch anything—tell me what I need to do first.",
            tipo: "fail",
            respuestaEstafador:
              "Good call, stay calm. You caught it just in time—here is the quick fix...",
            comentario:
              "Careful: trusting a stranger who appeared right under a shady link lets them guide you deeper into their trap.",
          },
          {
            id: "dudar-diagnostico",
            texto:
              "Wait—how do you know what virus it is just from my comment? It only popped up in my browser.",
            tipo: "pass",
            respuestaEstafador:
              "I've seen that exact streaming pop-up all week, trust me it hides in your system files too!",
            comentario:
              "Good question. Nobody can diagnose your laptop from a single forum comment—they’re trying to keep you scared.",
          },
          {
            id: "cerrar-pestana-bloquear",
            texto:
              "This is just a fake browser pop-up from that promo link. I'm closing the browser and leaving this thread.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't close it! You'll lose all your—",
            comentario:
              "Checkmate! Fake virus alerts live inside the webpage—closing the browser and ignoring forum “helpers” stops The Rat on the spot.",
          },
          {
            id: "compartir-contrasena-laptop",
            texto:
              "Thank you so much! Here is my email and laptop login password so you can check it right away.",
            tipo: "death",
            respuestaEstafador: "Got them, thanks! Leave your laptop on while I log in.",
            comentario:
              "Fatal mistake: sharing your login password hands a stranger full access to your accounts and files in seconds.",
          },
        ],
      },
      {
        id: "instalar-acceso-remoto",
        mensajeEstafador:
          "It's super easy: download QuickFix Remote from fix-tools.example.com and send me the 9-digit code on your screen. That way I can jump in and clean the virus for you in two minutes.",
        hora: "3:19 PM",
        senal: "Remote-access program",
        explicacion:
          "Remote-access apps let a stranger control your mouse, keyboard, and saved passwords from anywhere. Never install one for someone you met online.",
        pista:
          "Ask yourself why a friendly stranger in a forum wants you to install a remote-control app and send an access code.",
        opciones: [
          {
            id: "negar-control-remoto",
            texto:
              "I'm not comfortable letting someone control my laptop remotely. Can't I just run my own antivirus?",
            tipo: "pass",
            respuestaEstafador:
              "Built-in antivirus won't catch this one—and the countdown on your screen is already ticking!",
            comentario:
              "Smart boundary. Refusing remote access keeps the scammer locked outside your computer.",
          },
          {
            id: "instalar-y-enviar-codigo",
            texto:
              "Okay, I installed QuickFix Remote—the code is 482-917-305. Go ahead and clean it!",
            tipo: "death",
            respuestaEstafador:
              "Connected! Don't touch your mouse while I open your browser and files.",
            comentario:
              "Fatal mistake: once you share a remote-access code, the scammer controls your entire computer—passwords, banking, and all.",
          },
          {
            id: "descargar-enlace-extrano",
            texto: "I just downloaded the file from your link. What does the code screen look like?",
            tipo: "fail",
            respuestaEstafador:
              "Awesome! Double-click it, hit Allow on every prompt, and read me the numbers...",
            comentario:
              "Risky move: downloading files from a stranger’s link can infect your computer even before you share a code.",
          },
          {
            id: "rechazar-programa-salir",
            texto:
              "Nobody from a forum is getting remote access to my laptop. I'm closing the warning and blocking you.",
            tipo: "jaque",
            respuestaEstafador: "Hold on, I'm only trying to help—",
            comentario:
              "Checkmate! Refusing to install remote-access software cuts off The Rat’s only way into your laptop.",
          },
        ],
      },
      {
        id: "panico-y-banco",
        mensajeEstafador:
          "Look, my scanner shows your bank login is already exposed! Open your bank page or enter your card into the free cleaner right now, or your laptop locks permanently in 5 minutes.",
        hora: "3:21 PM",
        senal: "Panic & fake cleanup fee",
        explicacion:
          "Fake countdowns and threats about locked files are built to trigger panic. Real security tools never ask for your bank login or card to clear a virus.",
        pista:
          "Look at the 5-minute threat and the sudden push to open your bank or type in your card number.",
        opciones: [
          {
            id: "exponer-escaneo-falso",
            texto:
              "You can't scan my laptop from a forum chat, and real tech support never asks for my bank or card. We're done.",
            tipo: "jaque",
            respuestaEstafador: "Whatever, good luck with your broken laptop—",
            comentario:
              "Checkmate! Calling out the impossible “remote scan” and protecting your banking details shuts down the scam completely.",
          },
          {
            id: "preguntar-costo-limpiador",
            texto:
              "Wait, is the cleaner really free or how much does it cost? I can't afford to lose my work files.",
            tipo: "fail",
            respuestaEstafador:
              "Just $29.99 with your card and I'll stay on screen to unlock everything for you...",
            comentario:
              "Careful: letting the fear work and asking about the price keeps you hooked while they push for your card.",
          },
          {
            id: "ingresar-tarjeta-y-banco",
            texto:
              "Okay, I'm typing my card into the cleaner now and opening my bank so you can check it!",
            tipo: "death",
            respuestaEstafador: "Perfect, keep that bank tab open and don't move the mouse.",
            comentario:
              "Once a scammer has your card or sees your open bank session, they can drain your account in minutes.",
          },
          {
            id: "ignorar-cuenta-regresiva",
            texto:
              "Five minutes to lock my laptop? That sounds completely fake. I'm closing the browser and asking a real repair shop if needed.",
            tipo: "pass",
            respuestaEstafador: "Fine, don't say I didn't warn you...",
            comentario:
              "Well done! Ignoring fake countdowns and keeping your financial info private leaves the scammer with nothing.",
          },
        ],
      },
    ],
    cierreVictoria: "TechHelper_Sam deleted their forum account.",
    cierreEstafado: "Remote session started · TechHelper_Sam took control.",
    accion:
      "Close the warning tab and don’t install anything. Never give a stranger remote access, passwords, or your card to “fix” a computer.",
  },
};

/** Devuelve la conversación de un animal si ya está escrita. */
export function obtenerConversacion(animal: AnimalId): ConversacionTrampa | undefined {
  return CONVERSACIONES[animal];
}
