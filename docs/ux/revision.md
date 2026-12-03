# Revisión de la experiencia de uso

- **Veredicto:** repetir lo de la última vez es rápido y claro; falla lo que se sale de ese camino: la primera vez, los cambios y los errores.
- **El número clave:** repetir una serie ya rellena cuesta 1 toque, hoy y en la propuesta; el primer entreno entero (15 series) bajaría de 45 toques y 45 teclas a 25 y 15.
- **Lo peor:** «Descartar» borra un entreno con un toque (F15), duplicar un plan lo deja sin «última vez» ni progreso (F19) y un toque en ✓ guarda una serie vacía que luego no se puede corregir (F06 y F08).
- **La propuesta:** apuntar con menos teclas, elegir rutina al empezar, cambiar cosas durante el entreno, corregir lo guardado, kg y lb, e instalar en el momento justo.
- **Qué se pide al dueño:** aprobar las [decisiones](#decisiones-que-tiene-que-aprobar-el-dueño) del final. Nada de esto está construido.

## Cómo se ha hecho

- **Versión:** el commit `a6b8853` de `main`, compilado para producción (`npm run build` y `npm run preview`), para que el service worker y la instalación sean los reales. En `58958fd`, la base de este cambio, solo cambian dependencias de desarrollo.
- **Navegadores:** Chromium 156 (Playwright 1.64.1) para el recorrido y Chromium 159 para las capturas añadidas o rehechas después (F22, F24, F25, la segunda de F26 y F30 a F32); Google Chrome 158 con ventana, en una pantalla virtual, para la instalación; axe-core 4.14.1 para la accesibilidad.
- **Tamaños:** móvil táctil de 390 × 844, escritorio de 1440 × 900, móvil estrecho de 320 × 640 (y de 360 de ancho para el resumen) y 390 × 480 como hueco que deja el teclado.
- **Idioma:** la página en español, con la interfaz del navegador en inglés salvo en la prueba de decimales. Por eso en varias capturas el campo enseña «62.5»; con el navegador en español enseña «62,5».
- **Usuario nuevo:** sin planes ni entrenos guardados.
- **Usuario habitual:** datos inventados. Un «Plan de prueba» de 3 días y 21 entrenos entre el 5 de octubre y el 27 de noviembre de 2026, con una semana sin entrenar, un entreno cortado, una superserie, dominadas con peso corporal, pesos con decimales, un nombre largo y una nota. Las pruebas son del domingo 29 de noviembre.

### Lo que no se ha podido probar

- Un teléfono real: instalar, el teclado numérico y su tecla decimal, el sonido del descanso, la pantalla bloqueada y la vibración.
- Un gimnasio: una sola mano, sudor, luz fuerte y prisas.
- VoiceOver y TalkBack: solo se ha revisado el árbol de accesibilidad.
- Safari en iOS (y Firefox): todo se ha probado en Chromium.
- Completar una instalación: se ha comprobado que Chrome la ofrece, no se ha instalado.
- Si la app instalada en un iPhone conserva lo guardado en Safari.
- El tamaño de texto del sistema en Android e iOS.

## Recorrido

### T1. Llegar y entender (nuevo)

De la portada a la pantalla Hoy hay 1 toque.

- **Funciona bien:** en el móvil caben sin desplazar el titular, la explicación, «Empezar» y «Gratis. Sin cuenta. Sin anuncios.»; Hoy muestra qué toca, con un solo botón grande; la app abre sin conexión tras la primera carga y no hace peticiones a terceros.
- **Fricciones:** F01 y F02.

### T2. Elegir o crear un plan (nuevo)

El plan de ejemplo se usa sin hacer nada. Crear uno con un día y tres ejercicios cuesta 15 toques y 42 teclas.

- **Funciona bien:** al añadir un ejercicio el nombre ya tiene el foco y todo se guarda solo.
- **Fricciones:** F03, F04 y F05.

### T3. Primer entreno (nuevo)

Dos series de 60 × 8, un toque en el ✓ vacío de la tercera, terminar antes de tiempo, guardar y mirar Hoy y Progreso. Cada serie escrita cuesta 3 toques y 3 teclas.

- **Funciona bien:** campos y ✓ grandes, la serie activa se distingue, la app pasa sola al siguiente ejercicio, el resumen dice cuántas series quedan y Hoy marca «Hecho hoy» y propone el siguiente día.
- **Fricciones:** F06, F07 y F08.

### T4. Entreno normal (habitual)

Repetir el día entero, en móvil y en escritorio: 1 toque para empezar, 15 para las 15 series y 2 para terminar y guardar. Después, un cambio de peso, una serie con peso corporal, una ronda de superserie y repetir un día con una serie escrita sin marcar.

- **Funciona bien:** Hoy dice qué toca y con qué peso; el entreno llega relleno; el descanso arranca solo; la superserie cabe en una pantalla de 390 px y dice la ronda; el resumen muestra cuánto se ha subido («+2,5 kg»); con el hueco del teclado, el campo enfocado sigue visible.
- **Fricciones:** F09 a F14, F29, F31 y F32.

### T5. Entreno interrumpido (habitual)

Recargar a mitad, retomar, salir sin guardar, descartar, pulsar Atrás y retomar un entreno empezado el día anterior.

- **Funciona bien:** el entreno sobrevive a recargar, con sus valores; «Salir sin guardar» dice cuántas series se pierden y el botón destacado es «Seguir entrenando».
- **Fricciones:** F15, F16, F17, F30 y F31.

### T6. Cambiar el plan a mitad de semana (habitual)

Añadir una serie (9 toques desde Hoy, ir y volver), mover un día (5 toques), duplicar y activar (3 toques), renombrar un ejercicio e intentar cambiar algo durante el entreno.

- **Funciona bien:** los cambios se guardan solos, ordenar con flechas es claro y borrar pide confirmación y avisa de que los entrenos se conservan.
- **Fricciones:** F04, F18, F19, F20 y F30 (Atrás en el editor); la serie nueva cae en F07.

### T7. Progreso de un ejercicio (habitual)

La pestaña Progreso, en móvil y escritorio, y ⋯ → «Ver progreso» durante el entreno (2 toques). Para saber «¿estoy levantando más?» desde Hoy hay que tocar «Progreso», elegir el ejercicio en la lista y tocar «Peso máx.».

- **Funciona bien:** gráfica clara por semanas o meses, las últimas sesiones con todas sus series, comparación con el mismo tramo del periodo anterior y barras con texto para el lector de pantalla.
- **Fricciones:** F08, F19 y F21.

### T8. Instalar en el móvil (los dos)

Manifiesto, service worker, el evento `beforeinstallprompt` y el aviso en móvil y escritorio.

- **Funciona bien:** Chromium no señala ningún error de instalación en la portada ni en la app, la app recarga sin conexión (la portada no, porque no se guarda en caché) y ya hay icono adaptable (`maskable`). Según el código, instalada no muestra el aviso y la portada lleva directa a la app.
- **Observado:** en Chrome 158, `beforeinstallprompt` llega nada más cargar y la app no lo recoge.
- **Fricciones:** F01, F22 y F23.

### T9. Accesibilidad y móvil (los dos)

axe en la portada, Hoy, entreno, resumen, Planes, editores y Progreso; contraste; tamaños; un entreno entero solo con teclado; árbol de accesibilidad; 320 px de ancho, texto grande y movimiento reducido.

- **Funciona bien:** axe no encuentra fallos en la portada, el resumen ni la tabla de series (salvo el botón «PC», F28); cada campo dice ejercicio, serie y magnitud («Sentadilla, serie 1, peso en kilos»); una serie hecha se anuncia como botón pulsado; se anuncian las series hechas y «Descanso cumplido»; el entreno entero se completa con teclado (124 pulsaciones siguiendo el orden que marca la app); a 320 px no hay desplazamiento lateral, salvo en el resumen de un entreno de una hora o más (F32); se respeta el movimiento reducido; el texto cumple el contraste AA, salvo el «—» de los campos vacíos y la subida en morado sobre una hoja (F26).
- **Fricciones:** F24 a F29 y F32.

Contraste medido (AA pide 4,5:1 para texto y 3:1 para texto grande y bordes):

| Color del tema | Uso | Sobre el fondo | Sobre superficie | Sobre campo |
| --- | --- | --- | --- | --- |
| `--fg-2` | texto secundario | 11,38 | 10,17 | 10,48 |
| `--fg-3` | etiquetas | 6,81 | 6,08 | 6,26 |
| `--danger` | borrar | 7,09 | 6,33 | 6,52 |
| `--line-strong` | «—» y bordes | 3,27 | 2,92 | 3,01 |

Los ocho colores de día también se usan como texto. Sobre el fondo, esa relación es además la del texto oscuro de los botones de ese color.

| Color de día | Sobre el fondo | Sobre una hoja (superficie) |
| --- | --- | --- |
| Amarillo | 10,26 | 9,17 |
| Verde | 8,63 | 7,71 |
| Turquesa | 7,90 | 7,06 |
| Naranja | 7,02 | 6,27 |
| Rosa | 5,58 | 4,98 |
| Azul | 5,35 | 4,78 |
| Rojo | 5,23 | 4,67 |
| Morado | 4,97 | 4,44 |

## Fricciones

**Grave:** se pierden datos o quedan mal, o la tarea no se puede hacer. **Media:** se puede hacer con rodeos o dudas. **Leve:** molestia. Hay 9 graves, 16 medias y 7 leves. Las líneas de «Origen» son del commit revisado.

| Id | Fricción | Usuario | Gravedad | Origen |
| --- | --- | --- | --- | --- |
| F01 | El aviso de instalar va primero y empuja «Empezar entreno» | nuevo | Media | `src/components/Home.jsx:97` |
| F02 | Nada dice que el plan es un ejemplo | nuevo | Media | `src/App.jsx:357` |
| F03 | No hay rutinas listas | nuevo | Media | `src/lib/plans.js:3` |
| F04 | «Nuevo plan» lo activa vacío | los dos | Leve | `src/App.jsx:159` |
| F05 | Se admite un ejercicio sin nombre | los dos | Leve | `src/lib/plan.js:42` |
| F06 | Un toque marca una serie vacía | nuevo | Grave | `src/App.jsx:439` |
| F07 | Una serie sin dato previo llega vacía | los dos | Media | `src/App.jsx:395` |
| F08 | Un entreno guardado no se puede corregir ni borrar | los dos | Grave | `src/lib/session.js:1` |
| F09 | Con el navegador en inglés, «62,5» se guarda como 625 | los dos | Grave | `src/components/SetTable.jsx:63` |
| F10 | Escribir sin borrar mete la cifra en medio | habitual | Media | `src/components/SetTable.jsx:61` |
| F11 | Cambiar el peso no pasa a las series que quedan | habitual | Media | `src/App.jsx:414` |
| F12 | Lo de la última vez se pierde de vista | habitual | Media | `src/components/Home.jsx:29` |
| F13 | La nota anterior sale como «Nota de hoy» y escondida | habitual | Media | `src/App.jsx:392` |
| F14 | Un peso con coma importado se lee mal | habitual | Leve | `src/lib/format.js:5` |
| F15 | «Descartar» borra el entreno sin preguntar | los dos | Grave | `src/App.jsx:379` |
| F16 | Un entreno retomado se guarda con la fecha de hoy | habitual | Grave | `src/App.jsx:449` |
| F17 | El descanso se pierde al recargar y solo pita | habitual | Media | `src/App.jsx:87` |
| F18 | Durante el entreno no se puede cambiar nada | habitual | Grave | `src/components/ExerciseMore.jsx:27` |
| F19 | Duplicar un plan quita «última vez» y progreso | habitual | Grave | `src/lib/plans.js:9` |
| F20 | Cambiar un ejercicio mezcla historiales o los esconde | habitual | Grave | `src/components/PlanExercise.jsx:59` |
| F21 | Progreso no responde de un vistazo si subes | habitual | Media | `src/components/Progress.jsx:9` |
| F22 | No hay botón de instalar y los pasos son genéricos | los dos | Media | `src/components/InstallHint.jsx:20` |
| F23 | Tras «Entendido» no hay forma de ver cómo instalar | los dos | Leve | `src/components/InstallHint.jsx:13` |
| F24 | Controles por debajo de 48 px y peso cortado junto a «PC» | los dos | Media | `src/styles.css:298` |
| F25 | Al cambiar de ejercicio se pierde el foco y no se anuncia | los dos | Media | `src/components/Workout.jsx:177` |
| F26 | Poco contraste en el «—» y en la subida en morado | los dos | Leve | `src/styles.css:289` |
| F27 | El tamaño de letra del navegador no hace nada | los dos | Leve | `src/styles.css:29` |
| F28 | Faltan zonas principales y hay nombres que no coinciden | los dos | Leve | `src/App.jsx:497` |
| F29 | Solo hay kilos | los dos | Media | `src/components/SetTable.jsx:37` |
| F30 | El botón Atrás sale de la app | los dos | Media | `src/App.jsx:82` |
| F31 | Una serie sin hacer vuelve como la última vez | los dos | Grave | `src/lib/session.js:14` |
| F32 | Desde una hora, el resumen corta el tiempo y el botón | los dos | Media | `src/styles.css:334` |

### F01. El aviso de instalar va primero y empuja «Empezar entreno»

**T1, nuevo. Media.** Antes del día que toca hay un bloque de unos 180 a 200 px de alto. A 320 × 640 el botón «Empezar entreno» queda fuera de la pantalla. Se pide instalar algo que aún no se ha probado.

Origen: `src/components/Home.jsx:97`, `src/styles.css:161`.

| Captura | En la imagen |
| --- | --- |
| ![F01: Hoy a 320 px con el aviso de instalar y sin el botón de empezar a la vista](capturas/f01-aviso-instalar-320.png) | La primera pantalla de un móvil estrecho acaba en el tercer ejercicio: no se ve ningún botón para entrenar. |

### F02. Nada dice que el plan es un ejemplo

**T1, nuevo. Media.** La app abre con «Full Body» y «Día 1» como si fueran de la persona. La única pista es la píldora de arriba. Quien llega desde Google no sabe si tiene que usar esa rutina, si puede cambiarla ni dónde.

Origen: `src/App.jsx:357`, `src/data/plan.js:36`, `src/components/Home.jsx:90`.

| Captura | En la imagen |
| --- | --- |
| ![F02: Hoy de un usuario nuevo con el plan Full Body y el Día 1](capturas/f02-plan-de-ejemplo-390.png) | Hoy, ya cerrado el aviso: ni «ejemplo», ni «elige tu rutina», ni explicación de qué son los días. |

### F03. No hay rutinas listas

**T2, nuevo. Media.** Solo está el ejemplo o crear un plan entero a mano: «Nuevo plan» abre uno vacío. Un día con tres ejercicios cuesta 15 toques y 42 teclas.

Origen: `src/components/Plans.jsx:74`, `src/lib/plans.js:3`, `src/lib/plan.js:42`.

| Captura | En la imagen |
| --- | --- |
| ![F03: editor de un plan nuevo sin días](capturas/f03-plan-nuevo-vacio-390.png) | El plan nuevo empieza sin días ni sugerencias, con la edición con IA ocupando más que el propio plan. |

### F04. «Nuevo plan» lo activa vacío

**T2 y T6, los dos. Leve.** El plan nuevo pasa a ser el activo antes de tener un día. Al volver a Hoy no hay nada que entrenar y hay que reactivar el anterior en Planes.

Origen: `src/App.jsx:159`.

| Captura | En la imagen |
| --- | --- |
| ![F04: Hoy sin días tras tocar Nuevo plan](capturas/f04-hoy-sin-dias-390.png) | Tras tocar «Nuevo plan» y volver, Hoy muestra «Plan 2» y «No tienes días en tu plan». |

### F05. Se admite un ejercicio sin nombre

**T2, los dos. Leve.** «Añadir ejercicio» lo crea antes de escribir nada. Si se vuelve atrás, en Hoy queda una fila con «3 ×» y el entreno sale sin título.

Origen: `src/lib/plan.js:42`, `src/App.jsx:206`, `src/components/SetTable.jsx:23`.

| Captura | En la imagen |
| --- | --- |
| ![F05: entreno de un ejercicio sin nombre, que solo muestra 3 por](capturas/f05-ejercicio-sin-nombre-390.png) | El entreno de un ejercicio vacío: sin nombre ni repeticiones objetivo, solo «3 ×». |

### F06. Un toque marca una serie vacía

**T3, nuevo. Grave.** El ✓ verde grande es lo que más invita a tocar. Con los campos vacíos marca la serie igual, arranca el descanso y, si era la última, salta al siguiente ejercicio. Se guarda como «— × —», la próxima vez sale vacía y no se puede quitar (F08).

Origen: `src/App.jsx:439`, `src/components/Workout.jsx:164`.

| Captura | En la imagen |
| --- | --- |
| ![F06: tres series marcadas, la tercera sin peso ni repeticiones](capturas/f06-serie-vacia-marcada-390.png) | La tercera serie aparece como hecha sin peso ni repeticiones. Ha bastado un toque. |

### F07. Una serie sin dato previo llega vacía

**T3 y T6, los dos. Media.** En el primer entreno, las series 2 y 3 no toman lo de la 1. Una serie que el plan acaba de ganar también llega vacía. Cada una cuesta 3 toques y 3 teclas.

Origen: `src/App.jsx:395`.

| Captura | En la imagen |
| --- | --- |
| ![F07: la serie 1 hecha con 60 por 8 y las series 2 y 3 vacías](capturas/f07-serie-2-vacia-390.png) | Recién marcada la serie 1 con 60 × 8, la 2 pide escribirlo todo otra vez. |

### F08. Un entreno guardado no se puede corregir ni borrar

**T3 y T7, los dos. Grave.** «Últimas sesiones» solo se lee y ningún sitio permite cambiar una serie o borrar un entreno. La única salida es exportar la copia, editar el archivo a mano e importarlo. Cualquier error (F06, F09, F10) se queda y vuelve como «última vez».

Origen: `src/lib/session.js:1`, `src/components/ProgressChart.jsx:118`.

| Captura | En la imagen |
| --- | --- |
| ![F08: Progreso con una sesión que incluye una serie vacía y sin forma de editarla](capturas/f08-entreno-sin-corregir-390.png) | La serie vacía ya está en el historial. La fila no se puede tocar. |

### F09. Con el navegador en inglés, «62,5» se guarda como 625

**T4, los dos. Grave.** En Chromium con la interfaz en inglés, el campo numérico descarta la coma: queda 625 y el resumen celebra «+562,5 kg». Con el navegador en español, las mismas teclas guardan 62.5 y el campo enseña «62,5». Con el navegador en inglés, además, el campo enseña «62.5» y el resto de la app «62,5». En teléfonos reales está sin comprobar: depende del navegador y del teclado.

Origen: `src/components/SetTable.jsx:63`.

| Captura | En la imagen |
| --- | --- |
| ![F09: resumen con 625 kg y una subida de 562,5 kg](capturas/f09-coma-625-390.png) | Se tecleó «62,5»; el resumen dice 625 kg y marca una subida de 562,5 kg. |

### F10. Escribir sin borrar mete la cifra en medio

**T4, habitual. Media.** Al tocar un campo con valor no se selecciona: el cursor cae donde se toca. En la prueba, teclear «9» sobre «62.5» dio «629.5». Hay que borrar cifra a cifra.

Origen: `src/components/SetTable.jsx:61`, `src/components/SetTable.jsx:82`.

| Captura | En la imagen |
| --- | --- |
| ![F10: el campo de peso muestra 629.5 tras teclear un 9](capturas/f10-cifra-en-medio-390.png) | Un toque y una tecla bastan para dejar 629.5 en la serie activa (navegador en inglés, de ahí el punto). |

### F11. Cambiar el peso no pasa a las series que quedan

**T4, habitual. Media.** Subir la serie 1 de 62,5 a 65 deja la 2 y la 3 en 62,5. Subir 2,5 kg en las tres series cuesta 6 toques y 18 teclas.

Origen: `src/App.jsx:414`.

| Captura | En la imagen |
| --- | --- |
| ![F11: la serie 1 con 65 y las series 2 y 3 con 62.5](capturas/f11-peso-no-se-lleva-390.png) | La serie 1 ya está con 65; las dos siguientes siguen con el peso anterior (navegador en inglés, de ahí el punto). |

### F12. Lo de la última vez se pierde de vista

**T4, habitual. Media.** Hoy enseña solo el peso de la serie 1, sin repeticiones. En el entreno, «la última vez» son los propios campos: al cambiarlos ya no se ve qué se hizo, salvo en ⋯ → «Ver progreso». La captura F11 lo muestra dentro del entreno.

Origen: `src/components/Home.jsx:29`, `src/App.jsx:395`.

| Captura | En la imagen |
| --- | --- |
| ![F12: Hoy con un único peso por ejercicio](capturas/f12-solo-el-primer-peso-390.png) | Un peso por ejercicio: no se sabe cuántas repeticiones salieron ni si las otras series pesaban lo mismo. |

### F13. La nota anterior sale como «Nota de hoy» y escondida

**T4, habitual. Media.** La nota de la última vez se copia al entreno nuevo. Solo la anuncia el botón ⋯ en blanco y, al abrirlo, se llama «Nota de hoy». Al guardar, queda otra vez como escrita hoy.

Origen: `src/App.jsx:392`, `src/components/ExerciseMore.jsx:23`.

| Captura | En la imagen |
| --- | --- |
| ![F13: hoja del press de banca con una nota antigua titulada Nota de hoy](capturas/f13-nota-de-hoy-390.png) | La nota es del lunes pasado; el título dice que es de hoy. |

### F14. Un peso con coma importado se lee mal

**T4, habitual. Leve.** Si una copia importada trae «62,5» como texto, Hoy y el resumen dicen «62 kg» y el campo sale vacío; según el código, Progreso sí lo lee como 62,5. La app no escribe comas: solo llegan en un archivo editado a mano o hecho con otra herramienta.

Origen: `src/lib/format.js:5`, `src/lib/schema.js:41`, `src/lib/progress.js:7`.

| Captura | En la imagen |
| --- | --- |
| ![F14: Hoy muestra 62 kg para una sentadilla guardada con 62,5](capturas/f14-coma-importada-390.png) | El archivo importado dice 62,5 en la sentadilla; Hoy dice 62 kg. |

### F15. «Descartar» borra el entreno sin preguntar

**T5, los dos. Grave.** Al volver con un entreno a medias, un toque en «Descartar» elimina todas las series marcadas, sin vuelta atrás. «Salir sin guardar», dentro del entreno, sí pide confirmación.

Origen: `src/App.jsx:361`, `src/App.jsx:379`.

| Captura | En la imagen |
| --- | --- |
| ![F15: hoja de entreno sin terminar con los botones Retomar y Descartar](capturas/f15-descartar-390.png) | No dice cuánto hay apuntado y «Descartar» actúa al primer toque. |

### F16. Un entreno retomado se guarda con la fecha de hoy

**T5, habitual. Grave.** Empezado ayer a las 19:00 y retomado hoy, se guarda con la fecha de hoy, que luego no se puede corregir (F08), y con un total de unas 15 horas.

Origen: `src/App.jsx:449`, `src/components/WorkoutSummary.jsx:30`.

| Captura | En la imagen |
| --- | --- |
| ![F16: resumen con la fecha de hoy y un tiempo total de casi quince horas](capturas/f16-retomado-otro-dia-390.png) | El resumen pone la fecha de hoy a un entreno de ayer, con casi quince horas de total. |

### F17. El descanso se pierde al recargar y solo pita

**T5, habitual. Media.** Tras recargar, el descanso vuelve a 00:00. Visto en el código: el aviso es un sonido y un cambio de color, sin vibración, y depende de un temporizador de la página, que un móvil puede frenar con la pantalla apagada (sin probar).

Origen: `src/App.jsx:87`, `src/lib/storage.js:162`, `src/components/Workout.jsx:23`.

| Captura | En la imagen |
| --- | --- |
| ![F17: entreno retomado con el descanso parado a cero](capturas/f17-descanso-perdido-390.png) | El total del entreno sigue contando, pero el descanso que estaba en marcha ha desaparecido. |

### F18. Durante el entreno no se puede cambiar nada

**T6, habitual. Grave.** No se puede añadir una serie, cambiar un ejercicio cuya máquina está ocupada ni abrir el plan. ⋯ solo ofrece nota y progreso, y la única salida sin terminar es «Salir sin guardar». Una serie de más o un ejercicio sustituido no se pueden apuntar.

Origen: `src/components/ExerciseMore.jsx:27`, `src/App.jsx:603`.

| Captura | En la imagen |
| --- | --- |
| ![F18: hoja del ejercicio con solo Añadir nota y Ver progreso](capturas/f18-sin-cambios-en-el-entreno-390.png) | Todo lo que se puede hacer con un ejercicio durante el entreno. |

### F19. Duplicar un plan quita «última vez» y progreso

**T6, habitual. Grave.** La copia tiene identificadores nuevos y la app busca el historial por plan e identificador. Al activarla, Hoy no muestra pesos, el entreno sale vacío y Progreso dice que no hay entrenos. Los datos siguen guardados, pero cada serie vuelve a costar 3 toques y 3 teclas.

Origen: `src/lib/plans.js:9`, `src/lib/session.js:22`, `src/lib/progress.js:12`.

| Captura | En la imagen |
| --- | --- |
| ![F19: Hoy con la copia del plan, sin pesos y con los días sin entrenos](capturas/f19-plan-duplicado-390.png) | La copia de un plan con ocho semanas de datos: ni un peso, y «sin entrenos» en cada día. |

### F20. Cambiar un ejercicio mezcla historiales o los esconde

**T6, habitual. Grave.** No hay «cambiar ejercicio». Si se renombra «Press de banca» a «Press con mancuernas», hereda sus 45 kg y su gráfica. Si se borra y se crea otro, el historial anterior deja de verse en Progreso.

Origen: `src/components/PlanExercise.jsx:59`, `src/App.jsx:212`.

| Captura | En la imagen |
| --- | --- |
| ![F20: gráfica de Press con mancuernas con los datos del press de banca](capturas/f20-historial-mezclado-390.png) | «Press con mancuernas», recién escrito, ya tiene dos meses de historial que son de otro ejercicio. |

### F21. Progreso no responde de un vistazo si subes

**T7, habitual. Media.** Abre siempre en el primer ejercicio y, cada vez que se abre la app, en volumen semanal. Un lunes por la mañana, la cifra grande es «Sin entrenos esta semana». Además, solo lista las tres últimas sesiones.

Origen: `src/components/Progress.jsx:9`, `src/App.jsx:89`, `src/components/ProgressChart.jsx:88`, `src/lib/progress.js:105`.

| Captura | En la imagen |
| --- | --- |
| ![F21: Progreso un lunes con el texto Sin entrenos esta semana](capturas/f21-progreso-un-lunes-390.png) | La respuesta está en la lista de abajo, no en la cifra destacada ni en la medida elegida. |

### F22. No hay botón de instalar y los pasos son genéricos

**T8, los dos. Media.** Chrome avisa de que la app se puede instalar y la app no lo recoge. El mismo texto, con pasos de iPhone y de Android, sale en cualquier aparato, escritorio incluido.

Origen: `src/components/InstallHint.jsx:20`, `src/main.jsx:12`.

| Captura | En la imagen |
| --- | --- |
| ![F22: Hoy en escritorio con instrucciones de instalación para iPhone y Android](capturas/f22-instalar-en-escritorio-1440.png) | En un ordenador (recorte de la columna de la app) se explica cómo instalarla en un iPhone o en un Android, y nada sobre el propio ordenador. |

### F23. Tras «Entendido» no hay forma de ver cómo instalar

**T8, los dos. Leve.** El aviso no vuelve y la app no tiene ninguna otra entrada; solo la portada lo explica.

Origen: `src/components/InstallHint.jsx:13`, `src/lib/storage.js:188`.

| Captura | En la imagen |
| --- | --- |
| ![F23: pantalla Planes entera sin ninguna mención a instalar](capturas/f23-sin-instrucciones-390.png) | Planes y «Tus datos», donde cabría buscarlo, tras cerrar el aviso. |

### F24. Controles por debajo de 48 px y peso cortado junto a «PC»

**T9, los dos. Media.** En el entreno, cerrar, reiniciar el descanso, «Terminar», ⋯ y «1 de 5» miden 44 px de alto, y «PC», junto al peso, 40 px de ancho. Además, «PC» le quita sitio al peso: en la serie activa de un ejercicio con peso corporal, el campo mide 72 px a 390 y «102.5» pide 89, así que se corta; a 320 mide 37 y se corta hasta «62.5». También sin «PC», a 320, «102.5» pide 89 px y hay 83. Fuera del entreno: el interruptor de peso corporal (52 × 32), el número de series del editor (41 de alto) y los enlaces de la cabecera de la portada (24 de alto).

Origen: `src/styles.css:128`, `src/styles.css:298`, `src/styles.css:321`, `src/landing/landing.css:74`.

| Captura | En la imagen |
| --- | --- |
| ![F24: campo de peso con 102.5 cortado junto al botón PC](capturas/f24-boton-pc-390.png) | De «102.5» no se ve el último número: «PC» ocupa parte del campo y es el control más estrecho. |

### F25. Al cambiar de ejercicio se pierde el foco y no se anuncia

**T9, los dos. Media.** Al marcar la última serie, la pantalla pasa al siguiente ejercicio, el foco se queda en el documento y nada le dice a un lector de pantalla qué toca. Lo mismo ocurre al pulsar «Empezar entreno».

Origen: `src/components/Workout.jsx:177`, `src/components/Workout.jsx:155`.

| Captura | En la imagen |
| --- | --- |
| ![F25: siguiente ejercicio en escritorio sin ningún control enfocado](capturas/f25-foco-perdido-1440.png) | Con teclado en un ordenador (recorte de la columna): tras la tercera sentadilla aparece el press de banca sin ningún control enfocado. |

### F26. Poco contraste en el «—» y en la subida en morado

**T9, los dos. Leve.** El «—» usa el color de los bordes: 2,92:1 en la serie activa, por debajo del 3:1 que se pide al texto grande, y es todo lo que enseña un primer entreno. En un día morado, además, la línea «▲ 6 % que la semana pasada» de ⋯ → «Ver progreso» queda en 4,44:1, por debajo del 4,5:1 del texto. Con luz fuerte está sin probar.

Origen: `src/styles.css:289`, `src/styles.css:12`, `src/styles.css:457`, `src/lib/plan.js:3`.

| Captura | En la imagen |
| --- | --- |
| ![F26: tabla de series vacía con guiones grises tenues](capturas/f26-guion-poco-contraste-390.png) | Los guiones de la serie activa son lo más tenue de la pantalla. |
| ![F26: hoja de progreso de un día morado con la subida en texto morado](capturas/f26-subida-en-morado-390.png) | La subida, en morado sobre la hoja, es el texto de color que no llega a AA. |

### F27. El tamaño de letra del navegador no hace nada

**T9, los dos. Leve.** Todos los tamaños están en px: con la letra del navegador al doble, no cambia nada. Al forzar el doble de tamaño en cada texto (una simulación, no una función del navegador), la cabecera del entreno se solapa.

Origen: `src/styles.css:29`.

| Captura | En la imagen |
| --- | --- |
| ![F27: Progreso con la letra del navegador al doble, igual que siempre](capturas/f27-letra-no-cambia-390.png) | Pantalla tomada con la letra del navegador en 32 px en vez de 16: se ve como siempre. |

### F28. Faltan zonas principales y hay nombres que no coinciden

**T9, los dos. Leve.** Según axe, Hoy, Planes, los editores y Progreso no tienen zona principal (`main`) y Progreso salta un nivel de título. El botón «PC» se llama «Serie 1: usar peso corporal» y las filas del editor «Editar Sentadilla»: el nombre no contiene el texto visible, y quien maneja el móvil con la voz no acierta.

Origen: `src/App.jsx:497`, `src/components/SetTable.jsx:75`, `src/components/PlanDay.jsx:29`, `src/components/ProgressChart.jsx:117`.

| Captura | En la imagen |
| --- | --- |
| ![F28: editor de un día con sus filas de ejercicios](capturas/f28-nombres-y-regiones-390.png) | Cada fila muestra número, nombre y series, pero se anuncia solo como «Editar» más el nombre. |

### F29. Solo hay kilos

**T4, los dos. Media.** «kg» y «peso en kilos» están escritos en la app, en el progreso y en la exportación. Quien entrena en libras no puede usarla bien, y es imprescindible para la versión en inglés.

Origen: `src/components/SetTable.jsx:37`, `src/components/SetTable.jsx:66`, `src/lib/format.js:6`, `src/lib/history.js:31`, `src/lib/progress.js:18`.

| Captura | En la imagen |
| --- | --- |
| ![F29: entreno con la columna de peso rotulada en kilos](capturas/f29-solo-kilos-390.png) | La columna dice «kg» y no hay ningún ajuste para cambiarlo. |

### F30. El botón Atrás sale de la app

**T5 y T6, los dos. Media.** La app no usa el historial del navegador: el botón o el gesto Atrás sale de la app, a la portada si se llegó desde ella, tanto en mitad de un entreno como dentro del editor de un plan. Al volver aparece «Tienes un entreno sin terminar», donde «Descartar» borra al primer toque (F15). Sin probar en la app instalada ni en iOS.

Origen: `src/App.jsx:82`.

| Captura | En la imagen |
| --- | --- |
| ![F30: portada de la app tras pulsar Atrás durante un entreno](capturas/f30-atras-sale-de-la-app-390.png) | Un solo Atrás durante el entreno deja a la persona en la portada. |

### F31. Una serie sin hacer vuelve como la última vez

**T4 y T5, los dos. Grave.** Las series escritas pero sin marcar rellenan el siguiente entreno igual que las hechas: con la serie 1 hecha (60 × 8) y la 2 escrita sin marcar (99 × 9), al repetir el día la 2 llega con 99 × 9. Hoy también enseña el peso de la serie 1 aunque no se hiciera. En un entreno cortado, lo que no se levantó pasa por la última vez y se marca con un toque.

Origen: `src/lib/session.js:14`, `src/App.jsx:391`, `src/components/Home.jsx:29`.

| Captura | En la imagen |
| --- | --- |
| ![F31: entreno repetido con la serie 2 rellena con 99 por 9](capturas/f31-serie-sin-hacer-vuelve-390.png) | Al repetir el día, la serie 2 trae 99 × 9, que nunca se hizo. |

### F32. Desde una hora, el resumen corta el tiempo y el botón

**T4 y T9, los dos. Media.** Con una hora o más, el tiempo no cabe en su tarjeta. A 320 y 360 px de ancho la página se ensancha, el tiempo se corta y «Guardar entreno» puede quedar en parte fuera de la pantalla: a 320 × 640 asoman 14 de sus 60 px, a 360 × 740 faltan 7 y a 360 × 800 se ve entero. A 390 px el tiempo se sale de la tarjeta. A 320, «15/15» tampoco cabe en la suya. Arrastrando se llega al botón.

Origen: `src/styles.css:334`, `src/styles.css:332`, `src/components/WorkoutSummary.jsx:65`.

| Captura | En la imagen |
| --- | --- |
| ![F32: resumen a 320 px con el tiempo cortado y el botón de guardar asomando](capturas/f32-resumen-de-una-hora-320.png) | Un entreno de 1 h 5 min a 320 px: el tiempo cortado y el botón de guardar casi fuera. |

## Toques por serie

### Método

- Un **toque** es una pulsación sobre la app (`pointerdown`); una **tecla**, una pulsación del teclado del teléfono, borrar incluido. Son dos números distintos y no se suman.
- Se cuenta desde que la serie está lista para apuntarse hasta que queda marcada, incluido el toque para llegar a ella. Empezar y terminar van aparte.
- **Hoy:** medido con un registro automático en el móvil simulado. Se escribe 60 × 8; para cambiar un valor se borra entero y se escribe el nuevo, sin contar la tecla que lleva el cursor al final.
- **Propuesta:** contado sobre los bocetos y las reglas de la propuesta, sin construir.
- El teclado real del teléfono no se puede medir.

### Resultado

| | Escenario | Hoy: toques / teclas | Propuesta: toques / teclas |
| --- | --- | --- | --- |
| A | Repetir una serie ya rellena | 1 / 0 | 1 / 0 |
| B | Repetir un entreno de 15 series (más 3 toques por entreno para empezar, terminar y guardar) | 15 / 0 (1 por serie) | 15 / 0 (1 por serie) |
| C | Primera serie de un ejercicio nuevo | 3 / 3 | 3 / 3 |
| D | Sus series 2 y 3, juntas | 6 / 6 | 2 / 0 |
| E | Subir 2,5 kg en las 3 series | 6 / 18 | 4 / 4 |
| F | Una repetición menos en una serie | 2 / 2 | 2 / 1 |
| G | Serie con peso corporal, primera vez | 3 / 1 | 3 / 1 |
| G | Serie con peso corporal, repetida | 1 / 0 | 1 / 0 |
| H | Ronda de superserie ya rellena | 2 / 0 | 2 / 0 |
| H | Primera ronda de una superserie nueva | 6 / 6 | 6 / 6 |
| H | Segunda ronda de esa superserie | 6 / 6 | 2 / 0 |
| I | El mismo ejercicio tras duplicar el plan, 3 series | 9 / 9 | 3 / 0 |
| J | Una serie que el plan acaba de ganar | 3 / 3 | 1 / 0 |
| K | Desmarcar un error en mitad de un ejercicio | 1 / 0 | 1 / 0 |
| K | Desmarcar cuando la app ya ha saltado de ejercicio | 2 / 0 | 2 / 0 |
| L | Corregir de «625» a «62,5» el peso de una serie ya marcada | 1 / 7 | 1 / 4 |

Pasos contados en la propuesta:

- **C:** tocar el peso (o el ✓, que lleva a él), «60», tocar reps, «8» y ✓.
- **D:** cada serie toma 60 × 8 al marcar la anterior: dos toques en ✓.
- **E:** tocar el peso, que queda seleccionado, «62,5» y ✓; las otras dos cambian solas: dos toques en ✓.
- **F:** tocar reps, que quedan seleccionadas, «7» y ✓.
- **I:** el relleno se encuentra por el nombre: tres toques en ✓.
- **J:** la serie nueva copia la anterior: un toque en ✓.
- **L:** tocar el peso, que queda seleccionado, y escribir «62,5»; las pendientes que habían copiado el error se corrigen al salir del campo.

### Lectura

- Repetir una serie rellena **ya cuesta 1 toque** (A y B): ahí no hay nada que ganar.
- Lo que pide la fase, que repetir la de la última vez cueste un toque, hoy no se cumple tras duplicar un plan (I).
- La mejora está en D, E (14 teclas menos), I, J y las rondas 2 y 3 de una superserie nueva. En F se ahorra una tecla y en L, tres.
- **C no mejora en número.** Cambia que el ✓ deja de poder guardar una serie vacía.
- El primer entreno entero de 15 series (5 ejercicios de 3, escribiendo 60 × 8) pasa de 45 toques y 45 teclas a 25 toques y 15 teclas.

## Propuesta

### Apuntar una serie

- **Decisión propuesta:**
  - a) Una serie rellena sigue costando 1 toque.
  - b) Una serie sin dato propio copia la anterior: al empezar, si la anterior viene de la última vez; si no, al marcar la anterior.
  - c) Al marcar una serie con otro peso, las pendientes que tenían su peso anterior cambian solas. El anterior es el que la serie traía o con el que se marcó la última vez. Corregir el peso de una serie ya marcada hace lo mismo al salir del campo. Desmarcar solo quita la marca.
  - d) Al tocar un campo se selecciona su contenido.
  - e) Bajo el nombre, una línea fija «Última vez: 60 kg × 8 · 8 · 8» y la última nota escrita, con la fecha del primer entreno que la tiene (hoy la app la copia en cada uno). La primera vez, la línea dice «Primera vez con este ejercicio». La nota de hoy empieza vacía (boceto 04). En una superserie, la línea sale solo en el ejercicio al que le toca, sin pasar de un renglón (si no cabe, acaba en «…»), y la nota queda en ⋯, que se ve marcado cuando hay una nota, anterior o de hoy, y lo dice en su nombre (boceto 17). El ejercicio al que no le toca guarda el sitio de la línea y, si lo admite, el del botón «Peso corporal», para que las filas no se muevan bajo el dedo (si los dos lo admiten, la superserie ya no cabe entera a 390 × 844).
  - f) El ✓ no marca una serie sin repeticiones, ni una sin peso salvo que así se hiciera la última vez: esa, y las que la copian (b), siguen costando 1 toque. Cuando no marca, lleva al primer campo que falta y lo dice encima de la tabla, en el sitio de la línea «Última vez», también al lector de pantalla; mientras falte algo, el ✓ se ve apagado, sin relleno (boceto 05). La primera vez, un ejercicio sin carga se apunta con «Peso corporal» donde el plan lo admite; donde no, se activa en el plan o se escribe 0.
  - g) Si no hay historial de un ejercicio en el plan, se usa el del ejercicio con el mismo nombre en cualquier plan, sin distinguir mayúsculas ni espacios sobrantes. Progreso sigue la misma regla.
  - h) Sin botones de más y menos en la tabla.
  - i) Añadida por lo visto en el recorrido: el peso acepta coma o punto, se muestra con el separador del idioma y las comas importadas se leen bien.
  - j) La última vez son solo series hechas y con repeticiones, en el relleno, en Hoy y en la línea «Última vez»: sale del último entreno con alguna serie así de ese ejercicio. Una serie sin hacer, o marcada sin repeticiones (F06), cuenta como sin dato (b); si es la primera, copia la siguiente que sí cuente.
