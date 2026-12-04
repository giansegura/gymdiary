# Google Trends y preguntas: estacionalidad y búsquedas candidatas

Datos del 04/12/2026. Completa [`palabras-clave.md`](palabras-clave.md), el estudio del 29/11/2026.
**Hipótesis «Enero y septiembre suben»: en parte.** Enero sube en los dos idiomas según la regla, con base débil; septiembre no sube en ninguno.
Trends contestó en 2 de 8 comparaciones (España y México, rutinas). En España «rutina full body» va muy por delante de las otras cuatro; en México las cinco tienen datos escasos. El inglés se decide con visitas de Wikipedia, no con Trends.
Preguntas nuevas del autocompletado: 233 candidatas (91 en español, 142 en inglés), todas en los bloques del Planificador; 88 en la tabla. Sin volumen ni dificultad medidos.
«Otras preguntas de los usuarios» no se pudo leer: el `robots.txt` de Google prohíbe `/search` a los programas y además sale un captcha.

## Cómo se ha hecho

| Fuente | Estado | Qué dio (04/12/2026) |
| --- | --- | --- |
| Trends, API `/trends/api/…` sin cuenta | Parcial | Sondeo previo (07:29–07:33 UTC): `explore` 200 con la cookie de la portada y 429 sin ella; `multiline` 429 tres veces (dos con `curl`, una desde Chromium sin interfaz). Ronda 1 (07:38–07:40 UTC): T1 `explore` 200, `multiline` 429. Ronda 2 (08:10–08:15 UTC): T1 200 (08:12), T2 429 (08:14). Ronda 3 (08:45–08:49 UTC): T2 200 (08:46), T3 429 (08:48). Con datos: T1 y T2. Sin datos: T3 a T12 |
| Trends, página `/trends/explore?` | No usada | Su [`robots.txt`](https://trends.google.com/robots.txt) la prohíbe a los programas. Solo se dan enlaces para abrirla a mano |
| «Otras preguntas de los usuarios» | No usada | El [`robots.txt`](https://www.google.com/robots.txt) de Google prohíbe `/search` y allí sale un captcha. Sustituta: preguntas del autocompletado (Q1 a Q34) y enlaces para abrir a mano |
| Autocompletado en forma de pregunta (`suggestqueries.google.com`) | Usada | 34 raíces en dos países cada una, 68 peticiones con 2 s entre una y otra. 233 preguntas candidatas, 88 en la tabla |
| Visitas de Wikipedia (API de Wikimedia) | Usada | 8 artículos, 2021-12 a 2026-11 (V1 a V8). Decide el inglés, que no tiene ningún par válido de Trends. Es un indicio de interés, no búsquedas de Google, y no separa países |

Trends se pidió con un Chromium sin interfaz, una petición cada vez: 60 s antes de cada `multiline` y entre comparaciones (la portada y `explore` iban seguidas, unos 5 s). Al primer 429 la ronda se paraba y la siguiente esperaba 30 min; como mucho 3 rondas. El primer arranque de la ronda 2, a las 08:10:41 UTC, falló por un error del propio script antes de pedir nada; se volvió a lanzar a las 08:10:59 UTC, sin otra espera. No se usó ningún proxy, ni VPN, ni cambio de IP, ni se resolvió ningún captcha.

### Cómo se mide la estacionalidad

La regla se fijó antes de ver los datos y no se cambió después.

- Se quitan los puntos parciales. Cada semana va al mes de su fecha de inicio, y la media del mes es la media de sus semanas.
- Años: 2022 a 2026; de 2026, de enero a noviembre. El índice de un mes es su media dividida por la media de las medias mensuales de ese año.
- Un mes **sube** un año si su índice es 1,10 o más. Una búsqueda en un país «sube en enero» si sube en 4 de los 5 años o más; septiembre igual.
- **Datos escasos:** más del 20 % de las semanas a 0. Esa búsqueda no se cuenta.
- Por idioma, juntando los dos países, cada par búsqueda-país vale uno:
  - un mes se **confirma** si suben 2/3 o más de los pares válidos;
  - se **descarta** si suben 1/3 o menos;
  - si no, es **No concluyente**.
- Veredicto: **Confirmada** si los dos meses se confirman en los dos idiomas; **Descartada** si los dos se descartan en los dos; si no, **En parte**, con el mes y el idioma que se cumplen.
- Con Wikipedia, la misma regla con los meses directos, un artículo por par y sin la regla de ceros. Solo decide un idioma sin pares válidos de Trends.
- Orden: el campo `averages` de Trends, la media de 5 años de 0 a 100 dentro de cada comparación, de mayor a menor. Solo se compara dentro de la misma comparación y el mismo país: los números de comparaciones distintas no son comparables y no son número de búsquedas.

Límites:

- Trends es relativo (0–100) y muestreado, y puede cambiar al repetirlo. Los valores son enteros, y Trends da 0 en las semanas en que no recoge datos suficientes: un 0 no es «nadie la busca».
- El resultado del español es sensible a los 0. Los 47 de «rutina full body» en España son casi todos recientes (2 en 2022, 4 en 2023, 8 en 2024, 16 en 2025 y 17 en 2026) y bajan la media del año, con lo que sube el índice de enero. Si esas semanas sin datos se trataran como faltantes y no como 0, enero no subiría en ningún año (0 de 5) y septiembre subiría en 3 de 5. La regla no se cambió y el veredicto se da con ella.
- Solo hay 5 años, y de 2026 falta diciembre.
- El 10 % es un umbral elegido.
- Un par es poco: en español la regla se decide con **un solo par válido** (ver más abajo).
- Wikipedia mide visitas a un artículo, no búsquedas, y mezcla países.
- Las preguntas del autocompletado no son «Otras preguntas»: no dicen cuánto se busca y cambian con el tiempo. Las raíces y los artículos de Wikipedia son una lista fija, acotada y no exhaustiva.

## Hipótesis «Enero y septiembre suben»

Trends, España y México (comparación T1 y T2, 5 años):

| Búsqueda | País | Semanas a 0 | Años que sube enero | Años que sube septiembre | Sube en enero | Sube en septiembre | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| calculadora 1rm | España | 253 de 256 (99 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T1 |
| rutina torso pierna | España | 225 de 256 (88 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T1 |
| rutina full body | España | 47 de 256 (18 %) | 4 de 5 | 2 de 5 | Sí | No | T1 |
| rutina 5x5 | España | 256 de 256 (100 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T1 |
| sobrecarga progresiva | España | 249 de 256 (97 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T1 |
| calculadora 1rm | México | 254 de 256 (99 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T2 |
| rutina torso pierna | México | 249 de 256 (97 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T2 |
| rutina full body | México | 232 de 256 (91 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T2 |
| rutina 5x5 | México | 254 de 256 (99 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T2 |
| sobrecarga progresiva | México | 223 de 256 (87 %) | — | — | No cuenta: datos escasos | No cuenta: datos escasos | T2 |

Solo «rutina full body» en España tiene datos suficientes (47 de 256 semanas a 0, el 18 %, cerca del límite del 20 %). Las otras nueve tienen casi todas las semanas sin datos (todos sus 0 son semanas sin datos), con picos sueltos cuando Trends recoge algo, hasta 66 en España. En México «rutina full body» tampoco llega: 24 semanas con datos de 256.

Visitas de Wikipedia, 2022 a 2026 (V1 a V8):

| Artículo | Idioma | Años que sube enero | Años que sube septiembre | Sube en enero | Sube en septiembre | Evidencia |
| --- | --- | --- | --- | --- | --- | --- |
| Entrenamiento con pesas | Español | 4 de 5 | 0 de 5 | Sí | No | V1 |
| Gimnasio | Español | 2 de 5 | 1 de 5 | No | No | V2 |
| Culturismo | Español | 2 de 5 | 2 de 5 | No | No | V3 |
| Entrenamiento de fuerza | Español | 2 de 5 | 0 de 5 | No | No | V4 |
| Strength training (pedido: Weight training) | Inglés | 2 de 5 | 1 de 5 | No | No | V5 |
| Strength training | Inglés | 2 de 5 | 1 de 5 | No cuenta: mismo artículo que V5 | No cuenta: mismo artículo que V5 | V6 |
| Progressive overload | Inglés | 4 de 5 | 0 de 5 | Sí | No | V7 |
| One-repetition maximum | Inglés | 5 de 5 | 0 de 5 | Sí | No | V8 |

Recuento por idioma:

- **Español**, con Trends: 1 par válido: enero sube en 1 (confirma), septiembre en 0 (descarta). Con un solo par la regla da «confirma» para enero y «descarta» para septiembre, pero un par no basta para fiarse, y además es sensible a los 0: si las semanas sin datos se trataran como faltantes y no como 0, «rutina full body» no subiría en enero en ningún año (0 de 5) y en septiembre subiría en 3 de 5 (ver «Límites»). Como contraste, en las visitas de Wikipedia en español enero sube en 1 de 4 artículos (descarta) y septiembre en 0 (descarta); no se usan para el veredicto.
- **Inglés**, con Wikipedia, porque Trends no dio ningún par válido: 3 artículos: enero sube en 2 (confirma), septiembre en 0 (descarta).

**Veredicto: En parte.** Enero sí en los dos idiomas (en español con un solo par de Trends, que Wikipedia en español no apoya; en inglés con 2 de 3 artículos de Wikipedia y sin Trends). Septiembre, descartado en los dos idiomas: ningún par ni artículo válido llega a 4 años de 5.

Para [#97](https://github.com/giansegura/gymdiary/issues/97): los datos, con base débil, apuntan a preparar el contenido antes de enero y no antes de septiembre. Es un indicio, no cambia el plan.

## Lo que dice Trends del orden

| Comparación | País | Orden (media de 5 años) | Qué resuelve |
| --- | --- | --- | --- |
| T1 | España | rutina full body 44 > rutina torso pierna 4 > sobrecarga progresiva 1 > calculadora 1rm 0 = rutina 5x5 0 | Orden entre rutinas, W3 y G1 |
| T2 | México | sobrecarga progresiva 7 > rutina full body 4 > rutina torso pierna 1 > calculadora 1rm 0 = rutina 5x5 0 (datos escasos en las cinco: orden poco fiable) | Orden entre rutinas, W3 y G1 |
| T3 | España | Sin datos (429) | «Gym» o «gimnasio» (criterio 5) |
| T4 | México | Sin datos (429) | «Gym» o «gimnasio» (criterio 5) |
| T5 | Estados Unidos | Sin datos (429) | «Log» o «tracker» y peso de N1 |
| T6 | Reino Unido | Sin datos (429) | «Log» o «tracker» y peso de N1 |
| T7 | Estados Unidos | Sin datos (429) | Orden entre W3, W4, W6, G1 y N4 |
| T8 | Reino Unido | Sin datos (429) | Orden entre W3, W4, W6, G1 y N4 |

Solo hay orden en España y México (T1 y T2). Los números son relativos dentro de cada comparación. En España, «rutina full body» vale 44 y las otras cuatro juntas no llegan a 6: entre ellas el orden es poco fino. En México las cinco tienen datos escasos (entre 2 y 33 semanas con datos de 256): el orden sale de unas pocas semanas sueltas y no es fiable. Un 0 en «calculadora 1rm» y en «rutina 5x5» quiere decir casi todas las semanas sin datos, no «cero búsquedas».

### Qué sugiere para «Páginas de la fase 5, en orden»

Son sugerencias: aquí no se cambia el orden de [esa sección](palabras-clave.md#páginas-de-la-fase-5-en-orden).

- Si se usa Trends, R1 iría antes que R2 en España: «rutina full body» 44 frente a «rutina torso pierna» 4 (T1). Hoy el estudio pone R2 en el puesto 4 y R1 en el 10 porque mide volumen y dificultad estimados, no interés. En México no hay datos suficientes para ordenarlas (T2). Ojo: Trends comparó «rutina full body», sin «3 días».
- R4 iría detrás de R1 y R2: «rutina 5x5» no tiene ninguna semana con datos en España y solo 2 de 256 en México (valor 0, T1 y T2), aunque el estudio la estima con volumen Alta.
- W3 no se sostiene solo en «calculadora 1rm»: casi no tiene semanas con datos en los dos países (valor 0, T1 y T2), sin confirmar el volumen Alta del estudio. Su puesto 1 depende de «qué es 1rm», que esta comparación no incluye.
- G1: en México «sobrecarga progresiva» es la primera de su comparación, pero con datos escasos (33 semanas con datos de 256, T2); en España casi no tiene datos (7 de 256, T1). Solo con esto no se mueve.
- El criterio 5 del nombre («gym» o «gimnasio») sigue apoyado solo en el autocompletado: T3 y T4 no dieron datos.
- Nada para N1, W4, W6, N4 ni las rutinas y calculadoras en inglés: T5 a T8 no dieron datos.

## Búsquedas candidatas

Sin volumen ni dificultad medidos; por eso no están en las tablas del estudio. Una pregunta es candidata si es del tema (entrenamiento de fuerza o gimnasio, con las reglas de «otra cosa» del estudio: relojes, aparatos, trámites…), tiene forma de pregunta y no está ya en las tablas de [`palabras-clave.md`](palabras-clave.md). La tabla muestra las 3 primeras de cada raíz, en el orden que da Google; las demás también son candidatas y están en la evidencia («del tema y sin tabular»). Los bloques de «Para el Planificador» llevan todas. Tema y página posible son los del estudio («Nueva» si no hay página).

### De Trends (consultas relacionadas)

Sin datos: las consultas relacionadas (T9 a T12) salen de T3 a T6, que no se pudieron pedir (429). Quedan en «Para abrir a mano».

### Preguntas del autocompletado

| Pregunta | Idioma | Países | Tema | Página posible | Evidencia |
| --- | --- | --- | --- | --- | --- |
| cómo calcular el 1rm | Español | ES, MX | 1RM | W3 | Q1 |
| como calcular 1rm fórmula | Español | ES, MX | 1RM | W3 | Q1 |
| como calcular 1rm press banca | Español | ES, MX | 1RM | W3 | Q1 |
| cual es mi 1rm | Español | ES, MX | 1RM | W3 | Q2 |
| cuánto pesa la barra de press banca | Español | ES, MX | Discos | W4 | Q4 |
| cuánto pesa la barra z | Español | ES, MX | Discos | W4 | Q4 |
| cuánto pesa la barra del gimnasio | Español | ES, MX | Discos | W4 | Q4 |
| cuánto pesan los discos rojos | Español | ES, MX | Discos | W4 | Q5 |
| cuanto pesan los discos del gym | Español | ES, MX | Discos | W4 | Q5 |
| cuanto pesan los discos de smart fit | Español | ES, MX | Discos | W4 | Q5 |
| que es el rpe en entrenamiento | Español | ES, MX | RPE y RIR | W6 | Q6 |
| que es el rpe gym | Español | ES, MX | RPE y RIR | W6 | Q6 |
| que es el rpe en powerlifting | Español | ES, MX | RPE y RIR | W6 | Q6 |
| qué es el rir | Español | ES, MX | RPE y RIR | W6 | Q7 |
| que es el rir en entrenamiento | Español | ES, MX | RPE y RIR | W6 | Q7 |
| que es el rir 0 | Español | ES, MX | RPE y RIR | W6 | Q7 |
| como saber el rir | Español | ES, MX | RPE y RIR | W6 | Q8 |
| cuántas series por grupo muscular a la semana | Español | ES, MX | Rutinas | Nueva | Q9 |
| cuántas series por ejercicio | Español | ES, MX | Rutinas | Nueva | Q9 |
| cuántas series por semana para cada grupo muscular | Español | ES, MX | Rutinas | Nueva | Q9 |
| cuántas repeticiones para hipertrofia | Español | ES, MX | Rutinas | Nueva | Q10 |
| cuantas repeticiones para ganar masa muscular | Español | ES, MX | Rutinas | Nueva | Q10 |
| cuantas repeticiones para fuerza | Español | ES, MX | Rutinas | Nueva | Q10 |
| cuántos días entrenar a la semana | Español | ES, MX | Rutinas | Nueva | Q11 |
| cuántos días entrenar los glúteos para que crezcan | Español | ES, MX | Rutinas | Nueva | Q11 |
| cuantos días entrenar a la semana para ganar masa muscular | Español | ES, MX | Rutinas | Nueva | Q11 |
| que es mejor full body o por partes | Español | ES, MX | Rutinas | R1, R2 | Q12 |
| que es mejor full body o funcional | Español | ES, MX | Rutinas | R1, R2 | Q12 |
| que es mejor full body o pesas | Español | ES, MX | Rutinas | R1, R2 | Q12 |
| cuando subir de peso en el gym | Español | ES, MX | Progresión | G2 | Q13 |
| cuando subir de peso en press banca | Español | ES, MX | Progresión | G2 | Q13 |
| cuando subir peso mancuernas | Español | ES, MX | Progresión | G2 | Q13 |
| cada cuanto subir peso en el gym | Español | ES, MX | Progresión | G2 | Q14 |
| cada cuanto subir peso en entrenamiento | Español | ES, MX | Progresión | G2 | Q14 |
| cada cuanto subir peso en press banca | Español | ES, MX | Progresión | G2 | Q14 |
| como progresar en el gym | Español | ES, MX | Progresión | G1 | Q15 |
| como progresar rapido en el gym | Español | ES, MX | Progresión | G1 | Q15 |
| como progresar en cargas en el gym | Español | ES, MX | Progresión | G1 | Q15 |

| Pregunta | Idioma | Países | Tema | Página posible | Evidencia |
| --- | --- | --- | --- | --- | --- |
| how to calculate 1rm | Inglés | US, GB | 1RM | W3 | Q18 |
| how to calculate 1rm from 3rm | Inglés | US, GB | 1RM | W3 | Q18 |
| how to calculate 1rm from 5rm | Inglés | US, GB | 1RM | W3 | Q18 |
| what is a good 1rm for bench | Inglés | US, GB | 1RM | Nueva | Q19 |
| what is a good 1rm deadlift | Inglés | US, GB | 1RM | Nueva | Q19 |
| what is a good 1rm bench press | Inglés | US, GB | 1RM | Nueva | Q19 |
| what percentage of 1rm for strength | Inglés | US, GB | Porcentajes | W5 | Q20 |
| what percentage of 1rm for hypertrophy | Inglés | US, GB | Porcentajes | W5 | Q20 |
| what percentage of 1rm for strength training | Inglés | US, GB | Porcentajes | W5 | Q20 |
| how much does a barbell weigh | Inglés | US, GB | Discos | W4 | Q21 |
| how much does a barbell weigh at the gym | Inglés | US, GB | Discos | W4 | Q21 |
| how much does a barbell weigh kg | Inglés | US, GB | Discos | W4 | Q21 |
| how much do plates weigh on gym machines | Inglés | US, GB | Discos | W4 | Q22 |
| how much do plates weigh at the gym | Inglés | US, GB | Discos | W4 | Q22 |
| what is rpe | Inglés | US, GB | RPE y RIR | W6 | Q23 |
| what is rpe in exercise | Inglés | US, GB | RPE y RIR | W6 | Q23 |
| what is rpe in lifting | Inglés | US, GB | RPE y RIR | W6 | Q23 |
| what is rir | Inglés | US, GB | RPE y RIR | W6 | Q24 |
| what is rir in workout | Inglés | US, GB | RPE y RIR | W6 | Q24 |
| what is rir in lifting | Inglés | US, GB | RPE y RIR | W6 | Q24 |
| how to calculate rpe | Inglés | US, GB | RPE y RIR | W6 | Q25 |
| how to calculate rpe lifting | Inglés | US, GB | RPE y RIR | W6 | Q25 |
| how to calculate rpe weightlifting | Inglés | US, GB | RPE y RIR | W6 | Q25 |
| how many sets per muscle group per week | Inglés | US, GB | Rutinas | Nueva | Q26 |
| how many sets per workout | Inglés | US, GB | Rutinas | Nueva | Q26 |
| how many sets per muscle group | Inglés | US, GB | Rutinas | Nueva | Q26 |
| how many reps to do to build muscle | Inglés | US, GB | Rutinas | Nueva | Q27 |
| how many reps to build strength | Inglés | US, GB | Rutinas | Nueva | Q27 |
| how many reps to build muscle mass | Inglés | US, GB | Rutinas | Nueva | Q27 |
| how many days a week should i workout | Inglés | US, GB | Rutinas | Nueva | Q28 |
| how many days a week should i go to the gym | Inglés | US, GB | Rutinas | Nueva | Q28 |
| how many days a week should i lift weights | Inglés | US, GB | Rutinas | Nueva | Q28 |
| is full body or ppl better | Inglés | US, GB | Rutinas | R1, R2, R3 | Q29 |
| is full body or split workout better | Inglés | US, GB | Rutinas | R1, R2, R3 | Q29 |
| is full body or split better | Inglés | US, GB | Rutinas | R1, R2, R3 | Q29 |
| how often should i increase weight at the gym | Inglés | US, GB | Progresión | G2 | Q30 |
| how often should i increase weight | Inglés | US, GB | Progresión | G2 | Q30 |
| how often should i increase weight when lifting | Inglés | US, GB | Progresión | G2 | Q30 |
| how to progressive overload | Inglés | US, GB | Progresión | G1 | Q31 |
| how to progressive overload abs | Inglés | US, GB | Progresión | G1 | Q31 |
| how to progressive overload bench press | Inglés | US, GB | Progresión | G1 | Q31 |
| how fast should i progressive overload | Inglés | US, GB | Progresión | G1 | Q32 |
| how fast should i progress in the gym | Inglés | US, GB | Progresión | G1 | Q32 |
| how fast should i progress on bench | Inglés | US, GB | Progresión | G1 | Q32 |
| how to keep a workout log | Inglés | US, GB | Herramienta | G3 | Q33 |
| how to make a workout log | Inglés | US, GB | Herramienta | G3 | Q33 |
| how to keep a training log | Inglés | US, GB | Herramienta | G3 | Q33 |
| should i track my workouts | Inglés | US, GB | Herramienta | G3 | Q34 |
| should i track my workouts reddit | Inglés | US, GB | Herramienta | G3 | Q34 |
| how do i track my workouts | Inglés | US, GB | Herramienta | G3 | Q34 |

## Para el Planificador

Todas las candidatas, agrupadas por raíz (en cada una, primero las de la tabla y después las del tema sin tabular; 91 en español y 142 en inglés), para pegarlas junto a las del estudio ([sección](palabras-clave.md#planificador-de-palabras-clave)).

Español:

```text
cómo calcular el 1rm
como calcular 1rm fórmula
como calcular 1rm press banca
como calcular 1rm sentadilla
como calcular mi 1rm
cual es mi 1rm
cuánto pesa la barra de press banca
cuánto pesa la barra z
cuánto pesa la barra del gimnasio
cuánto pesa la barra de la multipower
cuánto pesa la barra de la smith
cuánto pesa la barra olímpica
cuánto pesa la barra ez
cuánto pesa la barra
cuánto pesa la barra de una mancuerna
cuánto pesa la barra z de gimnasio
cuánto pesa la barra del gym
cuánto pesa la barra del gym press banca
cuánto pesa la barra del gym en libras
cuánto pesan los discos rojos
cuanto pesan los discos del gym
cuanto pesan los discos de smart fit
cuanto pesan los discos amarillos
cuanto pesan los discos de 45 libras
cuanto pesan los discos verdes
cuanto pesan los discos azules
cuanto pesan los discos de 20 en smart fit
cuanto pesan los discos de las maquinas del gym
cuanto pesan los discos rojos del gym
que es el rpe en entrenamiento
que es el rpe gym
que es el rpe en powerlifting
qué es el rir
que es el rir en entrenamiento
que es el rir 0
que es el rir en gimnasio
que es el rir gym
que es el rir 1
que es el rir 2
que es el rir en ejercicio
como saber el rir
cuántas series por grupo muscular a la semana
cuántas series por ejercicio
cuántas series por semana para cada grupo muscular
cuantas series por grupo muscular semanal
cuantas series por grupo muscular
cuantas series por grupo muscular a la semana para hipertrofia
cuantas series por musculo a la semana
cuantas series por grupo muscular al día
cuantas series por ejercicio para hipertrofia
cuantas series por musculo debo hacer a la semana
cuántas repeticiones para hipertrofia
cuantas repeticiones para ganar masa muscular
cuantas repeticiones para fuerza
cuantas repeticiones para definir
cuantas repeticiones para ganar fuerza
cuantas repeticiones para llegar al fallo
cuantas repeticiones para bajar de peso
cuantas repeticiones para biceps
cuantas repeticiones para quemar grasa
cuantas repeticiones para tonificar
cuántos días entrenar a la semana
cuántos días entrenar los glúteos para que crezcan
cuantos días entrenar a la semana para ganar masa muscular
cuantos dias entrenar fuerza a la semana
cuantos dias entrenar pierna a la semana
cuantos dias entrenar pierna
cuantos dias entrenar abdomen
cuantos días entrenar para ganar masa muscular
cuantos dias entrenar gluteos
cuantos dias entrenar gluteo a la semana
que es mejor full body o por partes
que es mejor full body o funcional
que es mejor full body o pesas
que es mejor rutina full body o weider
que es mejor fullbody o torso pierna
que es mejor upper lower o full body
que es mejor entrenar por grupos musculares o full body
cuando subir de peso en el gym
cuando subir de peso en press banca
cuando subir peso mancuernas
como saber cuando subir de peso en el gym
cada cuanto subir peso en el gym
cada cuanto subir peso en entrenamiento
cada cuanto subir peso en press banca
cada cuanto subir peso mancuernas
cada cuanto subir peso
como progresar en el gym
como progresar rapido en el gym
como progresar en cargas en el gym
como progresar con el peso en el gym
```

Inglés:

```text
how to calculate 1rm
how to calculate 1rm from 3rm
how to calculate 1rm from 5rm
how to calculate 1rm from 10rm
how to calculate 1rm bench press
how to calculate 1rm from 8rm
how to calculate 1rm formula
how to calculate 1rm max
how to calculate 1rm deadlift
how to calculate 1rm from 10 reps
what is a good 1rm for bench
what is a good 1rm deadlift
what is a good 1rm bench press
what is a good 1rm bicep curl
what is a good 1rm lat pulldown
what is a good 1rm back squat
what is a good 1rm leg press
what is a good 1rm for shoulder press
what is a good 1rm
what is a good 1 rep max
what percentage of 1rm for strength
what percentage of 1rm for hypertrophy
what percentage of 1rm for strength training
what percentage of 1rm for 10 reps
what percentage of 1rm should i lift
what percentage of 1rm is 5rm
what percentage of 1rm for power
what percentage of 1rm for 8 reps
what percentage of 1rm is 3rm
what percentage of 1rm for 5 reps
how much does a barbell weigh
how much does a barbell weigh at the gym
how much does a barbell weigh kg
how much does a barbell weight
how much does a barbell weigh at planet fitness
how much does a barbell weigh without weights
how much does a barbell weigh on a smith machine
how much does a barbell weigh without plates
how much does a barbell weigh by itself
how much does a barbell weigh at crunch fitness
how much does a barbell weigh in lbs
how much does a barbell weigh on its own
how much do plates weigh on gym machines
how much do plates weigh at the gym
what is rpe
what is rpe in exercise
what is rpe in lifting
what is rpe in weight training
what is rpe in workout
what is rpe in weightlifting
what is rpe in gym
what is rpe in fitness
what is rir
what is rir in workout
what is rir in lifting
what is rir in weightlifting
what is rir in fitness
what is rir in gym terms
how to calculate rpe
how to calculate rpe lifting
how to calculate rpe weightlifting
how to calculate rpe in powerlifting
how to calculate rpe 7
how to calculate rpe scale
how to calculate rpe 8
how to calculate rpe 5
how many sets per muscle group per week
how many sets per workout
how many sets per muscle group
how many sets per week per muscle
how many sets per exercise
how many sets per muscle group per workout
how many sets per week for muscle growth
how many sets per week for hypertrophy
how many sets per week
how many sets per exercise for muscle growth
how many reps to do to build muscle
how many reps to build strength
how many reps to build muscle mass
how many reps to do
how many reps to build strength not size
how many reps to get a pump
how many reps to tone arms
how many reps to maintain muscle
how many reps to do on leg press
how many reps to do at the gym
how many reps to build biceps
how many reps to failure
how many reps to do for hypertrophy
how many days a week should i workout
how many days a week should i go to the gym
how many days a week should i lift weights
how many days a week should i do abs
how many days a week should i train abs
how many days a week should i strength train
how many days a week should i exercise
is full body or ppl better
is full body or split workout better
is full body or split better
is full body or split more effective
is full body or upper lower better
is full body or upper lower split better
how often should i increase weight at the gym
how often should i increase weight
how often should i increase weight when lifting
how often should i increase weight for progressive overload
how often should i increase weight on bench press
how often should i increase weight on bicep curls
should i increase weight every week
how to progressive overload
how to progressive overload abs
how to progressive overload bench press
how to progressive overload push ups
how to progressive overload calisthenics
how to progressive overload leg raises
how to progressive overload pull ups
how to progressive overload hanging leg raises
how to progressive overload in gym
how to progressive overload at home
how to progressive overload properly
how fast should i progressive overload
how fast should i progress in the gym
how fast should i progress on bench
how fast should i see progress in the gym
how fast should you progressive overload
how fast should you progress weights
how fast should deadlift progress
how to keep a workout log
how to make a workout log
how to keep a training log
how to make a workout log on excel
how to make a workout log book
how to keep a gym log
how to keep a workout journal
how to make a workout tracker in google sheets
how to make a workout journal
how to make a workout tracker in excel
should i track my workouts
should i track my workouts reddit
how do i track my workouts
do i need to track my workouts
do i have to track my workouts
```

## Para abrir a mano

**«Otras preguntas de los usuarios»:** abrir cada enlace en un navegador y apuntar las preguntas que salgan, con la fecha y el país.

Español (España):

- [qué es 1rm](https://www.google.com/search?q=qu%C3%A9+es+1rm&hl=es&gl=es)
- [cuánto peso levantar](https://www.google.com/search?q=cu%C3%A1nto+peso+levantar&hl=es&gl=es)
- [plantilla entrenamiento gym](https://www.google.com/search?q=plantilla+entrenamiento+gym&hl=es&gl=es)
- [rutina torso pierna](https://www.google.com/search?q=rutina+torso+pierna&hl=es&gl=es)
- [rutina gym mujer](https://www.google.com/search?q=rutina+gym+mujer&hl=es&gl=es)
- [rutina de gimnasio](https://www.google.com/search?q=rutina+de+gimnasio&hl=es&gl=es)
- [rpe y rir](https://www.google.com/search?q=rpe+y+rir&hl=es&gl=es)
- [sobrecarga progresiva](https://www.google.com/search?q=sobrecarga+progresiva&hl=es&gl=es)

Inglés (Estados Unidos):

- [what is 1rm](https://www.google.com/search?q=what+is+1rm&hl=en&gl=us)
- [when to increase weight](https://www.google.com/search?q=when+to+increase+weight&hl=en&gl=us)
- [workout log template](https://www.google.com/search?q=workout+log+template&hl=en&gl=us)
- [progressive overload](https://www.google.com/search?q=progressive+overload&hl=en&gl=us)
- [rpe chart](https://www.google.com/search?q=rpe+chart&hl=en&gl=us)
- [reps in reserve](https://www.google.com/search?q=reps+in+reserve&hl=en&gl=us)
- [5x5 workout](https://www.google.com/search?q=5x5+workout&hl=en&gl=us)
- [full body workout 3 days a week](https://www.google.com/search?q=full+body+workout+3+days+a+week&hl=en&gl=us)

**Google Trends:** no dieron datos T3, T4, T5, T6, T7, T8 (y T9 a T12, las consultas relacionadas). Se abren con los enlaces de [«Para abrir a mano en Google Trends»](palabras-clave.md#para-abrir-a-mano-en-google-trends); además, para las consultas relacionadas, abrir la comparación y mirar «Búsquedas relacionadas» de «rutina gym» (T3, T4) y «workout log» (T5, T6).

## Evidencia

### Trends

Cada enlace de «Abrir a mano» es para una persona; ningún programa abrió `/trends/explore`. Los índices son el de enero y el de septiembre de 2022 a 2026.

- **T1** `calculadora 1rm, rutina torso pierna, rutina full body, rutina 5x5, sobrecarga progresiva` (2026-12-04, 08:12 UTC, ES). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=ES&q=calculadora%201rm,rutina%20torso%20pierna,rutina%20full%20body,rutina%205x5,sobrecarga%20progresiva&hl=es). 261 semanas completas (de 28 nov – 4 dic 2021 a 22–28 nov 2026) y 1 parcial, que se quita; 256 caen en 2022 – nov. 2026. Medias de 5 años: calculadora 1rm 0 · rutina torso pierna 4 · rutina full body 44 · rutina 5x5 0 · sobrecarga progresiva 1.
  - `calculadora 1rm`: semanas a 0, 253 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: — · — · 0,00 · — · 10,52. Septiembre: — · — · 0,00 · — · 0,00.
  - `rutina torso pierna`: semanas a 0, 225 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 0,75 · 1,93 · 2,55 · 0,00 · 0,00. Septiembre: 0,64 · 2,03 · 3,27 · 0,00 · 0,00.
  - `rutina full body`: semanas a 0, 47 de 256. Índice de enero 2022–2026: 1,00 · 1,16 · 1,21 · 1,58 · 1,55. Septiembre: 1,28 · 0,79 · 1,42 · 0,99 · 1,03.
  - `rutina 5x5`: semanas a 0, 256 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: — · — · — · — · —. Septiembre: — · — · — · — · —.
  - `sobrecarga progresiva`: semanas a 0, 249 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 12,00 · 0,00 · — · — · 0,00. Septiembre: 0,00 · 0,00 · — · — · 9,47.
- **T2** `calculadora 1rm, rutina torso pierna, rutina full body, rutina 5x5, sobrecarga progresiva` (2026-12-04, 08:46 UTC, MX). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=MX&q=calculadora%201rm,rutina%20torso%20pierna,rutina%20full%20body,rutina%205x5,sobrecarga%20progresiva&hl=es). 261 semanas completas (de 28 nov – 4 dic 2021 a 22–28 nov 2026) y 1 parcial, que se quita; 256 caen en 2022 – nov. 2026. Medias de 5 años: calculadora 1rm 0 · rutina torso pierna 1 · rutina full body 4 · rutina 5x5 0 · sobrecarga progresiva 7.
  - `calculadora 1rm`: semanas a 0, 254 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 0,00 · — · — · — · —. Septiembre: 0,00 · — · — · — · —.
  - `rutina torso pierna`: semanas a 0, 249 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 0,00 · — · 0,00 · — · 0,00. Septiembre: 0,00 · — · 0,00 · — · 0,00.
  - `rutina full body`: semanas a 0, 232 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 1,83 · 3,06 · — · 0,00 · 2,89. Septiembre: 4,27 · 0,00 · — · 0,00 · 0,00.
  - `rutina 5x5`: semanas a 0, 254 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 0,00 · — · — · — · 0,00. Septiembre: 0,00 · — · — · — · 0,00.
  - `sobrecarga progresiva`: semanas a 0, 223 de 256 (datos escasos: no cuenta). Índice de enero 2022–2026: 0,00 · 3,65 · 3,48 · — · 0,00. Septiembre: 0,00 · 0,00 · 1,89 · — · 0,00.
- **T3** `app gym, app gimnasio, rutina gym, rutina de gimnasio, plantilla gym` (ES). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=ES&q=app%20gym,app%20gimnasio,rutina%20gym,rutina%20de%20gimnasio,plantilla%20gym&hl=es). Sin datos: 429 en `multiline` (2026-12-04, 08:48 UTC); `explore` respondió 200.
- **T4** `app gym, app gimnasio, rutina gym, rutina de gimnasio, plantilla gym` (MX). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=MX&q=app%20gym,app%20gimnasio,rutina%20gym,rutina%20de%20gimnasio,plantilla%20gym&hl=es). Sin datos: no se pidió, porque la ronda 3 se paró con el primer 429.
- **T5** `workout log, gym tracker, workout tracker, gym log, workout log template` (US). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=workout%20log,gym%20tracker,workout%20tracker,gym%20log,workout%20log%20template&hl=en). Sin datos: no se pidió, porque la ronda 3 se paró con el primer 429.
- **T6** `workout log, gym tracker, workout tracker, gym log, workout log template` (GB). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=GB&q=workout%20log,gym%20tracker,workout%20tracker,gym%20log,workout%20log%20template&hl=en). Sin datos: no se pidió, porque la ronda 3 se paró con el primer 429.
- **T7** `one rep max calculator, plate calculator, rpe calculator, progressive overload, hevy alternative` (US). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=one%20rep%20max%20calculator,plate%20calculator,rpe%20calculator,progressive%20overload,hevy%20alternative&hl=en). Sin datos: no se pidió, porque la ronda 3 se paró con el primer 429.
- **T8** `one rep max calculator, plate calculator, rpe calculator, progressive overload, hevy alternative` (GB). [Abrir a mano](https://trends.google.com/trends/explore?date=today%205-y&geo=GB&q=one%20rep%20max%20calculator,plate%20calculator,rpe%20calculator,progressive%20overload,hevy%20alternative&hl=en). Sin datos: no se pidió, porque la ronda 3 se paró con el primer 429.
- **T9** a **T12** (consultas relacionadas de «rutina gym» en T3 y T4, y de «workout log» en T5 y T6): no pedidas, porque dependen de T3 a T6.

### Autocompletado

Cada enlace abre la sugerencia con la raíz entera; puede cambiar con el tiempo. «Otro tema o ambiguas» incluye las sugerencias de otro significado o idioma y la raíz sola cuando casi todas sus sugerencias son de otra cosa. España y México dan casi las mismas sugerencias; Estados Unidos y Reino Unido, también.

- **Q1** `cómo calcular el 1rm` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+calcular+el+1rm), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+calcular+el+1rm): 9 sugerencias distintas; candidatas: «cómo calcular el 1rm», «como calcular 1rm fórmula», «como calcular 1rm press banca»; del tema y sin tabular: «como calcular 1rm sentadilla», «como calcular mi 1rm»; 4 de otro tema o ambiguas.
- **Q2** `cuál es mi 1rm` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1l+es+mi+1rm), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1l+es+mi+1rm): 1 sugerencia distinta; candidatas: «cual es mi 1rm».
- **Q3** `qué porcentaje del 1rm` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+porcentaje+del+1rm), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+porcentaje+del+1rm): sin sugerencias.
- **Q4** `cuánto pesa la barra` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1nto+pesa+la+barra), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1nto+pesa+la+barra): 14 sugerencias distintas; candidatas: «cuánto pesa la barra de press banca», «cuánto pesa la barra z», «cuánto pesa la barra del gimnasio»; del tema y sin tabular: «cuánto pesa la barra de la multipower», «cuánto pesa la barra de la smith», «cuánto pesa la barra olímpica», «cuánto pesa la barra ez», «cuánto pesa la barra», «cuánto pesa la barra de una mancuerna», «cuánto pesa la barra z de gimnasio», «cuánto pesa la barra del gym», «cuánto pesa la barra del gym press banca», «cuánto pesa la barra del gym en libras»; 1 de otro tema o ambiguas.
- **Q5** `cuánto pesan los discos` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1nto+pesan+los+discos), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1nto+pesan+los+discos): 10 sugerencias distintas; candidatas: «cuánto pesan los discos rojos», «cuanto pesan los discos del gym», «cuanto pesan los discos de smart fit»; del tema y sin tabular: «cuanto pesan los discos amarillos», «cuanto pesan los discos de 45 libras», «cuanto pesan los discos verdes», «cuanto pesan los discos azules», «cuanto pesan los discos de 20 en smart fit», «cuanto pesan los discos de las maquinas del gym», «cuanto pesan los discos rojos del gym».
- **Q6** `qué es el rpe` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+el+rpe), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+el+rpe): 10 sugerencias distintas; candidatas: «que es el rpe en entrenamiento», «que es el rpe gym», «que es el rpe en powerlifting»; 7 de otro tema o ambiguas.
- **Q7** `qué es el rir` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+el+rir), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+el+rir): 10 sugerencias distintas; candidatas: «qué es el rir», «que es el rir en entrenamiento», «que es el rir 0»; del tema y sin tabular: «que es el rir en gimnasio», «que es el rir gym», «que es el rir 1», «que es el rir 2», «que es el rir en ejercicio»; 2 de otro tema o ambiguas.
- **Q8** `cómo saber el rir` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+saber+el+rir), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+saber+el+rir): 3 sugerencias distintas; candidatas: «como saber el rir»; 2 de otro tema o ambiguas.
- **Q9** `cuántas series por` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1ntas+series+por), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1ntas+series+por): 10 sugerencias distintas; candidatas: «cuántas series por grupo muscular a la semana», «cuántas series por ejercicio», «cuántas series por semana para cada grupo muscular»; del tema y sin tabular: «cuantas series por grupo muscular semanal», «cuantas series por grupo muscular», «cuantas series por grupo muscular a la semana para hipertrofia», «cuantas series por musculo a la semana», «cuantas series por grupo muscular al día», «cuantas series por ejercicio para hipertrofia», «cuantas series por musculo debo hacer a la semana».
- **Q10** `cuántas repeticiones para` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1ntas+repeticiones+para), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1ntas+repeticiones+para): 10 sugerencias distintas; candidatas: «cuántas repeticiones para hipertrofia», «cuantas repeticiones para ganar masa muscular», «cuantas repeticiones para fuerza»; del tema y sin tabular: «cuantas repeticiones para definir», «cuantas repeticiones para ganar fuerza», «cuantas repeticiones para llegar al fallo», «cuantas repeticiones para bajar de peso», «cuantas repeticiones para biceps», «cuantas repeticiones para quemar grasa», «cuantas repeticiones para tonificar».
- **Q11** `cuántos días entrenar` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1ntos+d%C3%ADas+entrenar), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1ntos+d%C3%ADas+entrenar): 10 sugerencias distintas; candidatas: «cuántos días entrenar a la semana», «cuántos días entrenar los glúteos para que crezcan», «cuantos días entrenar a la semana para ganar masa muscular»; del tema y sin tabular: «cuantos dias entrenar fuerza a la semana», «cuantos dias entrenar pierna a la semana», «cuantos dias entrenar pierna», «cuantos dias entrenar abdomen», «cuantos días entrenar para ganar masa muscular», «cuantos dias entrenar gluteos», «cuantos dias entrenar gluteo a la semana».
- **Q12** `qué es mejor full body o` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+mejor+full+body+o), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+mejor+full+body+o): 7 sugerencias distintas; candidatas: «que es mejor full body o por partes», «que es mejor full body o funcional», «que es mejor full body o pesas»; del tema y sin tabular: «que es mejor rutina full body o weider», «que es mejor fullbody o torso pierna», «que es mejor upper lower o full body», «que es mejor entrenar por grupos musculares o full body».
- **Q13** `cuándo subir de peso` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1ndo+subir+de+peso), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1ndo+subir+de+peso): 10 sugerencias distintas; candidatas: «cuando subir de peso en el gym», «cuando subir de peso en press banca», «cuando subir peso mancuernas»; del tema y sin tabular: «como saber cuando subir de peso en el gym»; 6 de otro tema o ambiguas.
- **Q14** `cada cuánto subir peso` (2026-12-04, 07:39 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cada+cu%C3%A1nto+subir+peso), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cada+cu%C3%A1nto+subir+peso): 6 sugerencias distintas; candidatas: «cada cuanto subir peso en el gym», «cada cuanto subir peso en entrenamiento», «cada cuanto subir peso en press banca»; del tema y sin tabular: «cada cuanto subir peso mancuernas», «cada cuanto subir peso»; 1 de otro tema o ambiguas.
- **Q15** `cómo progresar en el gym` (2026-12-04, 07:40 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+progresar+en+el+gym), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+progresar+en+el+gym): 4 sugerencias distintas; candidatas: «como progresar en el gym», «como progresar rapido en el gym», «como progresar en cargas en el gym»; del tema y sin tabular: «como progresar con el peso en el gym».
- **Q16** `cómo llevar un registro de` (2026-12-04, 07:40 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+llevar+un+registro+de), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+llevar+un+registro+de): 10 sugerencias distintas; 10 de otro tema o ambiguas.
- **Q17** `cómo apuntar mis entrenamientos` (2026-12-04, 07:40 UTC). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+apuntar+mis+entrenamientos), [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+apuntar+mis+entrenamientos): sin sugerencias.
- **Q18** `how to calculate 1rm` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+calculate+1rm), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+calculate+1rm): 10 sugerencias distintas; candidatas: «how to calculate 1rm», «how to calculate 1rm from 3rm», «how to calculate 1rm from 5rm»; del tema y sin tabular: «how to calculate 1rm from 10rm», «how to calculate 1rm bench press», «how to calculate 1rm from 8rm», «how to calculate 1rm formula», «how to calculate 1rm max», «how to calculate 1rm deadlift», «how to calculate 1rm from 10 reps».
- **Q19** `what is a good 1rm` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+is+a+good+1rm), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+is+a+good+1rm): 10 sugerencias distintas; candidatas: «what is a good 1rm for bench», «what is a good 1rm deadlift», «what is a good 1rm bench press»; del tema y sin tabular: «what is a good 1rm bicep curl», «what is a good 1rm lat pulldown», «what is a good 1rm back squat», «what is a good 1rm leg press», «what is a good 1rm for shoulder press», «what is a good 1rm», «what is a good 1 rep max».
- **Q20** `what percentage of 1rm` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+percentage+of+1rm), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+percentage+of+1rm): 10 sugerencias distintas; candidatas: «what percentage of 1rm for strength», «what percentage of 1rm for hypertrophy», «what percentage of 1rm for strength training»; del tema y sin tabular: «what percentage of 1rm for 10 reps», «what percentage of 1rm should i lift», «what percentage of 1rm is 5rm», «what percentage of 1rm for power», «what percentage of 1rm for 8 reps», «what percentage of 1rm is 3rm», «what percentage of 1rm for 5 reps».
- **Q21** `how much does a barbell weigh` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+much+does+a+barbell+weigh), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+much+does+a+barbell+weigh): 12 sugerencias distintas; candidatas: «how much does a barbell weigh», «how much does a barbell weigh at the gym», «how much does a barbell weigh kg»; del tema y sin tabular: «how much does a barbell weight», «how much does a barbell weigh at planet fitness», «how much does a barbell weigh without weights», «how much does a barbell weigh on a smith machine», «how much does a barbell weigh without plates», «how much does a barbell weigh by itself», «how much does a barbell weigh at crunch fitness», «how much does a barbell weigh in lbs», «how much does a barbell weigh on its own».
- **Q22** `how much do plates weigh` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+much+do+plates+weigh), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+much+do+plates+weigh): 10 sugerencias distintas; candidatas: «how much do plates weigh on gym machines», «how much do plates weigh at the gym»; 8 de otro tema o ambiguas.
- **Q23** `what is rpe` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+is+rpe), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+is+rpe): 12 sugerencias distintas; candidatas: «what is rpe», «what is rpe in exercise», «what is rpe in lifting»; del tema y sin tabular: «what is rpe in weight training», «what is rpe in workout», «what is rpe in weightlifting», «what is rpe in gym», «what is rpe in fitness»; 4 de otro tema o ambiguas.
- **Q24** `what is rir` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+is+rir), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+is+rir): 13 sugerencias distintas; candidatas: «what is rir», «what is rir in workout», «what is rir in lifting»; del tema y sin tabular: «what is rir in weightlifting», «what is rir in fitness», «what is rir in gym terms»; ya en las tablas: «what is rir in gym»; 6 de otro tema o ambiguas.
- **Q25** `how to calculate rpe` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+calculate+rpe), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+calculate+rpe): 10 sugerencias distintas; candidatas: «how to calculate rpe», «how to calculate rpe lifting», «how to calculate rpe weightlifting»; del tema y sin tabular: «how to calculate rpe in powerlifting», «how to calculate rpe 7», «how to calculate rpe scale», «how to calculate rpe 8», «how to calculate rpe 5»; 2 de otro tema o ambiguas.
- **Q26** `how many sets per` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+many+sets+per), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+many+sets+per): 10 sugerencias distintas; candidatas: «how many sets per muscle group per week», «how many sets per workout», «how many sets per muscle group»; del tema y sin tabular: «how many sets per week per muscle», «how many sets per exercise», «how many sets per muscle group per workout», «how many sets per week for muscle growth», «how many sets per week for hypertrophy», «how many sets per week», «how many sets per exercise for muscle growth».
- **Q27** `how many reps to` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+many+reps+to), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+many+reps+to): 15 sugerencias distintas; candidatas: «how many reps to do to build muscle», «how many reps to build strength», «how many reps to build muscle mass»; del tema y sin tabular: «how many reps to do», «how many reps to build strength not size», «how many reps to get a pump», «how many reps to tone arms», «how many reps to maintain muscle», «how many reps to do on leg press», «how many reps to do at the gym», «how many reps to build biceps», «how many reps to failure», «how many reps to do for hypertrophy»; 2 de otro tema o ambiguas.
- **Q28** `how many days a week should i` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+many+days+a+week+should+i), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+many+days+a+week+should+i): 11 sugerencias distintas; candidatas: «how many days a week should i workout», «how many days a week should i go to the gym», «how many days a week should i lift weights»; del tema y sin tabular: «how many days a week should i do abs», «how many days a week should i train abs», «how many days a week should i strength train», «how many days a week should i exercise»; 4 de otro tema o ambiguas.
- **Q29** `is full body or` (2026-12-04, 07:40 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=is+full+body+or), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=is+full+body+or): 9 sugerencias distintas; candidatas: «is full body or ppl better», «is full body or split workout better», «is full body or split better»; del tema y sin tabular: «is full body or split more effective», «is full body or upper lower better», «is full body or upper lower split better»; 1 sin forma de pregunta; 2 de otro tema o ambiguas.
- **Q30** `how often should i increase weight` (2026-12-04, 07:41 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+often+should+i+increase+weight), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+often+should+i+increase+weight): 7 sugerencias distintas; candidatas: «how often should i increase weight at the gym», «how often should i increase weight», «how often should i increase weight when lifting»; del tema y sin tabular: «how often should i increase weight for progressive overload», «how often should i increase weight on bench press», «how often should i increase weight on bicep curls», «should i increase weight every week».
- **Q31** `how to progressive overload` (2026-12-04, 07:41 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+progressive+overload), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+progressive+overload): 11 sugerencias distintas; candidatas: «how to progressive overload», «how to progressive overload abs», «how to progressive overload bench press»; del tema y sin tabular: «how to progressive overload push ups», «how to progressive overload calisthenics», «how to progressive overload leg raises», «how to progressive overload pull ups», «how to progressive overload hanging leg raises», «how to progressive overload in gym», «how to progressive overload at home», «how to progressive overload properly».
- **Q32** `how fast should i progress` (2026-12-04, 07:41 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+fast+should+i+progress), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+fast+should+i+progress): 10 sugerencias distintas; candidatas: «how fast should i progressive overload», «how fast should i progress in the gym», «how fast should i progress on bench»; del tema y sin tabular: «how fast should i see progress in the gym», «how fast should you progressive overload», «how fast should you progress weights», «how fast should deadlift progress»; 3 de otro tema o ambiguas.
- **Q33** `how to keep a workout log` (2026-12-04, 07:41 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+keep+a+workout+log), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+keep+a+workout+log): 10 sugerencias distintas; candidatas: «how to keep a workout log», «how to make a workout log», «how to keep a training log»; del tema y sin tabular: «how to make a workout log on excel», «how to make a workout log book», «how to keep a gym log», «how to keep a workout journal», «how to make a workout tracker in google sheets», «how to make a workout journal», «how to make a workout tracker in excel».
- **Q34** `should i track my workouts` (2026-12-04, 07:41 UTC). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=should+i+track+my+workouts), [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=should+i+track+my+workouts): 10 sugerencias distintas; candidatas: «should i track my workouts», «should i track my workouts reddit», «how do i track my workouts»; del tema y sin tabular: «do i need to track my workouts», «do i have to track my workouts»; 5 de otro tema o ambiguas.

