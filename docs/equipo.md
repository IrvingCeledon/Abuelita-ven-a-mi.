# Cómo trabajamos

Museum of Scams, para el hackathon Amplify Your Ideas. **Entrega: 15 de enero de 2027. Nosotros enviamos el 14.**

La idea en una frase: cada estafa es un animal, y la luz deja ver qué es en realidad.

| Documento                                                | Para qué                                              |
| -------------------------------------------------------- | ----------------------------------------------------- |
| Este                                                     | Reglas de los dos. Si algo se contradice, manda este. |
| [rol-escenario.md](rol-escenario.md)                     | Trabajo de `kellymporta`                              |
| [rol-juego.md](rol-juego.md)                             | Trabajo de `IrvingCeledon`                            |
| [historia-y-transiciones.md](historia-y-transiciones.md) | De dónde salió la idea y por qué                      |

## Quién hace qué

|           | Escenario (`kellymporta`)                                           | Juego (`IrvingCeledon`)                |
| --------- | ------------------------------------------------------------------- | -------------------------------------- |
| Primero   | Módulos reutilizables                                               | Los cinco mensajes con sus trampas     |
| Sección 1 | Portada: sombra gigante y mensaje en el piso                        | Encuentra la trampa                    |
| Sección 2 | Footer: serpiente que sigue al cursor                               | Vitrinas                               |
| Además    | Unir todo en la página principal y hacer la pantalla para compartir | Base de datos y publicación en Amplify |
| Entrega   | Grabar el video                                                     | Escribir el artículo y el README       |
| Extra     | Sonido, luego intro del estafador                                   | Mensaje que se deshace                 |

Cada quien revisa lo del otro. Así los dos aprenden 3D y datos.

## El recorrido completo

1. **Portada.** Un mensaje parado en el piso. La luz proyecta detrás la sombra enorme de una araña. Solo se baja, no hay botón para entrar.
2. **Carrusel.** Cinco animales, uno al frente bajo la luz. _Ya está hecho._
3. **Un animal de cerca.** Animal a la izquierda, explicación a la derecha. _Ya está hecho._
4. **Encuentra la trampa.** Desde ahí se abre su mensaje y se buscan tres trampas.
5. **Vitrinas.** Cuántas personas han contado que les pasó.
6. **Footer.** La serpiente sigue al cursor.

Aparte está `/message/[animal]`, la página que se comparte. Solo lleva texto y juego, sin 3D.

**Celular:** el sitio es para escritorio, menos `/message/[animal]`. Ese enlace se manda por WhatsApp y se abre en un teléfono, así que tiene que verse bien ahí.

## Estilo

Antes de hacer algo nuevo, abran `/carrusel`. Lo suyo tiene que parecer del mismo lugar.

| Cosa                      | Valor                                                              |
| ------------------------- | ------------------------------------------------------------------ |
| Fondo                     | `#0F0C0A`                                                          |
| Texto claro               | `#FBF3E6`                                                          |
| Acción y foco del teclado | `#CEF280`                                                          |
| Avispa / serpiente / rata | `#D9AA55` / `#7BBA92` / `#6FA3D8`                                  |
| Rana / araña              | `#CEF280` / `#F24464`                                              |
| Títulos                   | Big Shoulders, peso 900, enormes                                   |
| Textos                    | Figtree, 20 px o más si hay que leerlo                             |
| Movimiento                | `cubic-bezier(0.16, 1, 0.3, 1)`. Entrar 600 a 900 ms, salir 200 ms |

**Sí**

- Un solo protagonista por pantalla. Lo demás, más chico y más oscuro.
- La luz toma el color del animal, en la pared y en el piso.
- Todo lo que ve el visitante, **en inglés**, con palabras simples.
- Todo se puede usar con teclado.
- Con `prefers-reduced-motion`, nada se mueve solo y todo se entiende igual.

**No**

- Cajas, marcos o rectángulos de color detrás de los animales.
- Pedestales.
- Tarjetas redondeadas iguales en fila.
- Degradados morados, vidrio borroso o brillos sin una luz que los cause.
- Secciones que aparecen subiendo con un fade, una tras otra.
- Etiquetas chiquitas en mayúsculas arriba de los títulos.
- **Cifras inventadas.** Un sitio contra engaños no puede mentir.
- Reloj, puntos, vidas o ranking. Apurar a la gente es lo que hacen los estafadores.

## Cómo está ordenado el código

| Carpeta                                                          | Qué hay                                                                                  | Quién la edita      |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------- |
| `src/components/carrusel/`                                       | El carrusel                                                                              | Escenario           |
| `src/components/base/`                                           | Fuentes, botón, flecha y movimiento reducido. Los colores están en `src/app/globals.css` | Escenario, avisando |
| `src/components/escenario/`                                      | Lienzo, animal 3D y foco (lámparas, círculo, rayo y piso)                                | Escenario, avisando |
| `src/components/portada/`, `footer/`, `compartir/` _(por crear)_ | Sus secciones                                                                            | Escenario           |
| `src/components/trampa/`, `vitrinas/` _(por crear)_              | Sus secciones                                                                            | Juego               |
| `src/datos/animales.ts`                                          | Textos, colores y modelos                                                                | Los dos, avisando   |
| `src/datos/mensajes.ts` _(por crear)_                            | Los mensajes y sus trampas                                                               | Juego               |
| `src/lib/reportes.ts` _(por crear)_                              | Guardar y contar casos                                                                   | Juego               |
| `migrations/`, `amplify.jsonc` _(por crear)_                     | Base de datos y publicación                                                              | Juego               |
| `src/app/page.tsx`                                               | La página que une todo                                                                   | Escenario           |