- **Por qué:** F06, F07, F09 a F14, F19 y F31.
- **Qué cuesta:** mediano. (g) funciona sin cambiar los datos mientras el ejercicio siga en algún plan; para que sobreviva a borrarlo hace falta guardar el nombre en cada entreno (formato 3, abajo). (i) cambia el campo numérico por uno de texto con teclado decimal y guarda siempre con punto. Con (e) cambia lo que el README dice de las notas. Con (f), estrenar sin carga un ejercicio que no admite «Peso corporal» pide un toque y una tecla más que hoy (el 0); al construirlo hay que comprobar con un teclado real que el aviso se ve también en las series de abajo.
- **Qué se queda fuera:** los botones de más y menos (quitan sitio a los campos y al ✓, y con (c) y (d) subir peso ya cuesta 4 teclas) y subir pesos automáticamente. Con (g), dos ejercicios distintos con el mismo nombre comparten relleno; la línea «Última vez» lo deja a la vista.

### Primera vez y elegir rutina

- **Decisión propuesta:**
  - Una sola pantalla: una línea que dice para qué sirve la app, «¿Cuántos días entrenas?», de 2 a 6 (llega marcado el 3), tres rutinas listas con «Usar esta rutina» en un toque y, debajo, «Crear la mía» y «Tengo una copia» (bocetos 01 a 03; el 01 enseña el 4 elegido).
  - Los días solo deciden cuál se recomienda y sale primero: Full Body para 2 o 3, Torso-Pierna para 4 y Push-Pull-Legs para 5 o 6. Los entrenos rotan en orden, así que cualquier rutina sirve para cualquier frecuencia.
  - Se abre sola únicamente sin planes guardados, sin entrenos **y** sin un entreno a medias, que se sigue buscando en Full Body. Quien usa el plan por defecto sigue como hasta ahora.
  - «Nuevo plan», en Planes, abre esta misma pantalla con «← Planes» arriba y sin la línea de entrada ni «Tengo una copia»: las rutinas quedan siempre a mano. Desde ahí, «Usar esta rutina» la añade y la activa; el plan que había se queda en Planes.
  - Full Body es el plan actual, con sus mismos identificadores. Todas las rutinas los tienen fijos, para que la fase 5 enlace con «Usar esta rutina»; si ya está añadida, se activa.
  - «Crear la mía» no guarda ni activa nada hasta que el plan tiene un ejercicio con nombre: si se abandona antes, se vuelve a donde se estaba. Desde Planes, el plan nuevo no se activa solo. Un ejercicio sin nombre se descarta al salir.
  - En Safari de iPhone, la primera vez, la pantalla lleva además un aviso para instalar (boceto 13).
