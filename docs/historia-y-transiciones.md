# Historia y transiciones

Museo de estafas, para el hackathon Amplify Your Ideas. Entrega: 15 de enero de 2027.
Estado: la sombra como idea central está aprobada. El carrusel ya está construido.
**El reparto, el calendario y las reglas vigentes están en [equipo.md](equipo.md).** Este documento explica de dónde salió la idea; si algo se contradice, manda `equipo.md`.
Pantallas en gris: https://www.figma.com/design/YJFRecMPXZZ3MDn8CDCWf0
Auditado con `ux-heuristics`, `choreograph` y `top-design`. Los cambios están en la sección 12.

> **Cambio del 22 de diciembre: la portada de escritorio es una sola página con scroll.** Manda sobre las escenas 1 a 4 y 9 donde se contradigan.
>
> 1. **La sombra.** El mensaje está parado en el piso, sin pedestal ni botón. Solo se baja.
> 2. **Los cinco animales**, a la vista y con su color. Al tocar uno, su luz crece hasta llenar la pantalla.
> 3. **Un animal de cerca:** el animal a la izquierda y qué significa a la derecha.
> 4. **Footer:** la serpiente que sigue al cursor.
>
> **Idioma:** todo lo que ve el visitante va en inglés. Nombre: Museum of Scams. Los textos en español de abajo son la base para traducir.
>
> **Carrusel:** sin rectángulos detrás. Un círculo de luz con el color del animal, que flota al centro con una sola sombra suave en el piso. La sombra gigante se guarda para la portada. Al cambiar de animal se cierra y se abre.
>
> **Juego:** encontrar las tres trampas del mensaje. Ya no se pregunta si es real o estafa, porque el animal ya se ve. **Celular:** solo la página que se comparte.

## 1. La historia en una frase

> Alguien le está escribiendo a tu abuela. Sigue ese mensaje, ponlo bajo la luz y mira qué animal es en realidad.

**La idea que nos distingue: la sombra no miente.** Sobre el pedestal hay un mensaje común. La lámpara lo ilumina, y la sombra en la pared es una araña. El visitante ve la mentira antes de que se la expliquen.

Todo lo demás sirve a esa idea o se quita.

**Regla de la sombra:** solo se ve completa en la escena 3, que enseña cómo funciona, y al revelar la respuesta. En la sala y en la pieza está desenfocada. Si se viera antes, daría la respuesta.

## 2. Crítica sin anestesia

### Lo que sí funciona

- **Estafa = animal.** Se entiende en un segundo y se recuerda. Es lo mejor del proyecto.
- **La luz focal.** Una lámpara sirve para examinar, así que también puede ser la forma de jugar.
- **Los cinco modelos.** Mismo autor, mismo estilo, animados y en dominio público.

### Lo que está mal

| Problema                                                                                                                | Por qué importa                                                   | Qué hacemos                                                                   |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Hay una lista de efectos, no una historia. Scroll character, partículas, trail, serpiente y carrusel compiten entre sí. | Cinco efectos sin motivo se ven más genéricos que uno con motivo. | Cada efecto representa una idea. Ver sección 4.                               |
| El personaje de la laptop no tiene papel. En su lista está con «????????».                                              | Si no saben quién es, el visitante tampoco.                       | Es **el estafador**. Por eso está a oscuras y su cara la ilumina la pantalla. |
| En un museo de estafas, la respuesta siempre es «estafa».                                                               | Al segundo intento ya no hay juego.                               | Mezclar mensajes **reales**. Su sombra es la del mismo mensaje, sin animal.   |
| Sala y vitrinas parecen la misma pantalla.                                                                              | Doble trabajo y confusión.                                        | Sala = elegir. Vitrinas = ver cuántos casos hay.                              |
| El público no está decidido: ¿la abuela o quien la cuida?                                                               | Una intro 3D emociona al nieto y puede perder a la abuela.        | Dos entradas. Ver sección 3.                                                  |
| Cantidades inventadas en las vitrinas.                                                                                  | Un sitio contra engaños no puede mostrar cifras falsas.           | Las vitrinas empiezan vacías y solo se llenan con casos reales.               |
| Fondo oscuro y textos tenues.                                                                                           | Con la edad se necesita más contraste.                            | Lo que se lee va en papel claro. Lo oscuro es solo el escenario.              |
| «Que se vea como Framer».                                                                                               | No es una instrucción que se pueda construir.                     | Está traducido a reglas en la sección 7.                                      |

