# Cómo está armado

Se lee de arriba a abajo. Cada carpeta es una parte del recorrido.

| Carpeta      | Qué es                                                              |
| ------------ | ------------------------------------------------------------------- |
| `base/`      | Piezas chicas que usan todos: botón, flecha, marca, fuentes         |
| `escenario/` | El cuarto: cámara, luces, piso y un animal en 3D                    |
| `portada/`   | El estafador en su compu, y el viaje de la cámara hasta el carrusel |
| `carrusel/`  | Los cinco animales y la explicación de cada uno                     |
| `trampa/`    | El juego. Por ahora es provisional                                  |
| `footer/`    | Un piso a oscuras: el cursor es la lámpara y la serpiente la sigue  |

## Quién usa a quién

```
Portada                  la página: mide el scroll y pone el título
└─ Carrusel              textos, flechas y qué animal está abierto
   ├─ EscenaCarrusel     el 3D
   │  ├─ EscenaPortada   mueve la cámara (Escritorio, Vidrio)
   │  ├─ Foco            la luz
   │  └─ AnimalEnFila    un animal, cinco veces
   ├─ BotonAnimal        los textos de un animal, cinco veces
   └─ Detalle            la explicación, y desde ahí Trampa
```

Portada y carrusel comparten **una sola escena 3D**. Por eso no hay corte entre los dos.

## Si quieres cambiar...

| Qué                                  | Dónde                              |
| ------------------------------------ | ---------------------------------- |
| Textos y colores de los animales     | `src/datos/animales.ts`            |
| Nombres y enlaces del footer         | `src/datos/equipo.ts`              |
| Cómo se mueve la serpiente           | `footer/movimiento.ts`             |
| El tamaño de la luz del footer       | `footer/lampara.ts`                |
| Colores, tamaños de letra y márgenes | `src/app/globals.css`              |
| Cuándo pasa algo en la portada       | `portada/guion.ts`                 |
| Por dónde pasa la cámara             | `portada/camara.ts`                |
| Cuánto dura todo el viaje            | `height` en `portada.module.css`   |
| El mensaje de la compu               | `LINEAS` en `portada/Pantalla.tsx` |
| Cómo se acomodan los animales        | `carrusel/AnimalEnFila.tsx`        |

## Por qué hay `ref` en lugar de `useState`

El 3D se dibuja unas 60 veces por segundo. Con `useState`, React volvería a armar la página cada
vez. Un `ref` es una caja: uno escribe, los demás leen, y la página no se entera.

| Caja      | Quién la escribe | Qué dice                                          |
| --------- | ---------------- | ------------------------------------------------- |
| `viaje`   | `EscenaPortada`  | En qué parte del guion vamos                      |
| `entrada` | `EscenaPortada`  | Si ya estamos en el museo y si ya llegó la avispa |
| `estado`  | `useCarrete`     | Qué animal está al centro o abierto, y el cursor  |
| `luz`     | `EscenaCarrusel` | Color de la luz, y si está prendida o abierta     |

## Cómo se escriben los comentarios

Van en un bloque **arriba** de cada función, no en cada línea. Primero qué hace y luego con qué se
conecta. Con `{@link nombre}` se puede dar clic para ir ahí. Si una función necesita comentarios
adentro para entenderse, conviene partirla en dos.

Los colores son de la extensión **Better Comments**:

| Marca  | Color   | Para qué                                      |
| ------ | ------- | --------------------------------------------- |
| `!`    | Rojo    | Cuidado: si lo cambias sin más, algo se rompe |
| `?`    | Azul    | Por qué está hecho así                        |
| `TODO` | Naranja | Falta hacerlo                                 |