- **Por qué:** F02 a F05. Quien llega desde Google elige y entrena.
- **Qué cuesta:** mediano, sin cambiar el formato de los datos. Quien llega nuevo da un toque más que hoy antes de entrenar: «Usar esta rutina» y «Empezar entreno», cuando hoy basta el segundo. Los ejercicios de Torso-Pierna y Push-Pull-Legs están por escribir; el boceto 02 es un ejemplo.
- **Qué se queda fuera:** preguntas de nivel u objetivo y un catálogo largo de rutinas, que va en las páginas de la fase 5.

### Cambios durante el entreno

- **Decisión propuesta:**
  - En ⋯, «Añadir serie» y «Cambiar ejercicio», con un selector «Solo hoy / También en el plan», en «Solo hoy» por defecto (boceto 06).
  - «Cambiar ejercicio» tiene arriba un campo «Buscar o escribir un nombre»: al escribir filtra la lista y, si el nombre no está, la primera fila permite usarlo como nuevo. Debajo salen los ejercicios de tus planes que no están en el entreno, primero los del plan activo, en su orden (tras un cambio, antes que ellos, el que se acaba de quitar), y cada fila actúa al tocarla (boceto 15). El que entra toma las series y repeticiones del que sale y se rellena por su nombre (g). Las series ya marcadas se quedan con el anterior y el nuevo hace las que faltan.
  - Para deshacer: mientras la serie añadida esté sin marcar, ⋯ ofrece «Quitar la serie añadida»; un cambio se deshace con «Cambiar ejercicio», donde el anterior sale el primero.
  - En el editor del plan, «Cambiar ejercicio» crea uno distinto con su propio historial. Renombrar lo conserva, para corregir erratas, y el editor lo dice.
  - No se añade «Saltar»: las flechas y «1 de 5» ya pasan de largo sin marcar nada.
