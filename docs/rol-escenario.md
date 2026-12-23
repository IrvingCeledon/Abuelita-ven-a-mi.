# Tu parte: el escenario

Para `kellymporta`. Las reglas de los dos están en [equipo.md](equipo.md).

**Tú haces que se sienta como un lugar:** la luz, las sombras, los animales y el camino de la primera pantalla a la última.

| Orden | Tu trabajo                        | Fechas       |
| ----- | --------------------------------- | ------------ |
| 1     | Unir el carrusel a `main`         | 23 dic       |
| 2     | Módulos reutilizables             | 23 al 26 dic |
| 3     | Portada                           | 27 al 31 dic |
| 4     | Footer de la serpiente            | 1 al 3 ene   |
| 5     | Página principal y compartir      | 4 y 5 ene    |
| Extra | Sonido, luego intro del estafador | 7 al 9 ene   |
| Final | Video                             | 12 al 14 ene |

## Paso 1. Unir el carrusel a main

Abre un pull request de `prueba-carrusel-3d` hacia `main`. Hazlo primero: es el punto de partida de los dos.

**Listo cuando:** en una copia nueva de `main` abre `/carrusel`.

## Paso 2. Módulos reutilizables

**Ya está hecho**, dentro de la rama `prueba-carrusel-3d`. El carrusel ya usa estos bloques:

| Bloque                               | Para qué                                                        |
| ------------------------------------ | --------------------------------------------------------------- |
| `src/datos/animales.ts`              | Textos, colores, modelos y `AnimalId`                           |
| `src/app/globals.css`                | Colores: `--negro`, `--crema`, `--lima`                         |
| `base/fuentes.ts`                    | Las dos fuentes. Ya están puestas en `layout.tsx`               |
| `base/Boton.tsx` y `base/Flecha.tsx` | Botón negro y flecha                                            |
| `base/useSinMovimiento.ts`           | Dice si la persona pidió menos movimiento                       |
| `escenario/Lienzo.tsx`               | Cámara y luz tenue. Se detiene si no está a la vista            |
| `escenario/Animal3D.tsx`             | Un animal animado. Se puede repetir en varias secciones         |
| `escenario/Foco.tsx`                 | Junta `Lamparas`, `Circulo`, `Rayo` y `Piso`                    |
| `escenario/luz.ts` y `medidas.ts`    | Lo que comparten: color, prendido, apertura, medidas del cuarto |

Un animal en una página nueva:

```tsx
<Lienzo>
  <Animal3D animal={ANIMALES[3]} />
</Lienzo>
```

Lo que cambia en cada cuadro (la luz, el brillo del animal) se pasa en un `ref` y no en `useState`, para no volver a dibujar toda la página.

## Paso 3. Portada

Rama: `portada`. Archivos: `src/components/portada/` y `src/app/portada/page.tsx`.

**Esta es la imagen del video y del artículo.** Es donde vale la pena gastar más tiempo.

- **Se ve:** cuarto negro. Un mensaje de texto parado en el piso, chico y normal. Detrás, dentro del círculo de luz, la sombra gigante de una araña.
- **Texto:** "It looks like a message." y luego "Put it under the light." Abajo, una indicación para bajar. Sin botón de entrar.
- **El mensaje:** "Your account will be locked. Log in here."

El truco: la araña está ahí, pero solo se ve su sombra. Un objeto con `colorWrite={false}` y `depthWrite={false}` en su material es invisible y aun así proyecta sombra si tiene `castShadow`.

Orden: primero la sombra quieta; luego que la luz siga un poco al cursor; al final que la araña mueva las patas. Al bajar, la luz se cierra y vuelve a abrirse en el carrusel.

No atores el scroll: bajar siempre baja.

**Listo cuando:** alguien que no conoce el proyecto la ve cinco segundos y dice "el mensaje es una araña".

## Paso 4. Footer de la serpiente

Rama: `footer`. Archivos: `src/components/footer/` y `src/app/footer/page.tsx`.

- **Se ve:** una serpiente enorme que cruza la pantalla y persigue al cursor.
- **Texto:** "If they rush you, don’t trust them."

El modelo `serpiente.glb` está enroscado y no se puede estirar así. Haz un cuerpo nuevo, y usa la cabeza del modelo solo si queda bien:

1. Empieza en 2D con una lista de puntos. El primero sigue al cursor y cada uno sigue al anterior a distancia fija. Se busca como `follow the leader chain animation`.
2. Cuando se sienta viva, dale volumen: una `CatmullRomCurve3` por esos puntos con esferas o segmentos encima (`InstancedMesh`).
3. Mismo verde `#7BBA92`, caras planas y sin brillo, para que parezca de la misma familia.

Si nadie mueve el cursor, pasea despacio. Con movimiento reducido, se queda quieta en una buena pose.

**Listo cuando:** la gente juega con ella más de cinco segundos sin que se lo pidas.

## Paso 5. Página principal y compartir

**Página principal**, `src/app/page.tsx`: portada, carrusel, vitrinas y footer, en ese orden. El juego se abre desde el detalle de cada animal con un botón "Show me the message". Cambia también el título de la pestaña en `layout.tsx`, que todavía dice "Create Next App".

**Compartir**, rama `compartir`, dos partes:

1. El panel que abre "Show it to someone". **Un enlace por WhatsApp con una sorpresa es justo lo que enseñamos a no abrir**, así que predicamos con el ejemplo:
   - Primero: "Call them first. That way they’ll know it’s really you."
   - Texto sugerido, que se puede editar: "This is the scam museum I told you about on the phone. If you’re not sure about the link, good. Call me on my usual number."
   - Botones para copiar el texto y para copiar el enlace. No pidas nombres ni teléfonos.
2. La página `/message/[animal]`: solo texto y `<Trampa />`, sin 3D. Arriba: "Museum of Scams. We will never ask for your information." **Pruébala en un teléfono de verdad.**

En Next.js 16 las rutas con `[animal]` cambiaron. Lee la guía en `node_modules/next/dist/docs/` antes de escribirla.

**Listo cuando:** se recorre todo de arriba a abajo sin tirones y el enlace funciona en el teléfono de alguien más.

## Extras

Solo si el 6 de enero está listo todo lo indispensable, y en este orden:

1. **Sonido.** Clic de lámpara al prender la luz y vidrio en las vitrinas. Apagado al inicio, con un botón visible para prenderlo. Usa sonidos con licencia libre y anota el crédito.
2. **Intro del estafador.** Antes de la portada, una silueta a contraluz teclea en su laptop. "Someone is texting your grandma." Que sea silueta: no necesita modelo detallado y da más misterio.

## Final. Video

- Revisa la duración y los requisitos en la [página oficial](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) **desde el primer día.**
- Los primeros cinco segundos son la sombra de la araña, sin logo ni saludo.
- Luego: carrusel, encontrar una trampa, contar un caso y verlo llegar a la vitrina.
- Muestra a una persona mayor usándolo, si da permiso.
- Graba con números reales, aunque sean pocos.

## Qué no tocar sin avisar

`src/components/trampa/`, `vitrinas/`, `src/datos/mensajes.ts`, `src/lib/reportes.ts`, `migrations/` y `amplify.jsonc`.

## Palabras que vas a oír

| Palabra        | Qué es                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------ |
| Escena         | Todo lo que hay en el mundo 3D: animales, luces y piso                                     |
| Malla (`Mesh`) | Un objeto 3D: una forma más un material                                                    |
| Material       | Cómo responde a la luz: color, brillo                                                      |
| `useFrame`     | Código que corre en cada cuadro, unas 60 veces por segundo. Nunca pongas ahí un `setState` |
| `ref`          | Una caja donde guardas algo que cambia sin volver a dibujar la página                      |
| Shader         | Un programita que decide el color de cada punto. El círculo de luz es uno                  |
| GLB            | El archivo del modelo 3D con sus animaciones                                               |

## Cómo pedirle ayuda a Claude Code

> Lee `docs/equipo.md` y `docs/rol-escenario.md`. Estoy en el paso 2, pieza 6. Explícame qué hace `Pieza` en `Escena.tsx` por bloques, antes de mover nada.

> Saca solo `Animal3D`. El carrusel se tiene que ver igual. Dime cómo lo compruebo.

> Hazme dos preguntas sobre el código que acabas de escribir para ver si lo entendí.