### ¿Están corriendo demasiado?

En los efectos, sí. En el calendario, no: quedan 24 días y son dos personas. Lo que falta no es inspiración, es descartar.

### Lo que dice la evidencia

- En un estudio con 144 adultos mayores en China, mejoró la detección de fraudes de quienes hicieron de **víctima** o de **ayudante** en una simulación ([ROLESafe, CHI 2026](https://arxiv.org/abs/2601.12324)). Eso respalda que la familia participe. En el seguimiento posterior ya no se observaron diferencias entre grupos: jugar una vez no basta.
- Phish & Tips (37 participantes) advierte que la gamificación ha funcionado peor para dar confianza a adultos mayores ([Abertay](https://rke.abertay.ac.uk/en/publications/phish-and-tips-phishing-awareness-and-education-for-older-adults/)). Por eso **no hay puntos, vidas, reloj ni ranking**.
- Alterar el scroll desorientó a la mayoría de los participantes de Nielsen Norman Group. Se toleró mejor cuando era corto y revelaba información útil ([Scrolljacking 101](https://www.nngroup.com/articles/scrolljacking-101/)).
- Ya existe un quiz de phishing de Google con correos falsos y reales ([Vice](https://vice.com/en/article/google-jigsaw-phishing-quiz)). **«Adivina si es estafa» no es original.** La sombra, la lámpara y enseñarle a alguien sí nos separan.
- Si van a citar cifras de México: CONDUSEF reportó en junio de 2026 que el fraude ya no afecta principalmente a adultos mayores ([El Imparcial](https://www.elimparcial.com/dinero/2026/06/20/fraudes-financieros-se-disparan-en-mexico-aumentan-19-en-2026-y-ahora-afectan-mas-a-jovenes-y-adultos-en-edad-productiva/)). No escriban «los abuelos son los más afectados» sin una fuente vigente.

## 3. Dos entradas

1. **Quien cuida** (nieta, hijo): llega a la página principal y vive la historia completa.
2. **La abuela**: recibe un enlace por WhatsApp y cae directo en la pieza (escena 5). Sin intro, sin scroll largo y sin explicación previa. Lee de qué sitio se trata y que aquí nadie le pedirá datos.

La segunda es la más importante: es el momento en que el museo sirve de algo. Se diseña primero en celular.

## 4. Un efecto, un significado

| Lo que te gustó      | En qué se convierte                                         | Qué significa                                                |
| -------------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| 3D scroll character  | **El mensaje**, un globo de chat 3D que viaja con el scroll | Es el protagonista: lo seguimos desde que sale hasta que cae |
| 3D object trail      | Copias del globo que quedan atrás                           | El mismo mensaje se manda a miles de personas                |
| Particle distortion  | El mensaje se deshace y forma el animal                     | Se cae el disfraz. **Solo ocurre ahí**                       |
| Luz focal            | Lámpara que mueves tú                                       | Examinar con calma                                           |
| Serpiente del footer | La única que sigue suelta, y te sigue a ti                  | Afuera hay más: vuelve con alguien                           |

## 5. Guion escena por escena

«Pantalla» = una altura de ventana de scroll. Las escenas 1 a 3 suman **4 pantallas como máximo** y siempre muestran «Saltar a la sala».

### Escena 1. Alguien escribe

- **Se ve:** cuarto negro. El estafador teclea y solo lo alumbra su laptop.
- **Texto:** «Alguien le está escribiendo a tu abuela.»
- **Movimiento:** teclea en bucle y sus lentes reflejan el mensaje. Nada más: los ojos no siguen el cursor, porque competirían con el tecleo.
- **Sensación:** incomodidad, no terror.

**Transición 1 a 2: «Enviar»** (1 pantalla, ligada al scroll)

| Avance    | Qué pasa                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------- |
| 0 a 20%   | Deja de teclear. Levanta un dedo: anticipación.                                                    |
| 20 a 35%  | Presiona Enter. La pantalla destella una vez.                                                      |
| 35 a 100% | La cámara entra por la laptop. El brillo llena el cuadro y el globo sale disparado hacia adelante. |

Regla: el corte ocurre cuando la pantalla llena el cuadro. Así las dos escenas nunca se dibujan a la vez.

### Escena 2. El viaje

- **Se ve:** el globo vuela por un vacío y deja copias detrás.
- **Texto, uno a la vez:** «No la conoce.» / «Se lo mandó a miles.» / «Solo necesita que una conteste.»
- **Movimiento:** el scroll mueve el globo sobre una curva. Se inclina en las vueltas y se estira al acelerar. Si dejas de bajar, flota.
- **Interacción:** si pasas el cursor, el globo se aparta y regresa.

**Transición 2 a 3: «Se enciende la lámpara»** (1 pantalla)

| Avance        | Qué pasa                                                                        |
| ------------- | ------------------------------------------------------------------------------- |
| 0 a 40%       | Las copias se apagan una por una. Queda un globo.                               |
| 40 a 65%      | Cae sobre un pedestal: se aplasta y se asienta. Negro casi total.               |
| Al cruzar 65% | Deja de depender del scroll. Pasan 350 ms sin que nada se mueva.                |
| Después       | Clic. Se enciende la lámpara en 120 ms. **La sombra en la pared es una araña.** |

La pausa va por tiempo y no por scroll: si dependiera del scroll, quien baja rápido se la saltaría. Si el visitante regresa antes del 60%, la lámpara se apaga y puede volver a ocurrir.

### Escena 3. La sombra

- **Se ve:** un mensaje inofensivo al centro y una sombra enorme de araña detrás.
- **Texto:** «Parece un mensaje. Míralo con luz.»
- **Interacción:** mueves la lámpara y la sombra crece, se encoge y gira. La araña mueve una pata.
- **Esta es la imagen del video, de la portada y del artículo.**

**Transición 3 a 4: «No era la única»** (1 pantalla)
La cámara retrocede. Se encienden otras cuatro lámparas, de la más cercana a la más lejana: 0, 180, 300 y 380 ms. Los intervalos se acortan para que se sienta como una ola y no como un metrónomo. Cada pedestal tiene su mensaje y una sombra borrosa: se nota que hay algo, no qué es.

### Escena 4. La sala

- **Se ve:** cinco pedestales a la vez, de ocho en total: cinco estafas y tres mensajes reales, mezclados. El elegido tiene luz completa; los otros, penumbra. La araña de la escena 3 va al final, porque ya se conoce.
- **Texto:** el inicio de cada mensaje: «Abuela, soy yo», «Tu cita es el martes», «¡Ganaste!».
- **Interacción:** arrastrar, flechas del teclado o botones grandes. El scroll vuelve a ser normal.
- **Por qué no se nombra al animal todavía:** nombrarlo arruina la revelación.

**Transición 4 a 5: «Acércate»** (700 ms, por clic)
La hoja se puede leer y tocar desde el primer momento, aunque la cámara siga llegando. La cámara avanza al pedestal. El globo gira de frente y se convierte en una hoja legible. El texto aparece ya en su lugar, sin animarse letra por letra. El botón Atrás del navegador hace el camino inverso.

### Escena 5. La pieza

- **Se ve:** el mensaje completo en papel claro, letra de 20 px o más.
- **Primera pieza:** «Abuela, soy yo. Perdí mi teléfono, este es mi número nuevo. Tuve un accidente y necesito dinero hoy mismo. No le digas a mi mamá.» Es la más cercana a quien recibe el enlace.
- **Pregunta:** «¿Es real o es una estafa?» Botones: «Es real» y «Es una estafa».
- **Interacción principal:** el botón «Dame una pista». Cada toque mueve la lámpara sola a una parte sospechosa y enfoca un poco más la sombra. Con la tercera pista casi se reconoce al animal.
- **Interacción extra, solo con mouse:** mover la lámpara a mano. En celular no se arrastra, porque chocaría con el scroll.
- **Siempre visible:** el nombre del sitio y «Aquí nadie te va a pedir datos».
- **Sin reloj.** El sitio enseña a no caer en la prisa; no puede apurar a nadie.
- Botones con texto y forma, no solo color.
- Luz crema antes de responder. El color de cada animal aparece solo al revelar, para no dar la respuesta.

**Transición 5 a 6: «Se cae el disfraz»** (1.1 s, por respuesta)

| Elemento                        | Papel        | Empieza | Dura          | Relación                                          |
| ------------------------------- | ------------ | ------- | ------------- | ------------------------------------------------- |
| Resultado en texto y botones    | Información  | 0 ms    | sin animación | Ya se pueden leer y tocar                         |
| Papel que se deshace            | Protagonista | 0 ms    | 600 ms        | Desde las partes sospechosas hacia afuera         |
| Partículas que forman al animal | Protagonista | 300 ms  | 650 ms        | Se encima con el papel: es un solo gesto          |
| Animal real                     | Remate       | 900 ms  | 200 ms        | Reemplaza a las partículas donde estaba su sombra |
| Lámpara y pedestal              | Quietos      |         |               |                                                   |

Desde la segunda pieza dura 600 ms: la sorpresa ya pasó. Si alguien toca un botón a la mitad, se salta al final.

Si el mensaje era real, no se deshace: la sombra recupera la forma del mensaje y se enciende la luz de la sala.

### Escena 6. La revelación

- **Acierto:** el animal salta (Jump) y cae dentro de su vitrina. «La atrapaste.»
- **Fallo:** el animal amaga hacia la cámara (Attack) y se queda quieto. «A esta le funcionó. Mira cómo lo hizo.» Nunca «perdiste».
- **Contenido:** nombre común, nombre real, tres señales marcadas sobre el mensaje y una acción concreta.
- **Botones:** «Enseñársela a alguien» (principal), «A mí también me llegó» y «Ver otro mensaje».
- **Salida:** «Cambiar mi respuesta», por si fue un toque sin querer.

**Transición 6 a 7: «A la vitrina»** (900 ms)
El vidrio baja sobre el animal, la cámara retrocede y se ven todas las vitrinas.

### Escena 7. Las vitrinas

- **Se ve:** cinco vitrinas de museo: vidrio arriba, base con placa abajo. Cada animal es un caso contado con «A mí también me llegó».
- **Vacío:** «Todavía nadie ha contado un caso como este.»
- **Movimiento:** los animales caen con peso solo cuando la vitrina entra a la vista, una vez.
- **Buscador:** «¿Qué te llegó?». Busca por palabras del mensaje, no por nombre técnico.

### Escena 8. Enséñasela a alguien

**Ojo:** un enlace que llega por WhatsApp y promete algo es justo lo que enseñamos a no abrir. Esta escena tiene que predicar con el ejemplo.

- **Antes de compartir:** «Avísale primero. Una llamada basta para que sepa que eres tú.»
- **Mensaje sugerido, editable:** «Este es el museo de estafas que te conté por teléfono. Quiero verlo contigo. Si dudas del enlace, haces bien: llámame a mi número de siempre.» Nunca empezar con «soy yo»: así empieza la estafa.
- **Dirección corta y legible**, sin acortadores ni códigos raros.
- **Al llegar**, la abuela ve: «¿Dudaste del enlace? Hiciste bien. Aquí nadie te va a pedir datos.»
- No se usa el nombre de quien manda. Así no hay que pedirlo, guardarlo ni ponerlo en la dirección.

### Escena 9. La que sigue suelta (footer)

- **Se ve:** la serpiente gigante cruza la pantalla y sigue tu cursor o tu dedo.
- **Texto:** «Si te mete prisa, desconfía.»
- **Cierre:** al llegar al fondo, la laptop del principio se apaga. Nadie contestó.

## 6. Qué estafa es cada animal, y por qué

| Animal    | Estafa                              | Se parecen en                                |
| --------- | ----------------------------------- | -------------------------------------------- |
| Araña     | Phishing                            | Pone una red igual a la de tu banco y espera |
| Avispa    | «Abuela, soy yo, tuve un accidente» | Pica rápido, antes de que pienses            |
| Serpiente | Estafa romántica                    | Se acerca despacio y te envuelve             |
| Rata      | Falso soporte técnico               | Se mete a tu casa por donde la dejas         |
| Rana      | Premio falso                        | Te atrapa con la lengua                      |

## 7. Dirección visual: qué hace que no parezca hecho por IA

### Lo que hay detrás de «se ve como Framer»

Es criterio de diseño, no una lista oficial de Framer.

1. **Un protagonista por pantalla.** Lo demás baja la voz.
2. **Saltos de tamaño exagerados.** Título de 120 px junto a texto de 20, no 48 junto a 18.
3. **Una sola familia de curvas de movimiento** en todo el sitio.
4. **Material propio.** Aquí: modelos, luz y sombras.
5. **Detalles en los estados:** foco, carga, vacío, error y regreso.

### Prohibido

- Tarjetas redondeadas iguales, en filas de tres.
- Degradados morados, vidrio borroso y brillos sin fuente de luz.
- Que cada sección aparezca subiendo con un fade.
- Etiquetas pequeñas en mayúsculas sobre los títulos.
- Partículas de fondo como decoración.
- Copys intercambiables: «Descubre», «Potencia», «Protege lo que amas».
- Fondo casi negro con todos los acentos en verde lima. Nuestra paleta se acerca a eso: el lima queda solo para la acción principal.

### Movimiento

- Entrar: `expo.out`, 600 a 900 ms. Salir: `expo.out`, 200 ms, todo a la vez. Peso y rebote: solo en objetos 3D.
- Lo ligado al scroll va lineal, con suavizado de 0.5 s.
- Nunca más de un movimiento protagonista a la vez.
- Ninguna animación bloquea un botón, y todas se pueden interrumpir.
- **Con movimiento reducido:** las escenas son imágenes fijas con cambio directo, y la historia se entiende igual.
- **Sonido:** apagado al inicio. Solo tecleo, clic de lámpara y vidrio de vitrina.

## 8. Palabras exactas para buscar y pedir

| Queremos                        | Búsquenlo así                                                    |
| ------------------------------- | ---------------------------------------------------------------- |
| Cámara ligada al scroll         | `ScrollTrigger scrub camera path`, `CatmullRomCurve3 scroll`     |
| Sombra distinta al objeto       | `shadow only mesh colorWrite false castShadow`, `ShadowMaterial` |
| Lámpara que mueve el usuario    | `SpotLight target pointer lerp`                                  |
| Mensaje que se deshace          | `noise dissolve shader edge particles`                           |
| Partículas que forman un modelo | `MeshSurfaceSampler morph particles`, `GPGPU FBO particles`      |
| Estela de copias                | `InstancedMesh trail history buffer`                             |
| Movimiento con peso             | `squash and stretch`, `anticipation`, `spring follow`            |
| Interfaz dentro del mundo       | `diegetic UI`                                                    |

## 9. Referencias: qué robar de cada una

| Referencia                                                                                                                      | Qué tomar                                                        | Qué no                                           |
| ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| [Messenger, de Abeto](https://www.commarts.com/webpicks/messenger)                                                              | Mundo pequeño, una sola tarea clara y archivos ligeros. Three.js | El multijugador                                  |
| [Portafolio de Bruno Simon](https://www.awwwards.com/brunos-portfolio-case-study.html)                                          | Todo responde al jugar                                           | Controles que hay que aprender                   |
| [Persepolis Reimagined](https://www.awwwards.com/sites/persepolis-reimagined)                                                   | Recorrido guiado por un lugar                                    | La escala                                        |
| [Smooothy](https://smooothy.federic.ooo/)                                                                                       | Las piezas del footer entran con carácter                        | Usarlo en la sala: ahí basta con mover la cámara |
| [Scroll 3D con GSAP, Codrops](https://tympanus.net/codrops/2025/11/19/how-to-build-cinematic-3d-scroll-experiences-with-gsap/)  | Técnica para las escenas 1 a 3                                   | ScrollSmoother: dejamos el scroll normal         |
| [Partículas GPGPU, Codrops](https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/) | Partículas tomadas de un modelo                                  | El brillo excesivo                               |
| [Disolver con shaders, Codrops](https://tympanus.net/codrops/?p=86603)                                                          | Técnica para la transición 5 a 6                                 |                                                  |

Pendiente: RareUI y la galería de Framer bloquean la lectura automática, así que **no están analizadas**. Peguen aquí los enlaces a los componentes o sitios exactos que les gustaron y qué les gustó de cada uno.

## 10. Alcance

El jurado da 25% a cada criterio: innovación técnica, ejecución, utilidad y narrativa ([Sulat](https://news.sulat.com/2026/12/09/aws-amplify-hackathon/); confirmar en la [página oficial](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas)).

**Obligatorio:** escenas 3, 4, 5 y 6; cinco estafas y tres mensajes reales; botón «A mí también me llegó» guardado en la base de datos; enlace para compartir; celular.

**Muy deseable:** escenas 1 y 2, disolver con partículas, vitrinas, footer.

**Se corta primero, en este orden:** sonido, buscador, estela de copias, física de las vitrinas, partículas (se cambian por un corte de luz).

### Riesgos

1. **La sombra.** Todo depende de ella. Se prueba antes que nada; si no convence, se replantea la historia.
2. **Celulares sencillos.** Meta: 3 MB o menos en la primera carga y 30 cuadros por segundo. Un solo animal animado a la vez.
3. **El estafador** necesita modelo propio. Plan B: silueta a contraluz, que además cuesta menos y da más misterio.
4. **Plan gratuito de Amplify.** Según Sulat, el backend se pausa tras siete días sin uso, y la app debe estar viva mientras evalúan. Hay que revisarla cada semana hasta finales de febrero.

### Calendario

Está en [equipo.md](equipo.md#calendario).

### Prueba de Nochebuena

Muestren la pieza en gris, en un celular, a tres personas mayores. No expliquen nada. Anoten:

1. ¿Entendió qué tenía que hacer?
2. ¿Dónde tocó primero?
3. ¿Pudo explicar con sus palabras por qué era estafa?

Si dos de tres fallan la primera pregunta, se rediseña la pieza **antes** de tocar el 3D.

## 11. Decisiones

- [x] La sombra es la idea central.
- [x] Dirección visual A, Teatro.
- [x] El juego es encontrar la trampa. Sin mensajes reales.
- [x] El personaje de la laptop es el estafador, y es un extra.
- [x] Reparto: Escenario (`kellymporta`) y Juego (`IrvingCeledon`).

Lo que falta confirmar está en [equipo.md](equipo.md#por-confirmar).

## 12. Qué cambió la auditoría

Gravedad de 1 (cosmético) a 4 (impide usarlo).

| Gravedad | Problema en la primera versión                                                     | Cambio                                                                  |
| -------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 4        | El enlace para la abuela parecía una estafa: anónimo, por WhatsApp y con sorpresa. | Escena 8 rehecha: primero avisar, mensaje honesto y permiso para dudar. |
| 4        | Las sombras de la sala revelaban la respuesta antes de jugar.                      | Sombras borrosas hasta responder.                                       |
| 4        | Había mensajes reales en el plan, pero ninguno en la sala.                         | Ocho pedestales: cinco estafas y tres reales.                           |
| 3        | «¿Le contestarías? Sí, parece real» mezclaba dos preguntas.                        | Una pregunta y dos respuestas directas.                                 |
| 3        | Arrastrar la lámpara era difícil de descubrir y chocaba con el scroll en celular.  | La pista es un botón. Arrastrar es un extra con mouse.                  |
| 3        | Un toque sin querer no tenía regreso.                                              | «Cambiar mi respuesta».                                                 |
| 3        | No se sabía en qué sitio estabas.                                                  | El nombre del museo aparece en todas las pantallas.                     |
| 3        | La pausa antes de la sombra dependía del scroll y podía perderse.                  | Ahora va por tiempo.                                                    |
| 2        | La revelación era una fila de cuatro animaciones y hacía esperar.                  | Se enciman, duran 1.1 s y el texto está desde el inicio.                |
| 2        | Las lámparas prendían a intervalos iguales.                                        | Intervalos que se acortan.                                              |
| 2        | Los ojos del estafador competían con el tecleo.                                    | Se quitó.                                                               |

**Consejo que no seguimos:** `top-design` recomienda scroll suavizado en todo el sitio. No lo usamos, porque alterar el scroll desorienta y nuestro público lo resiente más.

**Lo que esta auditoría no puede decir:** si la sombra emociona y si una persona mayor lo entiende. Eso solo lo dicen la prueba técnica y la de Nochebuena.