- **Por qué:** F18 y F20.
- **Qué cuesta:** grande. El entreno deja de ser una copia fija del plan. El entreno a medias tiene que guardar también sus ejercicios y series (hoy guarda el día y al retomarlo lo reconstruye desde el plan: `src/lib/storage.js:162`, `src/App.jsx:360`) y «Solo hoy» necesita el nombre del ejercicio en el entreno guardado (formato 3).
- **Qué se queda fuera:** editar el plan entero dentro del entreno y reordenarlo allí.

### No perder datos ni arrastrar errores

- **Decisión propuesta:**
  - En Progreso, tocar un entreno abre las series de ese ejercicio para corregirlas; desmarcar una la quita del historial y ✕ cierra sin guardar. Aparte, un enlace borra el entreno entero y dice cuánto es («5 ejercicios, 15 series») (boceto 12). La lista pasa de 3 a 10 entrenos.
  - «Descartar» pide confirmación y dice cuántas series se pierden. Esta confirmación y la de borrar usan la hoja que ya existe.
  - El entreno se guarda con la fecha en que empezó; si han pasado más de 6 horas, el resumen no muestra el tiempo total.
  - El botón Atrás cierra la hoja abierta o sube un nivel; en el entreno hace la misma pregunta que ✕, con «Seguir entrenando» destacado. Sin probar en la app instalada ni en iOS.
