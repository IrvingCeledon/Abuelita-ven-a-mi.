export type Animal = {
  id: string;
  nombre: string;
  engano: string;
  frase: string;
  descripcion: string;
  consejo: string;
  color: string;
  modelo: string;
  /** Animación en reposo dentro del archivo GLB. */
  reposo: string;
  /** Animación que se reproduce una vez al llegar al centro. */
  llegada: string;
  escala: number;
  giro: number;
  altura: number;
  /** Altura del foco que proyecta la sombra: más alta para animales altos. */
  alturaLuz: number;
  /** Centro del círculo de luz en la pared. */
  alturaDisco: number;
};

export const ANIMALES: Animal[] = [
  {
    id: "avispa",
    nombre: "The Wasp",
    engano: "Pretends to be your family",
    frase: "Stings fast, before you can think.",
    descripcion:
      "Someone says they are family. There was an accident, they lost their phone, and they need money today. They ask you not to tell anyone.",
    consejo: "Hang up and call the number you already had.",
    color: "#D9AA55",
    modelo: "/modelos/avispa.glb",
    reposo: "Wasp_Flying",
    llegada: "Wasp_Attack",
    escala: 1.28,
    giro: -0.45,
    altura: -0.35,
    alturaLuz: 0.1,
    alturaDisco: -0.1,
  },
  {
    id: "serpiente",
    nombre: "The Snake",
    engano: "Pretends to love you",
    frase: "Wraps around you slowly, sweetly.",
    descripcion:
      "Someone you have never met in person writes every day and says they love you. Then something goes wrong, and only you can help with money.",
    consejo: "Never send money to someone you haven’t met in person.",
    color: "#7BBA92",
    modelo: "/modelos/serpiente.glb",
    reposo: "Snake_Idle",
    llegada: "Snake_Attack",
    escala: 1.55,
    giro: -0.55,
    altura: 0,
    alturaLuz: -1,
    alturaDisco: -0.2,
  },
  {
    id: "rata",
    nombre: "The Rat",
    engano: "Pretends to fix your computer",
    frase: "Gets in wherever you let it.",
    descripcion:
      "A warning says your computer has a virus. Someone very kind offers to fix it and asks you to install a program so they can get in.",
    consejo: "Close the warning and don’t install anything.",
    color: "#6FA3D8",
    modelo: "/modelos/rata.glb",
    reposo: "Rat_Idle",
    llegada: "Rat_Jump",
    escala: 1.5,
    giro: -0.75,
    altura: 0,
    alturaLuz: -1.7,
    alturaDisco: -0.8,
  },
  {
    id: "rana",
    nombre: "The Frog",
    engano: "Says you won a prize",
    frase: "Promises a prize, then jumps away with your money.",
    descripcion:
      "You won a contest you never entered. To get the prize, you first have to pay for shipping or a tax.",
    consejo: "If you have to pay to collect it, it isn’t a prize.",
    color: "#CEF280",
    modelo: "/modelos/rana.glb",
    reposo: "Frog_Idle",
    llegada: "Frog_Jump",
    escala: 1.6,
    giro: -0.4,
    altura: 0,
    alturaLuz: -2.6,
    alturaDisco: -1.1,
  },
  {
    id: "arana",
    nombre: "The Spider",
    engano: "Pretends to be your bank",
    frase: "Spins a perfect copy and waits.",
    descripcion:
      "A message says your account will be locked. The link opens a page that looks just like your bank’s, and whatever you type goes to someone else.",
    consejo: "Don’t tap the link. Call the number on your card.",
    color: "#F24464",
    modelo: "/modelos/arana.glb",
    reposo: "Spider_Idle",
    llegada: "Spider_Jump",
    escala: 1,
    giro: -0.35,
    altura: 0,
    alturaLuz: -2.6,
    alturaDisco: -1.1,
  },
];
