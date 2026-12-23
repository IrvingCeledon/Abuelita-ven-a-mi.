# Tu parte: el juego

Para `IrvingCeledon`. Con este archivo puedes empezar hoy. Las reglas de los dos están en [equipo.md](equipo.md).

## Qué estamos haciendo

**Museum of Scams** es un museo donde cada estafa es un animal. Bajas por la página, eliges un animal y ves cómo engaña. Va en inglés y se entrega el 15 de enero.

El carrusel de los cinco animales ya está hecho. **Tú haces la parte donde la gente aprende:** abre un mensaje falso y encuentra las trampas.

| Orden | Tu trabajo                  | Fechas       |
| ----- | --------------------------- | ------------ |
| 1     | Escribir los cinco mensajes | 23 dic       |
| 2     | El juego en HTML simple     | 23 al 26 dic |
| 3     | El juego con estilo final   | 27 al 29 dic |
| 4     | Base de datos local         | 30 y 31 dic  |
| 5     | Vitrinas                    | 1 al 3 ene   |
| 6     | Publicar en `preview`       | 4 y 5 ene    |
| Extra | Mensaje que se deshace      | 7 al 9 ene   |
| Final | Artículo y README           | 12 al 14 ene |

No necesitas saber 3D para empezar, ni esperar a nadie.

## Paso 0. Tener el proyecto en tu compu