- **Por qué:** F08, F15, F16 y F30.
- **Qué cuesta:** pequeño o mediano, sin cambiar el formato. Atrás obliga a usar el historial del navegador.
- **Qué se queda fuera:** crear entrenos pasados a mano, cambiar fechas y una papelera.

### Qué entra y qué no

| Función | Decisión propuesta | Por qué | Qué cuesta |
| --- | --- | --- | --- |
| Temporizador de descanso | Sigue como está, con vibración donde exista y sin perderse al recargar. Sin pantalla de ajustes | Arranca solo y funciona; falla en F17 | Pequeño. Safari en iPhone no permite vibrar (sin probar aquí) |
| Calculadora de discos | Fuera de la app; página propia en la fase 5 | No ayuda a apuntar y como página atrae búsquedas | Nada en la app |
| 1RM | Fuera por ahora; la calculadora va en la fase 5. Si se pide, como mucho una tercera «Medida» en Progreso | Es una estimación y añade jerga; «Peso máx.» ya responde | Nada ahora |
| Récords | Entra: una etiqueta «Récord» en el resumen y en Progreso, sin avisos (bocetos 16 y 09) | Anima sin añadir pantallas | Pequeño: se calcula del historial |
| kg y lb | Entra (bocetos 10 y 11) | Imprescindible para el inglés (F29) | Mediano, con formato 3 |