- Los `id` de los animales son `avispa`, `serpiente`, `rata`, `rana` y `arana` (sin ñ). Se usan iguales en el código, los datos y los enlaces.
- Cada sección se construye en su propia ruta (`/portada`, `/trampa`, `/vitrinas`, `/footer`). Cuando está lista, se une a la página principal.
- Estilos: un archivo `.module.css` por sección, como en el carrusel.
- **Instalar una librería se platica antes.** Casi todo se puede con lo que ya hay.

## Dónde se conectan los dos trabajos

Esto se acuerda ahora. Si alguien necesita cambiarlo, avisa.

```tsx
// Lo hace Juego. Escenario lo pone en el detalle del carrusel y en /message/[animal].
<Trampa animal="rana" alTerminar={() => {}} />

// Lo hace Escenario. Juego lo usa en las vitrinas.
<Lienzo>
  <Animal3D animal={animal} />
</Lienzo>
```

## GitHub

`main` siempre funciona. Nadie trabaja directo ahí.

```bash
git switch main
git pull
git switch -c trampa          # una rama por sección
# ...trabajas y guardas seguido...
git add src/components/trampa
git commit -m "Agregar mensaje de la rana"
git push -u origin trampa
```

Luego abres el pull request en GitHub y se lo pides al otro.

Ramas: `modulos`, `portada`, `footer`, `compartir` (Escenario) y `trampa`, `datos`, `vitrinas` (Juego).

**Antes de pedir revisión, los tres comandos tienen que pasar:**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

**El pull request lleva:** una captura, qué cambió en tres líneas y qué parte no entendiste del todo.

**Quien revisa:** lo abre en su compu, lo usa con mouse y con teclado, y hace al menos una pregunta sobre el código. Contesta en menos de un día.

Pull requests chicos: uno cada uno o dos días, no uno gigante al final.

**Nunca se suben** `.secrets/`, `.env*` ni `amplify.local.json`.

## Calendario

| Fechas       | Escenario                                  | Juego                                         | Listo cuando                               |
| ------------ | ------------------------------------------ | --------------------------------------------- | ------------------------------------------ |
| 23 y 24 dic  | Unir el carrusel a `main`, empezar módulos | Cinco mensajes y juego en HTML simple         | La familia lo prueba en Nochebuena         |
| 25 y 26 dic  | Terminar módulos                           | Corregir según la prueba                      | El carrusel se ve igual usando los módulos |
| 27 al 31 dic | Portada                                    | Trampa con estilo final y base de datos local | Se baja de la portada al juego             |
| 1 al 5 ene   | Footer y compartir                         | Vitrinas y publicación en `preview`           | Todo lo indispensable está en una URL      |
| **6 ene**    | **Corte**                                  | **Corte**                                     | Se decide si hay extras                    |
| 7 al 9 ene   | Sonido, luego intro                        | Mensaje que se deshace                        | Nada nuevo después del 9                   |
| 10 y 11 ene  | Prueba con personas mayores y arreglos     | Lo mismo                                      | Se congela                                 |
| 12 al 14 ene | Video                                      | Artículo y README                             | Enviado el 14                              |

**Corte del 6 de enero.** Indispensable: portada, carrusel, trampa, vitrinas con base de datos, compartir y footer, todo en una URL. Si falta algo, no hay extras y se termina eso.

**Cada noche, un mensaje al otro:** qué terminé, qué sigue y en qué estoy atorado. Si llevas más de dos horas atorado, avisa ese mismo día.

## Prueba de Nochebuena

Muestren el juego a tres personas mayores. No expliquen nada. Anoten:

1. ¿Entendió qué tenía que hacer?
2. ¿Dónde tocó primero?
3. ¿Pudo explicar con sus palabras por qué era una estafa?

El juego está en inglés. Si la persona no lo habla, tradúzcanle el mensaje en voz alta, pero no las instrucciones de cómo jugar.

Si dos de tres no entienden qué hacer, se cambia el juego antes de ponerle estilo.

## Publicar

- `preview` es para probar. **`production` solo con el sí de los dos.**
- Después de enviar, alguien abre el sitio y cuenta un caso de prueba en `preview`, nunca en `production`. En `production` basta con abrir las vitrinas, porque eso ya consulta la base de datos. Háganlo **cada tres días** mientras el jurado evalúa: en el plan gratuito, el backend se pausa tras 7 días sin uso.

## Por confirmar

- [ ] Fecha, hora y zona horaria exactas, requisitos y categorías, en la [página oficial](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas).
- [ ] ¿Es obligatorio entregar en inglés? Lo estamos asumiendo.
- [ ] Categoría. Propuesta: impacto social.
- [ ] De quién será la cuenta de AWS.