### Wikipedia

Visitas mensuales de usuarios, de todos los accesos, de 2021-12 a 2026-11. Primero se resolvió cada título a su artículo canónico: «Weight training» redirige a «Strength training» (V5 y V6 son el mismo artículo).

- **V1** `es.wikipedia.org/Entrenamiento_con_pesas` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/es.wikipedia/all-access/user/Entrenamiento_con_pesas/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 1,12 · 0,94 · 1,19 · 1,39 · 1,41. Septiembre: 0,91 · 0,84 · 1,08 · 0,61 · 0,91.
- **V2** `es.wikipedia.org/Gimnasio` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/es.wikipedia/all-access/user/Gimnasio/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 0,65 · 0,75 · 2,08 · 1,097 · 1,43. Septiembre: 1,35 · 1,06 · 0,60 · 0,85 · 1,03.
- **V3** `es.wikipedia.org/Culturismo` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/es.wikipedia/all-access/user/Culturismo/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 0,83 · 0,93 · 1,31 · 1,25 · 1,06. Septiembre: 1,13 · 0,99 · 0,76 · 1,03 · 1,12.
- **V4** `es.wikipedia.org/Entrenamiento_de_fuerza` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/es.wikipedia/all-access/user/Entrenamiento_de_fuerza/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 0,81 · 1,04 · 0,75 · 1,84 · 1,17. Septiembre: 0,89 · 0,85 · 0,91 · 0,81 · 1,07.
- **V5** `en.wikipedia.org/Weight_training` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Strength_training/monthly/2021120100/2026113000); el título pedido redirige a «Strength training». 60 meses. Índice de enero 2022–2026: 1,09 · 1,00 · 0,97 · 1,75 · 1,60. Septiembre: 0,99 · 0,97 · 1,11 · 0,82 · 0,90.
- **V6** `en.wikipedia.org/Strength_training` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Strength_training/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 1,09 · 1,00 · 0,97 · 1,75 · 1,60. Septiembre: 0,99 · 0,97 · 1,11 · 0,82 · 0,90.
- **V7** `en.wikipedia.org/Progressive_overload` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Progressive_overload/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 1,35 · 1,53 · 0,98 · 1,43 · 1,57. Septiembre: 0,97 · 0,83 · 0,86 · 0,92 · 0,90.
- **V8** `en.wikipedia.org/One-repetition_maximum` (2026-12-04, 07:41 UTC). [visitas](https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/One-repetition_maximum/monthly/2021120100/2026113000). 60 meses. Índice de enero 2022–2026: 1,21 · 1,15 · 1,18 · 1,48 · 1,11. Septiembre: 0,90 · 0,89 · 0,88 · 0,81 · 0,70.