Un récord es más peso que nunca en ese ejercicio, en series hechas y con repeticiones; con peso corporal, más repeticiones. La primera vez no cuenta.

**Qué se queda fuera:** la calculadora de discos y el 1RM dentro de la app, los ajustes del descanso y los avisos de récords.

### Unidades kg y lb

- **Decisión propuesta:** un selector en Planes → «Tus datos», en kg por defecto y, cuando haya inglés, según el idioma. Cada entreno guarda su unidad, así que lo antiguo sigue siendo kg. Las etiquetas y lo que lee el lector de pantalla siguen la unidad elegida. Al cambiar, **convertir al mostrar**. Un valor convertido que se marca sin tocarlo se guarda sin redondear (62,5 kg quedan en 137,789 lb): el redondeo es solo para enseñarlo, y récords y subidas ignoran diferencias de menos de 0,1 kg, así que repetir no inventa un récord.
- **Por qué:** nadie ve cambiar el significado de lo que ya apuntó.

| | Convertir al mostrar (recomendada) | Cambiar solo la etiqueta |
| --- | --- | --- |
| Quien pasa a lb ve sus 62,5 kg como | 137,8 lb | 62,5 lb, que es falso |
| Datos guardados | No se reescriben | No se reescriben |
| Coste | Mediano: entreno, Hoy, resumen, progreso, récords y exportaciones | Pequeño |
| Pega | Salen decimales poco redondos | Solo vale si nunca se cambia |

- **Qué cuesta:** `CURRENT_VERSION` pasa a 3 con una migración, `migrate2to3`, que marca cada entreno guardado con `unit: "kg"` y apunta los nombres de los ejercicios que aún existan; récords y subidas comparan con ese margen. La preferencia viaja en la copia y el entreno a medias guarda su unidad. Una app antigua que lea esos datos pide actualizar, como ya hace hoy.
- **Qué se queda fuera:** una unidad distinta por ejercicio y discos o barras por defecto.

