import type { AnimalId } from "./animales";

/**
 * Outcome type for each of the four replies in a conversation section:
 * - `jaque`: spots the red flag directly and ends the simulation safely.
 * - `pass`: lowers alert level by 1 and moves to the next section.
 * - `fail`: raises alert level by 1 (and pauses for rewind at level 4 or on the final step).
 * - `death`: triggers the trap and pauses for manual rewind.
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
        "You just got an urgent text from an unknown number claiming to be family. Pick your reply in the phone.",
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
          "Strangers say “it’s me” hoping you will fill in a real grandchild’s name for them.",
        pista: "They never said their name, and the text came from a number you do not know.",
        opciones: [
          {
            id: "guardar-numero",
            texto: "Okay honey, let me save this number in my phone.",
            tipo: "fail",
            respuestaEstafador:
              "Thanks grandma, you're the best. Listen, I'm still stuck on the side of the road.",
            comentario:
              "Saving a stranger’s number under a family name makes the next text look familiar.",
          },
          {
            id: "preguntar-nombre",
            texto: "Wait, who is this? Which one of you is texting me?",
            tipo: "pass",
            respuestaEstafador:
              "Sorry, my hands are shaking, it's your oldest! I'm still waiting by the car.",
            comentario:
              "Asking for a name forces them to dodge, giving you a second to notice something feels off.",
          },
          {
            id: "dar-nombre-y-dinero",
            texto: "Oh sweetheart, are you hurt? Tell me whatever you need right now.",
            tipo: "death",
            respuestaEstafador:
              "I'm okay, just shaken up. I'm texting you a payment link for the tow right now, please hurry.",
            comentario:
              "Jumping straight into rescue mode skips checking who is actually holding the phone.",
          },
          {
            id: "llamar-numero-habitual",
            texto: "Hold on, let me call your regular cell first to hear your voice.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't call that number, my phone is dead!",
            comentario: "Calling the saved number in your contacts settles it in ten seconds.",
          },
        ],
      },
      {
        id: "dinero-hoy",
        mensajeEstafador:
          "The tow truck is about to leave and my wallet is locked in the car. I need $400 in the next 15 minutes, please hurry!",
        hora: "2:15 PM",
        senal: "Money in a rush",
        explicacion:
          "A tight countdown crowds out clear thinking so you pay before checking with anyone.",
        pista: "Look at the 15-minute deadline. Why does a tow truck demand instant cash over text?",
        opciones: [
          {
            id: "frenar-prisa",
            texto: "Slow down. I'm calling your aunt first before I send a dime.",
            tipo: "jaque",
            respuestaEstafador: "Forget it, I don't have time for this.",
            comentario:
              "Refusing the countdown and bringing in another relative takes away their only leverage.",
          },
          {
            id: "ofrecer-mitad",
            texto: "I only have $200 on hand. How do I get it to you?",
            tipo: "fail",
            respuestaEstafador:
              "$200 works for now! Stay on here and I'll tell you which gift cards to grab.",
            comentario:
              "Even a partial offer signals the urgency worked and opens the door to gift card demands.",
          },
          {
            id: "cuestionar-urgencia",
            texto: "Fifteen minutes? Why won't the tow driver wait a bit?",
            tipo: "pass",
            respuestaEstafador:
              "He says instant transfer or he's impounding the car! Look, I'm begging you.",
            comentario: "Pushing back on the rush exposes how flimsy the tow truck story is.",
          },
          {
            id: "enviar-tarjeta",
            texto: "Okay, take my card number so you can pay the driver now.",
            tipo: "death",
            respuestaEstafador: "Got it, thanks grandma. Don't call me.",
            comentario:
              "Once a stranger has your card details, they can empty the account before you realize what happened.",
          },
        ],
      },
      {
        id: "no-digas-nada",
        mensajeEstafador:
          "Please don't tell Mom or anyone in the family. She'll be furious about the car. Keep this just between us, okay?",
        hora: "2:16 PM",
        senal: "Ask for secrecy",
        explicacion:
          "Secrecy cuts you off from the one person who could tell you in seconds that your grandchild is home safe.",
        pista: "Why would a real car accident need to be hidden from Mom?",
        opciones: [
          {
            id: "prometer-silencio",
            texto: "Alright, I won't say a word if you're really okay.",
            tipo: "fail",
            respuestaEstafador:
              "I promise. Stay right here and don't call anyone while I send the steps.",
            comentario:
              "Agreeing to stay quiet removes your safety net right before they ask for payment.",
          },
          {
            id: "cuestionar-secreto",
            texto: "Why would your mom be mad if you got hit? That doesn't sound right.",
            tipo: "pass",
            respuestaEstafador:
              "You know how she panics! Just trust me, I only have a few minutes.",
            comentario:
              "Questioning the secrecy keeps you grounded instead of playing along with isolation.",
          },
          {
            id: "comprar-tarjetas-secreto",
            texto: "My lips are sealed. I'm heading to the store for the gift cards.",
            tipo: "death",
            respuestaEstafador:
              "Thank you! Text me photos of the codes on the back as soon as you pay.",
            comentario:
              "Gift card codes work like cash. Once you text a photo of the back, the money cannot be recovered.",
          },
          {
            id: "llamar-mama",
            texto: "She's your mother, of course I'm calling her right now.",
            tipo: "jaque",
            respuestaEstafador: "Wait, please don't call her!",
            comentario:
              "Looping in another family member ends an impersonation attempt on the spot.",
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
          "Romance scammers spend months building closeness, then invent last-minute snags so you never meet or see their real face.",
        pista: "Notice the sweet talk right after another last-minute cancellation.",
        opciones: [
          {
            id: "consolar-sin-dudar",
            texto: "Oh no, I'm sorry. What happened at the gate?",
            tipo: "fail",
            respuestaEstafador:
              "You're always so patient with me, my love. You have the kindest heart.",
            comentario:
              "Comforting them without pushback hands them an easy bridge into a money crisis.",
          },
          {
            id: "pedir-videollamada",
            texto: "That's three times in a row, Alex. Can we at least FaceTime?",
            tipo: "pass",
            respuestaEstafador:
              "I wish! My front camera cracked on the trip and the airport Wi-Fi keeps dropping.",
            comentario:
              "Asking for a quick video call puts pressure on an account that can never show a real person.",
          },
          {
            id: "exigir-video-ahora",
            texto: "Four months and still no live video? Call me on camera or I'm done.",
            tipo: "jaque",
            respuestaEstafador: "Wow, after everything we shared you still don't trust me? Fine.",
            comentario:
              "Drawing a firm line on seeing them live stops the story before money ever enters the chat.",
          },
          {
            id: "ofrecer-boleto",
            texto: "Send me the flight info, I'll book you a new seat right now.",
            tipo: "death",
            respuestaEstafador:
              "You really are my angel. Let me send you my travel agent's transfer details.",
            comentario:
              "Offering to pay for someone you have never met is the opening romance scammers wait months to hear.",
          },
        ],
      },
      {
        id: "crisis-en-secreto",
        mensajeEstafador:
          "My bank froze my travel card over a paperwork mix-up and I'm so embarrassed. Please don't mention this to your friends or family, they wouldn't understand us.",
        hora: "4:04 PM",
        senal: "Sudden crisis & secrecy",
        explicacion:
          "Keeping the problem hidden stops friends or family from spotting the pattern and warning you.",
        pista: "A frozen card showed up out of nowhere, right next to a request for secrecy.",
        opciones: [
          {
            id: "cuestionar-secreto-cita",
            texto: "Why hide a bank mix-up? Call your bank, they can fix that.",
            tipo: "pass",
            respuestaEstafador:
              "I tried and they put a 48-hour hold on it. I honestly have nowhere else to turn.",
            comentario:
              "Pointing them back to their own bank keeps their problem from becoming yours.",
          },
          {
            id: "romper-aislamiento",
            texto: "If I have to hide you from my sister, we're done here.",
            tipo: "jaque",
            respuestaEstafador: "Wait, please don't bring anyone else into this!",
            comentario: "Refusing secrecy removes the isolation these scams depend on.",
          },
          {
            id: "guardar-secreto-alex",
            texto: "Don't be embarrassed, I won't tell anyone. How bad is it?",
            tipo: "fail",
            respuestaEstafador:
              "You're the only one I can count on. That really means everything to me.",
            comentario:
              "Promising silence keeps outside perspective away right before the money request arrives.",
          },
          {
            id: "pagar-aduana-secreto",
            texto: "Just between us, send the account number and I'll cover it.",
            tipo: "death",
            respuestaEstafador:
              "Thank you, my love. Send it by instant transfer now so I can board.",
            comentario:
              "Combining secrecy with an instant transfer means both the money and Alex vanish together.",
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
          "Months of affection lead to one moment: an untraceable transfer wrapped in guilt and an empty promise to pay back double.",
        pista: "Look at “if you really care about me” paired with a $600 wire transfer.",
        opciones: [
          {
            id: "enviar-600",
            texto: "Of course I care. Wiring the $600 now, see you tonight!",
            tipo: "death",
            respuestaEstafador: "Got it! Boarding now, talk soon.",
            comentario:
              "Wire transfers cannot be reversed, and there was never a flight to begin with.",
          },
          {
            id: "enviar-parte",
            texto: "I can't do $600, maybe I can send $150 to help?",
            tipo: "fail",
            respuestaEstafador:
              "Send the $150 now and I'll show you how to cover the rest with gift cards.",
            comentario: "Sending a smaller amount proves guilt works and only brings bigger asks.",
          },
          {
            id: "limite-firme",
            texto: "I'm not wiring $600 to someone I've never met. Take care, Alex.",
            tipo: "jaque",
            respuestaEstafador: "Wait, please don't block me!",
            comentario:
              "Holding a clear boundary against sending money to online-only contacts protects your savings.",
          },
          {
            id: "rechazar-culpa",
            texto: "Don't put that on me. I'm not sending $600.",
            tipo: "pass",
            respuestaEstafador: "Fine, forget I ever asked.",
            comentario: "Turning down the guilt trip leaves them with nothing left to push.",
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
        "You posted: “Clicked the promo link here and got a virus pop-up. How do I clear it?”",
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
          "Hey! Saw your post on the promo thread. Don't close that tab or restart, that virus steals banking passwords in minutes. I fix these every day, I can clean it for free.",
        hora: "3:18 PM",
        senal: "Fake virus & instant rescue",
        explicacion:
          "Scammers drop the bait link and wait in the same thread pretending to help. A browser pop-up is just a webpage.",
        pista: "Someone offered a free fix seconds after you posted under the shady promo link.",
        opciones: [
          {
            id: "seguir-instrucciones-foro",
            texto: "Appreciate it man, I won't touch it. What do I do?",
            tipo: "fail",
            respuestaEstafador:
              "Smart move, stay calm. You caught it just in time, here's the quick fix.",
            comentario:
              "Following instructions from a random commenter under a shady link lets them steer your next click.",
          },
          {
            id: "dudar-diagnostico",
            texto: "How do you even know what it is from one post?",
            tipo: "pass",
            respuestaEstafador:
              "I've seen that exact streaming pop-up all week, trust me it hides in your system files too!",
            comentario: "No one can diagnose a computer from a one-line forum comment.",
          },
          {
            id: "cerrar-pestana-bloquear",
            texto: "Nah, I'm just closing Chrome and ditching this sketchy thread.",
            tipo: "jaque",
            respuestaEstafador: "Wait, don't close it! You'll lose everything on there!",
            comentario:
              "Shutting the browser clears webpage scare alerts right away and cuts off the helper.",
          },
          {
            id: "compartir-contrasena-laptop",
            texto: "Lifesaver. Clicking the cleanup link in your profile right now.",
            tipo: "death",
            respuestaEstafador:
              "Nice! Run the file it downloads and leave the window open while I handle the rest.",
            comentario:
              "Opening links from a stranger’s profile after a scare alert is how malware gets onto your machine.",
          },
        ],
      },
      {
        id: "instalar-acceso-remoto",
        mensajeEstafador:
          "Super easy: grab QuickFix Remote from fix-tools.example.com and send me the 9-digit code on your screen. I'll hop in and clean it in two minutes.",
        hora: "3:19 PM",
        senal: "Remote-access program",
        explicacion:
          "Screen-sharing tools hand a stranger your mouse, keyboard, and saved logins from anywhere.",
        pista: "Why does a stranger in a forum want a 9-digit code to control your laptop?",
        opciones: [
          {
            id: "negar-control-remoto",
            texto: "I'm not letting anyone steer my laptop. I'll run my own scan.",
            tipo: "pass",
            respuestaEstafador:
              "Built-in antivirus won't touch this one, and that timer on your screen is already running!",
            comentario:
              "Using your own built-in security tools keeps strangers completely outside your machine.",
          },
          {
            id: "instalar-y-enviar-codigo",
            texto: "Installed QuickFix, code is 482-917-305. Go for it.",
            tipo: "death",
            respuestaEstafador:
              "I'm in! Hands off the mouse while I open your browser and files.",
            comentario:
              "Sharing that 9-digit code hands over full control of your screen, files, and saved bank logins.",
          },
          {
            id: "descargar-enlace-extrano",
            texto: "Okay, I downloaded it. Where does the code show up?",
            tipo: "fail",
            respuestaEstafador:
              "Awesome! Double-click it, hit Allow on every box, and read me the numbers.",
            comentario:
              "Downloading unknown software from a forum reply can infect your laptop even before you share a code.",
          },
          {
            id: "rechazar-programa-salir",
            texto: "Not installing random tools from a forum. Blocking you, buddy.",
            tipo: "jaque",
            respuestaEstafador: "Hey, relax, I'm just trying to help you out!",
            comentario:
              "Refusing third-party downloads shuts the only door this scam needs to get inside your laptop.",
          },
        ],
      },
      {
        id: "panico-y-banco",
        mensajeEstafador:
          "My scanner shows your bank login is exposed! Open your bank page or put your card into the free cleaner now, or your laptop locks in 5 minutes.",
        hora: "3:21 PM",
        senal: "Panic & fake cleanup fee",
        explicacion:
          "Fake countdowns trigger panic so you type card details or open banking tabs while someone watches.",
        pista: "A 5-minute lock threat paired with asking for your bank page or card number.",
        opciones: [
          {
            id: "exponer-escaneo-falso",
            texto: "You're not scanning anything from a forum, and you're not seeing my bank.",
            tipo: "jaque",
            respuestaEstafador: "Whatever, good luck with your bricked laptop.",
            comentario:
              "Calling out the impossible scan and guarding your banking details ends the whole pitch.",
          },
          {
            id: "preguntar-costo-limpiador",
            texto: "Wait, is it actually free or how much? I need my work files.",
            tipo: "fail",
            respuestaEstafador:
              "Just $29.99 on your card and I'll unlock everything right now.",
            comentario:
              "Asking about price tells them the lock threat worked and invites a fake cleanup charge.",
          },
          {
            id: "ingresar-tarjeta-y-banco",
            texto: "Alright, typing my card in and pulling up my bank now.",
            tipo: "death",
            respuestaEstafador: "Perfect, keep that bank tab open and don't touch the mouse.",
            comentario:
              "Typing a card into an untrusted page or opening your bank lets them drain the account in minutes.",
          },
          {
            id: "ignorar-cuenta-regresiva",
            texto: "Five minutes to lock my laptop? Yeah right. I'll ask a local repair shop.",
            tipo: "pass",
            respuestaEstafador: "Suit yourself, don't say I didn't warn you.",
            comentario:
              "Walking away from a fake countdown and checking with a real shop keeps your money safe.",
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