Necesitas [Git](https://git-scm.com) y [Node.js](https://nodejs.org) 22.12 o más nuevo.

```bash
git clone https://github.com/IrvingCeledon/Abuelita-ven-a-mi..git museo
cd museo
npm ci
npm run dev
```

Los dos puntos seguidos en la dirección son correctos: el nombre del repo termina en punto. El `museo` del final también importa, porque Windows no acepta carpetas que terminan en punto.

Abre http://localhost:3000/carrusel. Arrastra, usa las flechas y toca el animal del centro.

**Si da 404,** el carrusel todavía no está en `main`. Mientras se une, usa `git switch prueba-carrusel-3d`.

**Listo cuando:** ves los cinco animales.

## Paso 1. Los cinco mensajes

Rama: `trampa`. Archivo: `src/datos/mensajes.ts`.

Esto es lo más importante de todo tu trabajo, y no es código: es escribir. Si el mensaje no se siente real, el juego no enseña nada.

Un mensaje es una lista de partes. Cada parte es texto normal o una trampa:

```ts
import type { AnimalId } from "@/datos/animales";

export type ParteTrampa = {
  id: string;
  texto: string;
  /** Nombre corto de la señal. */
  senal: string;
  /** Por qué es una trampa, en una o dos frases. */
  explicacion: string;
};

export type Mensaje = {
  animal: AnimalId;
  canal: "Text message" | "Email" | "Chat" | "Pop-up";
  remitente: string;
  partes: (string | ParteTrampa)[];
  /** Qué hacer si te llega uno así. */
  accion: string;
};
```

Ejemplo completo, el de la rana:

```ts
{
  animal: "rana",
  canal: "Text message",
  remitente: "Prize Center",
  partes: [
    "Hello! ",
    {
      id: "concurso",
      texto: "You won our $5,000 holiday raffle",
      senal: "A prize out of nowhere",
      explicacion: "You can’t win a raffle you never entered.",
    },
    ". Your gift is packed and ready. ",
    {
      id: "pago",
      texto: "Pay the $4.99 shipping fee",
      senal: "You pay to collect",
      explicacion: "A small fee feels harmless. What they want is your card number.",
    },
    " to receive it. ",
    {
      id: "prisa",
      texto: "You have 20 minutes left",
      senal: "They rush you",
      explicacion: "If you’re in a hurry, you don’t stop to check.",
    },
    ". Have a lovely day!",
  ],
  accion: "Don’t pay and don’t reply. If you have to pay to collect it, it isn’t a prize.",
}
```

Los otros cuatro:

| Animal      | Estafa                      | Pistas para escribirlo                                      |
| ----------- | --------------------------- | ----------------------------------------------------------- |
| `avispa`    | "Soy yo, tuve un accidente" | Número nuevo, dinero hoy, "no le digas a nadie"             |
| `serpiente` | Romance falso               | Nunca puede hacer videollamada, una emergencia, pide dinero |
| `rata`      | Soporte técnico falso       | Una alerta que da miedo, un teléfono, instalar un programa  |
| `arana`     | Banco falso                 | Cuenta bloqueada, un enlace raro, pide tu contraseña        |

**Reglas**

- **Tres trampas** por mensaje y también partes inocentes. Si todo es sospechoso, no hay juego.
- Menos de 60 palabras. Léelo en voz alta.
- La explicación dice **por qué funciona**, no solo "esto es malo". Nunca se burla de quien cayó.
- Nada real: ni bancos, ni empresas, ni teléfonos, ni enlaces. Para direcciones usa `example.com`.

**Listo cuando:** están los cinco y `kellymporta` encontró las trampas sin ayuda.

## Paso 2. El juego en HTML simple

Archivos: `src/components/trampa/Trampa.tsx` y `src/app/trampa/page.tsx`.

Fondo negro, texto claro y nada más. **Primero que funcione, luego que se vea bien.**

```tsx
<Trampa animal="rana" alTerminar={() => {}} />
```

Cómo se juega:

1. Se ve el mensaje completo. Arriba dice "Find the 3 traps in this message."
2. Tocas una frase:
   - **Es trampa:** queda marcada y aparece su señal y su explicación.
   - **No es trampa:** "That part is fine." Sin castigo.
3. "Give me a hint" señala una trampa que falta.
4. Con las tres aparece qué hacer (`accion`) y dos botones: "It happened to me too" y "Show it to someone".

Los dos botones todavía no hacen nada. Eso viene después.

**Cuida esto**

- Cada parte tocable es un `<button>`, también las inocentes. Si solo las trampas fueran botones, el teclado revelaría la respuesta.
- Lo encontrado no se marca solo con color: también con subrayado o un ícono.
- La explicación va en un elemento con `aria-live="polite"`, para que los lectores de pantalla la lean.
- Letra de 20 px o más. Tiene que verse bien en un teléfono, porque también vive en el enlace que se comparte.

**Listo cuando:** lo juegas completo solo con Tab y Enter, y tres personas de tu familia lo probaron en Nochebuena. Cómo hacer la prueba está en [equipo.md](equipo.md#prueba-de-nochebuena).

## Paso 3. Estilo final

Espera a que `modulos` esté en `main`. Ahí vienen las fuentes, los colores y el botón.

- Abre `/carrusel`, toca un animal y mira esa pantalla: fondo del color del animal y letra negra. Tu juego aparece ahí mismo, así que tiene que verse como su continuación.
- El mensaje es el protagonista. Grande, en papel claro, como si lo pusieras bajo una lámpara.
- Al acertar, un solo movimiento corto. Nada de confeti.

Cuando quede, `kellymporta` lo conecta con el carrusel.

**Listo cuando:** alguien ve el carrusel y tu juego, y cree que los hizo la misma persona.

## Paso 4. Base de datos

Rama: `datos`. Amplify Gen 3 es el servicio de AWS que publica el sitio y trae una base de datos Postgres. Es el que pide el concurso.

**Necesitas:** [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) en su última versión y [Docker](https://docs.docker.com/get-docker/) abierto.

```bash
aws amplifygen3 local init --type fullstack
aws amplifygen3 local run
aws amplifygen3 local migration create --description "create reports"
```

El primero crea la configuración. El segundo prende la base de datos y también el sitio, así que cierra antes tu `npm run dev` y deja esa terminal abierta. El tercero va en **otra terminal** y crea un archivo en `migrations/`. Escribe esto adentro:

```sql
create table public.reports (
  id         bigint generated always as identity primary key,
  animal     text not null check (animal in ('avispa', 'serpiente', 'rata', 'rana', 'arana')),
  created_at timestamptz not null default now()
);

create index reports_animal_idx on public.reports (animal);

alter table public.reports enable row level security;

-- Son datos públicos: cualquiera puede contarlos y sumar uno.
create policy "reports_read" on public.reports for select to anon using (true);
create policy "reports_add" on public.reports for insert to anon with check (true);

-- Solo puede escribir la columna animal. No hay permiso para cambiar ni borrar.
grant select on public.reports to anon;
grant insert (animal) on public.reports to anon;
```

Y aplícalo:

```bash
aws amplifygen3 local migration apply
```

**Por qué la tabla es tan chica:** no guardamos nombres, teléfonos ni textos. Lo que no se guarda no se puede filtrar, y no hay que revisar lo que escriba la gente. No le agregues columnas sin platicarlo.

Luego, en `src/lib/reportes.ts`, dos funciones: `contarCaso(animal)` y `leerTotales()`. Conecta la primera a "It happened to me too".

**Reglas**

- Nunca edites una migración ya aplicada. Si te equivocaste, crea otra.
- Que cada navegador cuente una vez por animal (guárdalo en `localStorage`). No evita trampas, solo doble clics.
- Si falla, dilo: "We couldn’t save it. Try again." Nunca muestres que se guardó si no se guardó.
- `aws amplifygen3 local reset` y `local destroy` **borran los datos**. Para apagar, usa `aws amplifygen3 local stop`.

**Listo cuando:** tocas el botón, recargas y el número sigue ahí. Además, comprueba que desde el sitio no se puede borrar ni cambiar un caso.

## Paso 5. Vitrinas

Rama: `vitrinas`. Archivos: `src/components/vitrinas/` y `src/app/vitrinas/page.tsx`.

Cinco vitrinas de museo, como las de un museo de historia natural: vidrio arriba, base con placa abajo. **No son frascos.** Cada animal que hay adentro es una persona que contó su caso.

- **Vacía:** "No one has reported this one yet."
- **Con casos:** el número grande en la placa, por ejemplo "12 people met The Frog."
- **Con muchos casos:** dibuja 12 animales como máximo por vitrina. El número dice el total.
- **Siempre visible:** "Reported by visitors. We don’t verify each one."
- **Nunca cifras inventadas**, ni para la captura ni para el video.

Primero hazlas con los números y sin 3D. Después mete los animales con `Lienzo` y `Animal3D`, que ya van a estar en `src/components/escenario/`.

**Listo cuando:** cuentas un caso en el juego y aparece en su vitrina.

## Paso 6. Publicar en preview

Publicar crea cosas reales en una cuenta de AWS. **Antes, decidan de quién es la cuenta.**

```bash
aws login
aws amplifygen3 app list
npm run build
aws amplifygen3 deploy
```

`app list` solo revisa que tu acceso funcione. `deploy` publica en `preview` y al final imprime la dirección.

- La base de datos de `preview` empieza vacía. Es normal.
- `aws amplifygen3 deploy -e production` publica para todos: **solo con el sí de los dos.**
- Tus llaves de AWS no se mandan por chat ni se suben a GitHub.

**Listo cuando:** `kellymporta` abre la dirección en su compu, cuenta un caso y tú lo ves.

## Extra. El mensaje que se deshace

Solo si el 6 de enero está listo todo lo indispensable. Al encontrar la tercera trampa, el mensaje se rompe en partículas y forma al animal. Un segundo como máximo, y el texto y los botones se pueden usar desde el inicio.

Para buscar: `MeshSurfaceSampler particles morph` y `three.js points shader`. Con movimiento reducido, solo cambia de uno a otro.

## Final. Artículo y README

- **README:** hoy es el que trae Next.js. Cámbialo por qué es, cómo correrlo, cómo está hecho y los créditos de los modelos (`public/modelos/CREDITOS.md`).
- **Artículo:** qué problema atendemos, cómo se juega, qué usamos de Amplify, qué salió mal y qué aprendimos.
- Los requisitos exactos están en la [página oficial](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas). **Revísalos el primer día, no el último.**

Ve anotando capturas y problemas desde ahora. El artículo se escribe casi solo.

## Qué no tocar sin avisar

`src/components/carrusel/`, `base/`, `escenario/`, `src/app/page.tsx` y `package.json`. Si necesitas algo de ahí, pídelo.

## Palabras que vas a oír

| Palabra             | Qué es                                                       |
| ------------------- | ------------------------------------------------------------ |
| Componente          | Una pieza de pantalla que se reutiliza, como `<Trampa />`    |
| Props               | Lo que le pasas a un componente, como `animal="rana"`        |
| Estado (`useState`) | Lo que el componente recuerda: qué trampas ya encontraste    |
| Migración           | Archivo SQL que cambia la base de datos. Se aplican en orden |
| RLS                 | Reglas de qué filas puede ver o crear cada quien             |
| `anon`              | Un visitante sin cuenta. Aquí, todos                         |
| Pull request        | "Hice esto, ¿lo revisas antes de unirlo?"                    |

## Cómo pedirle ayuda a Claude Code

Pide una cosa a la vez y pide que te explique. Si no puedes explicar tu código, todavía no lo subas.

> Lee `docs/equipo.md` y `docs/rol-juego.md`. Estoy en el paso 2. Antes de escribir código, explícame qué piezas necesito y por qué.

> Escribe solo el estado de `Trampa.tsx`: qué trampas ya se encontraron. Explícamelo línea por línea y luego hazme dos preguntas para ver si entendí.

> Este es el error completo: (pega el error). No lo arregles todavía. Dime qué significa y dónde buscarías.

> Revisa mi mensaje de la avispa como si fueras una persona de 70 años. ¿Se siente real? ¿Qué trampa es demasiado obvia?

## Problemas comunes

| Pasa esto                     | Haz esto                                                              |
| ----------------------------- | --------------------------------------------------------------------- |
| `localhost:3000` no abre      | Lee la terminal: quizá usó otro puerto, como el 3001                  |
| `container_runtime_not_found` | Docker no está instalado o no está abierto                            |
| `checksum_mismatch`           | Editaste una migración ya aplicada. Regrésala como estaba y crea otra |
| Error `42501`                 | Falta un permiso (`grant`) o una regla. No lo arregles apagando RLS   |
| `aws amplifygen3` no existe   | Actualiza el AWS CLI                                                  |
| Conflicto al hacer `git pull` | No borres nada. Avisa y resuélvanlo entre los dos                     |