### Progreso

- **Decisión propuesta:** abre en «Peso máx.» («Mejor serie» con peso corporal) y en el último ejercicio mirado. La cifra grande es siempre la del último entreno (su peso máximo o su volumen, según la medida), comparada con el anterior, con «Récord» si toca. «Semana» y «Mes» solo cambian la gráfica y los selectores siguen en su orden. Debajo, «Últimas sesiones» (boceto 09).
- **Por qué:** F21.
- **Qué cuesta:** pequeño.
- **Qué se queda fuera:** más gráficas y comparar ejercicios.

### Instalar en el móvil

- **Decisión propuesta:**
  - Recoger `beforeinstallprompt` antes de que se monte React y quitar el aviso de arriba de Hoy.
  - En Android y en Chrome de escritorio, ofrecerlo tras guardar un entreno, nunca antes del primero: el resumen pasa a «Entreno guardado», con la oferta encima de la lista, si la app no está instalada ni se ha dicho «Ahora no» (boceto 07). «Instalar la app» abre el diálogo del navegador; se acepte o se cancele, la app va a Hoy y no vuelve a ofrecerlo sola. «Ahora no» hace lo mismo. Cuando no hay oferta, «Guardar entreno» va a Hoy como ahora.
  - En iPhone, con Safari y sin instalar, en tres puntos:
    1. Antes de que haya datos, en la pantalla de primera vez y bajo la rutina recomendada, un aviso: «Antes de empezar, añade gymdiary a tu pantalla de inicio: lo que apuntes en Safari puede no pasar a la app», con «Cómo», que abre los dos pasos dibujados (bocetos 13 y 08). No bloquea, no pide respuesta y no sale en otros aparatos.
    2. Tras guardar un entreno en Safari, nunca antes del primero, la misma oferta, que abre tres pasos: «Exportar copia» y guardarla en Archivos (el paso queda marcado como hecho); «Compartir → Añadir a pantalla de inicio»; y, ya en la app instalada, «Tengo una copia» y elegirla en Archivos (boceto 14).
    3. Si una prueba en un iPhone real demuestra que los datos se comparten, los puntos 1 y 2 se quitan y el iPhone sigue el momento de Android, con los dos pasos del boceto 08.
  - Los dibujos de los bocetos 08 y 14 son orientativos. La guía actual de Apple, leída en parte, cambia el camino hasta «Compartir» según la disposición de las pestañas, pide desplazar la lista y nombra una opción «Open as Web App». Se ajustan al probar en un iPhone.
  - En los demás navegadores, nada.
  - Una entrada fija «Instalar la app» en Planes → «Tus datos», donde se pueda (boceto 10). En iPhone abre los tres pasos si ya hay planes guardados o entrenos y los dos si no.
  - Quien ya pulsó «Entendido» en el aviso de hoy no vuelve a recibir la pregunta; le queda la entrada de Planes.
  - Pulido: capturas en el manifiesto y pantalla de arranque en iOS. El icono adaptable ya está; la marca es de la fase 1.
- **Lo que se sabe del iPhone:** hay indicios, sin confirmar, de que la app añadida a la pantalla de inicio guarda sus datos aparte de Safari.
  - En el [error 181849 de WebKit](https://bugs.webkit.org/show_bug.cgi?id=181849), abierto el 19 de enero de 2018 y en estado «NEW», quien lo abrió guarda un valor en Safari y la app instalada no lo encuentra. Un comentario del 1 de febrero de 2022, sin afiliación indicada, dice: «The current behavior (on Apple platforms) is by design. Home Screen apps are created as isolated entities without shared state with the browser». Quien abrió el error lo puso en duda al día siguiente.
  - El [blog de WebKit del 24 de marzo de 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) dice: «Web applications added to the home screen are not part of Safari and thus have their own counter of days of use». Habla del contador de días de uso, no de los datos.
  - Límites: leídas el 29 de noviembre de 2026, ninguna de las dos habla de las versiones actuales de iOS ni de si los datos se copian al instalar. Aquí no se ha probado y **hay que probarlo en un iPhone antes de construir**.
  - El aviso de hoy llega antes de que haya datos, así que en iPhone cae sin querer en el momento seguro: quitarlo (F01) sin el aviso del punto 1 añadiría el riesgo.
  - No ofrecerlo tampoco sirve: según el README, Safari puede borrar los datos de las webs que no se abren en un tiempo, y las apps instaladas se libran.
  - El punto 1 se aparta de lo que dice la fase 2 en `PENDIENTES.md` («tras el primer entreno, no nada más llegar»); por eso es la decisión 19.
- **Por qué:** F01, F22 y F23, y que quien instale en un iPhone cuando ya tiene planes o entrenos en Safari puede encontrar la app vacía.
- **Qué cuesta:** pequeño: exportar e importar ya existen. Sin cambiar el formato.
- **Qué se queda fuera:** tiendas de aplicaciones y notificaciones.

### Accesibilidad y móvil

- **Decisión propuesta:**
  - Controles de 48 px en el entreno y en sus hojas; fuera de ellos, 44 px como mínimo.
  - «PC» sale de la celda y el peso recupera su sitio: donde el plan lo admite, un botón «Peso corporal» encima de la tabla lo pone o lo quita en la serie activa; en una superserie, encima de la tabla del ejercicio al que le toca (boceto 05). A 320 px la cifra activa baja a 34 px.
  - El «—» pasa a `--fg-3` (de 2,92:1 a 6,08:1 en la serie activa), `--line-strong` de `#5f636d` a `#6f737d` (de 3,27:1 a 4,14:1 sobre el fondo y de 2,92:1 a 3,70:1 sobre superficie) y la subida, en las hojas, se escribe en `--fg-2` (10,17:1): el ▲ ya dice que sube. Los bocetos solo enseñan el primer cambio.
  - En el resumen, el tiempo y las series usan una cifra más pequeña cuando no caben: con una hora o más y en móviles estrechos (boceto 16).
  - Ningún texto de la app por debajo de 14 px (hoy las etiquetas miden 13).
  - Para el lector de pantalla: el nombre de cada campo dice la unidad, los botones incluyen su texto visible, el foco va al ✓ de la serie siguiente (no a un campo, para no abrir el teclado) y se anuncia el ejercicio nuevo, y todas las pantallas tienen `main` y títulos en orden.
  - Tamaños de letra en `rem`, al rehacer la base en la fase 3.
- **Por qué:** F24 a F28 y F32.
- **Qué cuesta:** pequeño.
- **Qué se queda fuera:** un tema claro o de alto contraste: con los cambios de arriba el texto cumple AA. Revisarlo tras probar en un gimnasio.

## Bocetos

Son páginas fijas en `bocetos/`, a 390 px, con los estilos y las tipografías de la app, su aspecto actual y el nombre que tenía entonces la app. Se abren como archivo después de `npm ci`. Enlazan `src/styles.css`, que cambiará en la fase 3: la imagen es la referencia aprobada. Los datos son inventados.

| 01. Primera vez | 02. Una rutina |
| --- | --- |
| ![Boceto 01: para qué sirve la app, cuántos días entrenas y tres rutinas](bocetos/01-primera-vez.png) | ![Boceto 02: los entrenos de Torso-Pierna con el botón Usar esta rutina](bocetos/02-rutina.png) |
| Los días deciden la recomendada; un toque la usa. [Página](bocetos/01-primera-vez.html) | Los cuatro entrenos seguidos, con el botón siempre a la vista. [Página](bocetos/02-rutina.html) |

| 03. Hoy, recién elegida | 04. Entreno |
| --- | --- |
| ![Boceto 03: Hoy con la rutina elegida y una línea sobre el primer entreno](bocetos/03-hoy-nuevo.png) | ![Boceto 04: entreno con la línea Última vez y el peso nuevo en las tres series](bocetos/04-entreno.png) |
| Sin aviso arriba y con lo que pasará la primera vez. [Página](bocetos/03-hoy-nuevo.html) | «Última vez» y nota siempre a la vista; el peso subido pasa a las demás. [Página](bocetos/04-entreno.html) |

| 05. Primera serie | 06. Cambios durante el entreno |
| --- | --- |
| ![Boceto 05: primera serie vacía de unas dominadas, con lo que falta y el botón Peso corporal encima de la tabla y el ✓ apagado](bocetos/05-entreno-primera-serie.png) | ![Boceto 06: hoja con añadir serie y cambiar ejercicio](bocetos/06-entreno-cambios.png) |
| Tras tocar el ✓ vacío: el foco en el peso y, encima de la tabla, lo que falta. [Página](bocetos/05-entreno-primera-serie.html) | Se elige si vale solo hoy o también en el plan. [Página](bocetos/06-entreno-cambios.html) |

| 07. Primer entreno guardado | 08. Instalar en iPhone |
| --- | --- |
| ![Boceto 07: primer entreno guardado con la oferta de instalar encima de la lista](bocetos/07-resumen.png) | ![Boceto 08: los dos pasos dibujados para añadir la app en iPhone](bocetos/08-instalar-iphone.png) |
| La oferta se ve sin desplazar; un primer entreno no tiene récords. [Página](bocetos/07-resumen.html) | Compartir y añadir a la pantalla de inicio, cuando aún no hay datos. [Página](bocetos/08-instalar-iphone.html) |

| 09. Progreso | 10. Unidades |
| --- | --- |
| ![Boceto 09: progreso con el peso máximo de la última vez, la etiqueta Récord y las últimas sesiones](bocetos/09-progreso.png) | ![Boceto 10: selector kg o lb y botón de instalar en Tus datos](bocetos/10-unidades.png) |
| Responde de un vistazo; cada sesión se puede tocar y la lista sigue al desplazar. [Página](bocetos/09-progreso.html) | Un selector y la entrada fija para instalar; el resto de «Tus datos», como ahora. [Página](bocetos/10-unidades.html) |

| 11. Entreno en libras | 12. Corregir un entreno |
| --- | --- |
| ![Boceto 11: entreno en libras con los kilos guardados convertidos](bocetos/11-entreno-lb.png) | ![Boceto 12: hoja para corregir las series de un entreno, con el borrado aparte](bocetos/12-corregir-entreno.png) |
| Los 62,5 kg guardados se ven como 137,8 lb; hoy se apunta 140. [Página](bocetos/11-entreno-lb.html) | Desmarcar quita una serie; borrar el entreno entero va aparte. [Página](bocetos/12-corregir-entreno.html) |

| 13. Primera vez en iPhone | 14. Instalar en iPhone con datos |
| --- | --- |
| ![Boceto 13: la pantalla de primera vez con un aviso para añadir la app en iPhone](bocetos/13-primera-vez-iphone.png) | ![Boceto 14: tres pasos para exportar la copia, instalar la app e importarla](bocetos/14-instalar-iphone-con-datos.png) |
| Bajo la recomendada, un aviso que no bloquea. [Página](bocetos/13-primera-vez-iphone.html) | Con planes o entrenos en Safari: copiar, instalar e importar. [Página](bocetos/14-instalar-iphone-con-datos.html) |

| 15. Cambiar ejercicio | 16. Resumen con récord |
| --- | --- |
| ![Boceto 15: hoja con un campo para buscar o escribir un nombre y debajo los ejercicios de tus planes](bocetos/15-cambiar-ejercicio.png) | ![Boceto 16: resumen antes de guardar con la etiqueta Récord y un total de más de una hora](bocetos/16-resumen-record.png) |
| El campo filtra o crea uno; la lista sigue al desplazar. [Página](bocetos/15-cambiar-ejercicio.html) | El récord sale antes de guardar y el tiempo largo cabe. [Página](bocetos/16-resumen-record.html) |

| 17. Superserie | 04. Entreno, para comparar |
| --- | --- |
| ![Boceto 17: superserie con la línea Última vez solo en el ejercicio que toca y su botón de opciones marcado porque tiene nota](bocetos/17-superserie.png) | ![Boceto 04, repetido: un solo ejercicio con la línea Última vez y la nota bajo el nombre](bocetos/04-entreno.png) |
| La última vez, solo en el ejercicio que toca; ⋯ marcado avisa de la nota. [Página](bocetos/17-superserie.html) | Con un solo ejercicio, la nota se lee sin abrir nada. [Página](bocetos/04-entreno.html) |

## Decisiones que tiene que aprobar el dueño

**Decidido el 29/11/2026:** se aprueban todas con su recomendación, menos la 6 y la 19, que no se aprueban y no se construyen. Los bocetos y los pasos de este documento que dependen de ellas (cambiar ejercicios o añadir series durante el entreno, y el aviso de iPhone en la pantalla de primera vez con sus pasos con copia) tampoco. En iPhone sigue valiendo lo que dice la fase 2 de `PENDIENTES.md`: ofrecer la instalación tras el primer entreno, no nada más llegar.

| N.º | Decisión | Recomendación | Por qué | Si no |
| --- | --- | --- | --- | --- |
| 1 | Series que se copian, peso que se arrastra, campo seleccionado al tocar y sin botones de más y menos | Sí | Menos teclas (F07, F10 y F11) | Subir 2,5 kg sigue costando 18 teclas |
| 2 | El ✓ no marca una serie sin repeticiones, ni sin peso salvo que así se hiciera la última vez: lleva a escribir lo que falta | Sí, aunque estrenar un ejercicio sin carga puede pedir un 0 | Evita series falsas (F06) y repetir sigue costando 1 toque | Se siguen guardando series vacías |
| 3 | «Última vez», solo con series hechas y con repeticiones, a la vista, y nota anterior con su fecha | Sí | Es la promesa de la app (F12, F13 y F31) | Lo anterior se pierde al editar y lo no hecho vuelve como hecho |
| 4 | Relleno y progreso por nombre | Sí | Duplicar deja de borrar la memoria (F19) | La copia de un plan empieza en blanco |
| 5 | Peso con coma o punto | Sí | Evita datos falsos (F09 y F14) | «62,5» puede acabar en 625 |
| 6 | Añadir series y cambiar de ejercicio durante el entreno, «Solo hoy» o «También en el plan» | Sí, aunque es el cambio más grande | F18 y F20 | Lo que se cambia en el gimnasio no se apunta |
| 7 | Corregir y borrar entrenos guardados | Sí | F08 | Un error es para siempre |
| 8 | Confirmar «Descartar» | Sí | F15 | Un toque sigue borrando un entreno |
| 9 | Pantalla de primera vez con tres rutinas, también al crear un plan | Sí | F02 y F03 | Todo el mundo empieza con el ejemplo |
| 10 | Ejercicios de Torso-Pierna y Push-Pull-Legs | Escribirlos en la fase 3 y revisarlos antes de publicar | Es contenido, no diseño | Se sale solo con Full Body |
| 11 | Un plan nuevo no se activa vacío y no se guardan ejercicios sin nombre | Sí | F04 y F05 | Siguen las pantallas vacías |
| 12 | Descanso: vibración y que sobreviva a recargar, sin ajustes | Sí | F17 | Se queda como hoy |
| 13 | Calculadora de discos | Fuera de la app | Va como página en la fase 5 | Una pantalla más que mantener |
| 14 | 1RM | Fuera por ahora | «Peso máx.» basta | Una tercera medida en Progreso |
| 15 | Récords como etiqueta | Sí | Anima sin estorbar | Solo se ve la subida del día |
| 16 | kg y lb, convirtiendo al mostrar (formato 3) | Sí, convertir | Imprescindible en inglés (F29), sin falsear lo antiguo | Solo etiqueta: más barato, y falso al cambiar |
| 17 | Progreso abre en peso máximo y en la última vez | Sí | F21 | Sigue en volumen semanal |
| 18 | Instalar en Android y Chrome de escritorio: tras guardar un entreno, con botón, entrada en Planes y pulido (capturas en el manifiesto y arranque en iOS) | Sí | F01, F22 y F23 | El aviso sigue siendo lo primero |
| 19 | En iPhone: un aviso en la pantalla de primera vez y, si ya hay planes guardados o entrenos en Safari, pasos con copia. Se aparta de «no nada más llegar» de la fase 2 | Sí, y probarlo en un iPhone antes de construir; si los datos se comparten, se quita y vale la 18 | Hay indicios, sin confirmar, de que la app instalada no comparte datos con Safari | Quien instale con planes o entrenos en Safari puede abrir una app vacía |
| 20 | Accesibilidad: 48 px, «Peso corporal» encima de la tabla, contraste, 14 px, tamaños en rem, cifras del resumen que caben y lector de pantalla | Sí | F24 a F28 y F32 | Cuesta más usarla sudando, con luz fuerte o sin ver |
| 21 | El botón Atrás cierra o sube un nivel y, en el entreno, pregunta | Sí | F30 | Un gesto sigue sacando de la app a mitad del entreno |
| 22 | El entreno se fecha por su inicio y, pasadas 6 horas, sale sin tiempo total | Sí | F16 | Un entreno retomado queda con la fecha equivocada |
