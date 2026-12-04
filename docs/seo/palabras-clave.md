# Palabras clave: qué busca la gente

Datos del 29/11/2026: 56 búsquedas en español (España y México) y 52 en inglés (Estados Unidos y Reino Unido).
No hay volúmenes: cada nivel es una estimación («est.») del autocompletado de Google y, para la dificultad, de un buscador que no es Google.
Poca competencia solo se ve en una búsqueda, «diario de entrenamiento gym», de volumen Baja. Lo mejor con volumen es Alta con dificultad Media (est.), es decir, 4 competidores o más sin demostrar que sea alta: sin los ejercicios, 6 búsquedas en español y 12 en inglés.
Sin dificultad medida: 18 de las 29 búsquedas en español de volumen Alta o Media y, en inglés, entre otras, «plate calculator», «gym tracker» y «hevy alternative».
RackMath ya junta en inglés calculadora de discos y un registro que se puede usar sin cuenta, aunque pide crear una (probado con una serie); en las webs en español abiertas no se ha visto nada igual. Falta el Planificador: está al final.

## Cómo se ha hecho

| Fuente | Estado | Qué dio (29/11/2026) |
| --- | --- | --- |
| Autocompletado de Google (`suggestqueries.google.com`) | Usada | Sugerencias por país. Única fuente del volumen |
| [Ayuda de Google sobre Autocompletar](https://support.google.com/websearch/answer/7368877?hl=es) (A0) | Usada | Qué reflejan las sugerencias |
| Buscador `WebSearch` del asistente, índice de EE. UU. | Usada | Quién responde cada búsqueda, en dos pasadas. **No es el orden de Google** |
| Mapas del sitio y páginas públicas | Usadas | Competencia y secciones por tema |
| Resultados de Google (`google.com/search`) | Bloqueada | Sin JavaScript no muestra resultados; un navegador sin interfaz recibió un captcha. `robots.txt` prohíbe `/search`. Sin «Otras preguntas de los usuarios» |
| Google Trends | Parcial | El 29/11/2026, 429 en `/trends/explore` y su API; 429 en un reintento al final. El 04/12/2026 dio 2 de 8 comparaciones (España y México): [`tendencias-y-preguntas.md`](tendencias-y-preguntas.md#cómo-se-ha-hecho) |
| Planificador de palabras clave | No usada | Necesita la cuenta de Google Ads del dueño |
| Resultados de DuckDuckGo | Bloqueada | 202 con página de desafío |
| Resultados de Bing | Descartada | Su [`robots.txt`](https://www.bing.com/robots.txt) prohíbe `/search`, como el de Google; además, en el sondeo previo mezcló resultados de otro tema |
| soypowerlifter.com | Bloqueada | 403; no se ha abierto |
| fitbod.me | Bloqueada | 403 en la portada |
| bodybuilding.com | No usada | 403 en el sondeo previo; al repetirlo redirige a su tienda. No se ha abierto nada más |
| hsnstore.com y la calculadora de discos de exrx.net | No usadas | 403 en el sondeo previo; al repetir la petición respondieron 200. No se usa nada de sus páginas; salen como resultados del buscador |
| fitgeneration.es | Parcial | `robots.txt` responde 403, así que no se ha mirado su mapa; las páginas abiertas respondieron 200 |

### Cómo se estima el volumen

Google dice que las predicciones reflejan búsquedas reales y que también dependen del idioma, el lugar, el interés reciente y el historial (A0).
Cada búsqueda se pidió escrita al 50 %, al 75 % y entera, en dos países.
«Aparece tal cual» significa que se sugiere en alguno de los tres pasos.
Se cuentan las **extensiones del tema**: sugerencias, al pedirla entera, que contienen todas sus palabras y añaden algo, quitando a mano las de otro significado (máximo 10 por país).
«Anticipo» es la parte más corta con la que ya se sugiere.

- **Alta:** aparece tal cual y tiene 8 extensiones o más en los dos países; o aparece al 50 % o 75 % en los dos con 6 o más.
- **Media:** aparece tal cual con 3 a 7 en algún país, o cumple Alta solo en uno.
- **Baja:** aparece tal cual, o tiene 1 o 2 extensiones, sin llegar a Media.
- **Sin señal:** ni cuenta tal cual ni tiene extensiones del tema en ningún país. No significa cero búsquedas.

Además:

- Son de otra cosa las sugerencias que llevan a un reloj, un anillo o la función de un aparato (Apple Watch, Garmin, Oura, Whoop, Samsung Health, Fitbit, o el iPhone en «cómo registrar…»). El sistema del móvil en una búsqueda de app (iPhone, Android, iOS) no. «Without apple watch» se queda: pide hacerlo sin reloj.
- Si más de la mitad de las sugerencias (sumando los dos países, sin contar la propia búsqueda) son de otra cosa, que la búsqueda aparezca tal cual no cuenta. Pasa en «cómo registrar entrenamientos», «calculadora de discos», «rir», «5x5» (los dos idiomas), «cuánto peso subir cada semana», «gym log», «how to track workouts», «rir calculator» y «how much weight to increase each week».
- Si la búsqueda no cuenta tal cual (no aparece, o pasa lo anterior) pero tiene 3 extensiones o más y ningún país con 1 o 2, queda en Media («rutina push pull legs», «rir calculator»).

Límites: mide cuánto se completa una frase, no cuántas veces se busca. Penaliza las búsquedas largas. El singular y el plural cuentan aparte. Los niveles de español y de inglés **no son comparables**.

### Cómo se estima la dificultad

Cada búsqueda se consultó una vez; las que daban nivel se repitieron entre 48 y 63 minutos después (una de ellas, «sobrecarga progresiva», lo ha perdido al revisar una marca). De cada pasada se miran los 10 primeros sitios distintos (dos direcciones de la misma organización cuentan una vez).

- **Útil:** enlace del tema y en el idioma de la búsqueda (marcado a mano). El tema se toma en sentido amplio: una página de entrenamiento relacionada cuenta aunque no trate justo de lo buscado. Si el título y la dirección no aclaran de qué trata, se da por útil. No lo es lo que se ve que trata de otra cosa (una página de voces para texto hablado) ni lo que no es una página (una respuesta de datos). Tampoco cuentan las tablas, plantillas o preguntas de gimnasio metidas en la web de una organización ajena (una universidad, un transporte público, un club de coches…), que parecen inyectadas.
- **Competidor:** un sitio útil que no sea tienda de apps, centro de ayuda ni mercado. Los competidores se cuentan en dos grupos:
  - **dedicados:** su título o dirección dice lo buscado con esa intención. Se decide con un patrón escrito por búsqueda, el mismo criterio en los dos idiomas: «calculadora» pide una calculadora; «tabla» o «chart», una tabla (en RPE vale la escala); «qué es», una definición, guía o entrada de enciclopedia; si la búsqueda dice «rutina», «routine» o «workout», pide también esa palabra o una equivalente; «cómo», cómo hacerlo. Los patrones se fijaron con los resultados de la primera pasada a la vista;
  - **otros del tema:** el resto. Pueden responder la búsqueda sin decirlo en el título, o llegar sin un título que lo aclare; por eso el número de dedicados es un mínimo.
- **Alta:** 7 dedicados o más y entre ellos al menos 2 sitios especializados cuyo mapa tiene una portada de sección de ese tema (calculadoras, rutinas, ejercicios o técnica, alternativas, RPE y RIR, o progresión; identificadores S). Entradas sueltas y etiquetas no cuentan. Tiendas, marcas de material y medios generales no cuentan como especialistas.
- **Baja:** 3 dedicados o menos **y además** 3 otros del tema o menos. Solo lo cumple «diario de entrenamiento gym», de volumen Baja.
- **Media:** todo lo demás: hay al menos 4 competidores y no se ha demostrado que la competencia sea alta. No es un punto intermedio medido: puede ser alta.
- **Sin nivel en una pasada:** menos de 8 sitios útiles entre los 10, o menos del 60 % de los 10 primeros enlaces útiles.
- El nivel vale solo si las dos pasadas dan el mismo. Si no, **Sin dato**.
- **No mirada:** no se hizo la consulta (solo en búsquedas de volumen Baja o Sin señal).

Límites:

- **No se puede afirmar poca competencia en ninguna búsqueda de volumen Alta o Media.** De las repetidas con nivel, 10 tienen 3 dedicados o menos en alguna pasada, y todas menos «diario de entrenamiento gym» tienen además 4 o más otros del tema.
- Las tiendas y los mercados no cuentan como competidores, así que las búsquedas de apps y de plantillas parecen más fáciles de lo que son. Las de apps quedan casi todas Sin dato porque las tiendas llenan los resultados.
- La regla no pesa la autoridad. Una «Media» llena de grandes medios de salud puede ser en la práctica muy difícil.
- Hay niveles que dependen de un solo resultado. Tienen justo 8 sitios útiles en alguna pasada «qué es 1rm», «rutina torso pierna 4 días», «cuánto peso levantar», «workout log template», «printable workout log», «1rm percentage chart» y «rpe to rir»: con uno menos quedarían en Sin dato. A «sobrecarga progresiva» le pasa ya: se queda en 7, porque el octavo era la página de voces.
- Un resultado dudoso se ha contado: sin una página de Google Sites que parece publicidad, «1rm percentage chart» quedaría en Sin dato.
- La única Baja está en el borde: «diario de entrenamiento gym» tiene 3 otros del tema, el máximo, dos de ellos sin título que aclare de qué tratan; con la respuesta de datos del periódico, que no cuenta, sería Media.
- El buscador se miró en un solo día. Se repitieron 49 consultas («push pull legs» vale para los dos idiomas y sale en dos líneas B): en 20 la lista salió idéntica enlace por enlace, las otras 29 compartían de media el 84 % de los enlaces, y las dos pasadas acabaron igual en 47 de las 49 búsquedas repetidas (en una de esas 47 no hay nivel en ninguna). Una hora de diferencia en el mismo índice no dice cuánto cambiará en días o semanas.

### Prioridad

Se pide primero mucho volumen y poca competencia, en este orden de pares volumen/dificultad: Alta/Baja, Media/Baja, Alta/Media, Media/Media, Baja/Baja, Alta/Alta, Media/Alta, Baja/Media, Baja/Alta. Después las «Sin dato» o «No mirada» y al final las «Sin señal».
Hoy solo una búsqueda tiene dificultad Baja, y su volumen también es Baja; así que el primer par que se da es Alta/Media: el orden sale sobre todo del volumen y de dejar detrás las claramente altas.
Hay muchos empates. Los rompen el orden de los temas (Herramienta, 1RM, Porcentajes, Discos, RPE y RIR, Rutinas, Progresión) y, dentro de un tema, el anticipo: ninguno de los dos mide competencia.
Los ejercicios van los últimos, como pide `PENDIENTES.md`.
La tabla se agrupa por tema, empezando por el tema con la mejor fila; el número P es la prioridad en todo el idioma, así que dentro de la tabla no va seguido.

## Nuestras páginas

| ID | Página | Estado |
| --- | --- | --- |
| W1 | Portada | Existe en español; en inglés, fases 3 y 5 |
| W2 | Instalar en el móvil | Fase 5 |
| W3 | Calculadora de 1RM | Fase 5 |
| W4 | Calculadora de discos | Fase 5 |
| W5 | Calculadora de porcentajes del 1RM | Fase 5 |
| W6 | Calculadora de RPE y RIR | Fase 5 |
| R1 | Rutina full body 3 días | Fase 5 |
| R2 | Rutina torso-pierna 4 días | Fase 5 |
| R3 | Rutina push pull legs | Fase 5 |
| R4 | Rutina 5x5 | Fase 5 |
| G1 | Guía: sobrecarga progresiva | Fase 5 |
| G2 | Guía: cuánto peso levantar y cuándo subirlo | Fase 5 |
| G3 | Guía: cómo apuntar los entrenos | Fase 5 |
| N1 | Plantilla de registro (hoja de cálculo, PDF para imprimir) | Nueva, sugerida por los datos |
| N2 | Rutina para principiantes | Nueva |
| N3 | Rutina de gimnasio para mujer | Nueva |
| N4 | Alternativa a Hevy y Strong | Nueva |
| E1 | Guías de ejercicios | No prevista en la fase 5; la última |

La app de hoy no tiene calculadoras de 1RM, discos, porcentajes ni RPE.

## Búsquedas en español

En la columna «Evidencia», los dos números son las extensiones del tema en cada país; los códigos A y B remiten a la sección «Evidencia».

| Prioridad | Tema | Búsqueda | Volumen (est.) | Dificultad (est.) | Intención | Página | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | 1RM | qué es 1rm | Alta (est.) | Media (est.) | aprender | W3 | 9 ES / 9 MX · A27 · B15 |
| P10 | 1RM | calculadora 1rm | Alta (est.) | Alta (est.) | calcular | W3 | 9 ES / 9 MX · A18 · B9. Semilla |
| P13 | 1RM | calculadora 1rm press banca | Baja (est.) | Media (est.) | calcular | W3 | 1 ES / 1 MX · A21 · B12 |
| P23 | 1RM | calculadora 1rm peso muerto | Baja (est.) | No mirada | calcular | W3 | 1 ES / 1 MX · A23 |
| P24 | 1RM | calculadora 1rm sentadilla | Baja (est.) | No mirada | calcular | W3 | 0 ES / 0 MX · A22 |
| P25 | 1RM | calculadora 1rm dominadas | Baja (est.) | No mirada | calcular | W3 | 0 ES / 0 MX · A24 |
| P26 | 1RM | fórmula epley | Alta (est.) | Sin dato | aprender | W3 | 9 ES / 9 MX · A25 · B13. El buscador solo dio la maniobra de Epley |
| P27 | 1RM | fórmula brzycki | Alta (est.) | Sin dato | aprender | W3 | 8 ES / 8 MX · A26 · B14 |
| P28 | 1RM | calculadora rm | Alta (est.) | Sin dato | calcular | W3 | 9 ES / 8 MX · A19 · B10 |
| P29 | 1RM | calcular rm | Media (est.) | Sin dato | calcular | W3 | 7 ES / 7 MX · A20 · B11 |
| P2 | Rutinas | rutina torso pierna | Alta (est.) | Media (est.) | aprender | R2 | 9 ES / 9 MX · A41 · B28. Semilla |
| P3 | Rutinas | rutina torso pierna 4 días | Alta (est.) | Media (est.) | aprender | R2 | 9 ES / 9 MX · A42 · B29 |
| P4 | Rutinas | rutina gym mujer | Alta (est.) | Media (est.) | aprender | N3 | 8 ES / 8 MX · A48 · B34 |
| P5 | Rutinas | rutina de gimnasio | Alta (est.) | Media (est.) | aprender | N2 | 9 ES / 9 MX · A49 · B35. Intención amplia |
| P8 | Rutinas | rutina gym principiante | Media (est.) | Media (est.) | aprender | N2 | 4 ES / 6 MX · A47 · B33 |
| P40 | Rutinas | rutina full body 3 días | Alta (est.) | Sin dato | aprender | R1 | 9 ES / 9 MX · A40 · B27. Semilla |
| P41 | Rutinas | push pull legs | Alta (est.) | Sin dato | aprender | R3 | 9 ES / 9 MX · A43 · B30. Semilla. El buscador solo dio páginas en inglés |
| P42 | Rutinas | rutina 5x5 | Alta (est.) | Sin dato | aprender | R4 | 9 ES / 9 MX · A46 · B32 |
| P43 | Rutinas | rutina push pull legs | Media (est.) | Sin dato | aprender | R3 | 10 ES / 10 MX · A44 · B31. No aparece tal cual: Media como máximo |
| P52 | Rutinas | 5x5 | Sin señal (est.) | No mirada | aprender | R4 | 0 ES / 0 MX · A45. Semilla. Doble sentido: medidas, cubo, zanahoria |
| P6 | Progresión | cuánto peso levantar | Alta (est.) | Media (est.) | aprender | G2 | 9 ES / 9 MX · A53 · B37 |
| P44 | Progresión | sobrecarga progresiva | Alta (est.) | Sin dato | aprender | G1 | 7 ES / 7 MX · A50 · B36. Semilla |
| P45 | Progresión | cuándo subir peso en el gimnasio | Baja (est.) | No mirada | aprender | G2 | 0 ES / 0 MX · A52 |
| P53 | Progresión | cuánto peso subir cada semana | Sin señal (est.) | No mirada | aprender | G2 | 0 ES / 0 MX · A51. Semilla. Sugiere el peso de un bebé |
| P7 | Herramienta | plantilla entrenamiento gym | Media (est.) | Media (est.) | herramienta | N1 | 5 ES / 5 MX · A15 · B7 |
| P9 | Herramienta | diario de entrenamiento gym | Baja (est.) | Baja (est.) | herramienta | N1 | 2 ES / 2 MX · A12 · B6 |
| P11 | Herramienta | registro de entrenamiento gym | Baja (est.) | Media (est.) | herramienta | W1 | 1 ES / 1 MX · A11 · B5 |
| P12 | Herramienta | cómo registrar entrenamientos | Baja (est.) | Media (est.) | aprender | G3 | 1 ES / 1 MX · A17 · B8. Las sugerencias de iPhone y Apple Watch no cuentan (A126) |
| P15 | Herramienta | app para apuntar pesos gym gratis | Baja (est.) | Sin dato | herramienta | W1 | 0 ES / 0 MX · A4 · B2 |
| P16 | Herramienta | app gym gratis | Alta (est.) | Sin dato | herramienta | W1 | 9 ES / 9 MX · A8 · B4. Genérica (también rutinas y ejercicios): no decide el orden de W1 |
| P17 | Herramienta | app para registrar entrenamientos | Media (est.) | Sin dato | herramienta | W1 | 5 ES / 5 MX · A6 · B3 |
| P18 | Herramienta | app para registrar entrenamientos gym | Baja (est.) | No mirada | herramienta | W1 | 2 ES / 2 MX · A7 |
| P19 | Herramienta | app para apuntar pesos gym | Baja (est.) | Sin dato | herramienta | W1 | 2 ES / 2 MX · A3 · B1 |
| P20 | Herramienta | app para anotar pesos gym | Baja (est.) | No mirada | herramienta | W1 | 1 ES / 1 MX · A5 |
| P21 | Herramienta | registro de entrenamiento excel | Baja (est.) | No mirada | herramienta | N1 | 0 ES / 0 MX · A13 |
| P22 | Herramienta | registro de entrenamiento pdf | Baja (est.) | No mirada | herramienta | N1 | 1 ES / 1 MX · A14 |
| P46 | Herramienta | app para apuntar series gimnasio | Sin señal (est.) | No mirada | herramienta | W1 | 0 ES / 0 MX · A1. Semilla. «Series» sugiere series de TV (A109) |
| P47 | Herramienta | registro de entrenamiento online | Sin señal (est.) | No mirada | herramienta | W1 | 0 ES / 0 MX · A2. Semilla |
| P48 | Herramienta | app gimnasio sin descargar | Sin señal (est.) | No mirada | herramienta | W2 | 0 ES / 0 MX · A9 |
| P49 | Herramienta | app gym sin registro | Sin señal (est.) | No mirada | herramienta | W1 | 0 ES / 0 MX · A10 |
| P50 | Herramienta | alternativa a hevy | Sin señal (est.) | No mirada | herramienta | N4 | 0 ES / 0 MX · A16 |
| P14 | Porcentajes | tabla porcentajes 1rm | Baja (est.) | Media (est.) | calcular | W5 | 0 ES / 0 MX · A29 · B16 |
| P30 | Porcentajes | calculadora de porcentajes rm | Baja (est.) | No mirada | calcular | W5 | 0 ES / 0 MX · A28 |
| P31 | Discos | peso de la barra olímpica | Media (est.) | Sin dato | aprender | W4 | 5 ES / 5 MX · A33 · B20 |
| P32 | Discos | calculadora de discos gym | Baja (est.) | Sin dato | calcular | W4 | 0 ES / 0 MX · A31 · B18 |
| P33 | Discos | calculadora de discos | Baja (est.) | Sin dato | calcular | W4 | 2 ES / 2 MX · A32 · B19. Doble sentido: 6 de 8 sugerencias son de discos duros |
| P51 | Discos | calculadora de discos barra | Sin señal (est.) | Sin dato | calcular | W4 | 0 ES / 0 MX · A30 · B17. Semilla |
| P34 | RPE y RIR | qué es rir en el gym | Alta (est.) | Sin dato | aprender | W6 | 6 ES / 6 MX · A36 · B23 |
| P35 | RPE y RIR | rpe y rir | Alta (est.) | Sin dato | aprender | W6 | 7 ES / 7 MX · A39 · B26 |
| P36 | RPE y RIR | rir | Baja (est.) | Sin dato | aprender | W6 | 3 ES / 1 MX · A35 · B22. Semilla. Palabra ambigua (A125) |
| P37 | RPE y RIR | qué es rpe en gym | Media (est.) | Sin dato | aprender | W6 | 5 ES / 5 MX · A37 · B24 |
| P38 | RPE y RIR | escala rpe | Alta (est.) | Sin dato | aprender | W6 | 9 ES / 9 MX · A38 · B25 |
| P39 | RPE y RIR | calculadora rpe | Media (est.) | Sin dato | calcular | W6 | 6 ES / 6 MX · A34 · B21. Semilla |
| P54 | Ejercicios | cómo hacer sentadillas | Alta (est.) | Media (est.) | aprender | E1 | 9 ES / 9 MX · A55 · B39. Va al final: PENDIENTES (muchísima competencia) |
| P55 | Ejercicios | cómo hacer press banca | Alta (est.) | Media (est.) | aprender | E1 | 9 ES / 9 MX · A54 · B38. Semilla. Va al final: PENDIENTES (muchísima competencia) |
| P56 | Ejercicios | cómo hacer peso muerto | Alta (est.) | Sin dato | aprender | E1 | 9 ES / 9 MX · A56 · B40. Va al final: PENDIENTES (muchísima competencia) |

## Búsquedas en inglés

| Prioridad | Tema | Búsqueda | Volumen (est.) | Dificultad (est.) | Intención | Página | Evidencia |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | Herramienta | workout log template | Alta (est.) | Media (est.) | herramienta | N1 | 9 US / 9 GB · A69 · B51 |
| P2 | Herramienta | workout log | Alta (est.) | Media (est.) | herramienta | W1 | 7 US / 7 GB · A67 · B49 |
| P3 | Herramienta | printable workout log | Alta (est.) | Media (est.) | herramienta | N1 | 6 US / 6 GB · A70 · B52 |
| P13 | Herramienta | strong app alternative | Media (est.) | Media (est.) | herramienta | N4 | 5 US / 5 GB · A74 · B55 |
| P27 | Herramienta | how to track workouts | Baja (est.) | Media (est.) | aprender | G3 | 2 US / 2 GB · A76 · B56. Casi todas las sugerencias son de relojes y aparatos |
| P28 | Herramienta | workout tracker app free | Media (est.) | Sin dato | herramienta | W1 | 3 US / 3 GB · A63 · B46. Genérica: no decide el orden de W1 |
| P29 | Herramienta | workout tracker google sheets | Media (est.) | Sin dato | herramienta | N1 | 3 US / 3 GB · A71 · B53 |
| P30 | Herramienta | hevy alternative | Alta (est.) | Sin dato | herramienta | N4 | 6 US / 6 GB · A72 · B54 |
| P31 | Herramienta | hevy alternative free | Baja (est.) | No mirada | herramienta | N4 | 2 US / 2 GB · A73 |
| P32 | Herramienta | strong app alternative free | Baja (est.) | No mirada | herramienta | N4 | 0 US / 0 GB · A75 |
| P33 | Herramienta | app to track gym workouts | Media (est.) | Sin dato | herramienta | W1 | 4 US / 4 GB · A59 · B43 |
| P34 | Herramienta | workout log app | Alta (est.) | Sin dato | herramienta | W1 | 7 US / 7 GB · A60 · B44 |
| P35 | Herramienta | workout log app free | Baja (est.) | No mirada | herramienta | W1 | 1 US / 1 GB · A61 |
| P36 | Herramienta | gym log app | Media (est.) | Sin dato | herramienta | W1 | 4 US / 4 GB · A62 · B45 |
| P37 | Herramienta | gym tracker | Alta (est.) | Sin dato | herramienta | W1 | 9 US / 7 GB · A64 · B47. Genérica: no decide el orden de W1 |
| P38 | Herramienta | workout tracker no subscription | Baja (est.) | Sin dato | herramienta | W1 | 1 US / 1 GB · A65 · B48 |
| P39 | Herramienta | workout app no account | Baja (est.) | No mirada | herramienta | W1 | 0 US / 0 GB · A66 |
| P40 | Herramienta | workout log online | Baja (est.) | Sin dato | herramienta | W1 | 2 US / 2 GB · A57 · B41. Semilla |
| P41 | Herramienta | gym log | Baja (est.) | Sin dato | herramienta | W1 | 3 US / 2 GB · A68 · B50. La mayoría de sugerencias son de otra cosa (logotipos, inicio de sesión) |
| P48 | Herramienta | gym tracker without app | Sin señal (est.) | Sin dato | herramienta | W1 | 0 US / 0 GB · A58 · B42. Semilla. Las sugerencias son pulseras de actividad (A127) |
| P4 | 1RM | brzycki formula | Alta (est.) | Media (est.) | aprender | W3 | 9 US / 9 GB · A83 · B63 |
| P5 | 1RM | what is 1rm | Alta (est.) | Media (est.) | aprender | W3 | 9 US / 9 GB · A84 · B64 |
| P14 | 1RM | squat 1rm calculator | Media (est.) | Media (est.) | calcular | W3 | 3 US / 3 GB · A80 · B60 |
| P15 | 1RM | deadlift 1rm calculator | Media (est.) | Media (est.) | calcular | W3 | 5 US / 5 GB · A81 · B61 |
| P18 | 1RM | one rep max calculator | Alta (est.) | Alta (est.) | calcular | W3 | 9 US / 9 GB · A77 · B57. Semilla |
| P19 | 1RM | 1rm calculator | Alta (est.) | Alta (est.) | calcular | W3 | 9 US / 9 GB · A78 · B58 |
| P25 | 1RM | bench press max calculator | Media (est.) | Alta (est.) | calcular | W3 | 5 US / 5 GB · A79 · B59 |
| P42 | 1RM | epley formula | Alta (est.) | Sin dato | aprender | W3 | 8 US / 8 GB · A82 · B62. El buscador solo dio la maniobra de Epley |
| P6 | RPE y RIR | rpe chart | Alta (est.) | Media (est.) | aprender | W6 | 9 US / 9 GB · A89 · B69 |
| P7 | RPE y RIR | reps in reserve | Alta (est.) | Media (est.) | aprender | W6 | 8 US / 8 GB · A91 · B71 |
| P8 | RPE y RIR | rpe to rir | Alta (est.) | Media (est.) | calcular | W6 | 8 US / 8 GB · A92 · B72 |
| P20 | RPE y RIR | rpe calculator | Alta (est.) | Alta (est.) | calcular | W6 | 9 US / 9 GB · A88 · B68 |
| P44 | RPE y RIR | rir calculator | Media (est.) | Sin dato | calcular | W6 | 4 US / 4 GB · A90 · B70. Doble sentido: siniestralidad laboral (OSHA) |
| P45 | RPE y RIR | what is rir in gym | Media (est.) | Sin dato | aprender | W6 | 3 US / 3 GB · A93 · B73 |
| P9 | Rutinas | 5x5 workout | Alta (est.) | Media (est.) | aprender | R4 | 9 US / 9 GB · A99 · B78 |
| P10 | Rutinas | full body workout 3 days a week | Alta (est.) | Media (est.) | aprender | R1 | 7 US / 7 GB · A94 · B74 |
| P21 | Rutinas | upper lower split | Alta (est.) | Alta (est.) | aprender | R2 | 9 US / 9 GB · A95 · B75 |
| P22 | Rutinas | ppl routine | Alta (est.) | Alta (est.) | aprender | R3 | 9 US / 9 GB · A97 · B77 |
| P23 | Rutinas | beginner gym routine | Alta (est.) | Alta (est.) | aprender | N2 | 9 US / 9 GB · A100 · B79 |
| P24 | Rutinas | gym routine for women | Alta (est.) | Alta (est.) | aprender | N3 | 9 US / 9 GB · A101 · B80 |
| P46 | Rutinas | push pull legs | Alta (est.) | Sin dato | aprender | R3 | 9 US / 9 GB · A96 · B76. Semilla |
| P47 | Rutinas | 5x5 | Baja (est.) | No mirada | aprender | R4 | 1 US / 1 GB · A98. Semilla. Doble sentido: trasteros, ruedas, cubo |
| P11 | Progresión | progressive overload | Alta (est.) | Media (est.) | aprender | G1 | 9 US / 9 GB · A102 · B81 |
| P12 | Progresión | when to increase weight | Alta (est.) | Media (est.) | aprender | G2 | 8 US / 9 GB · A104 · B82 |
| P17 | Progresión | how much should i lift | Media (est.) | Media (est.) | aprender | G2 | 7 US / 8 GB · A105 · B83 |
| P49 | Progresión | how much weight to increase each week | Sin señal (est.) | No mirada | aprender | G2 | 0 US / 0 GB · A103 |
| P16 | Porcentajes | 1rm percentage chart | Media (est.) | Media (est.) | calcular | W5 | 4 US / 4 GB · A85 · B65 |
| P26 | Discos | barbell plate calculator | Media (est.) | Alta (est.) | calcular | W4 | 3 US / 3 GB · A87 · B67 |
| P43 | Discos | plate calculator | Alta (est.) | Sin dato | calcular | W4 | 7 US / 7 GB · A86 · B66. Semilla. Doble sentido: matrículas y chapas de metal |
| P50 | Ejercicios | how to bench press | Alta (est.) | Media (est.) | aprender | E1 | 8 US / 9 GB · A106 · B84. Va al final: PENDIENTES (muchísima competencia) |
| P51 | Ejercicios | how to squat | Alta (est.) | Media (est.) | aprender | E1 | 8 US / 9 GB · A107 · B85. Va al final: PENDIENTES (muchísima competencia) |
| P52 | Ejercicios | how to deadlift | Alta (est.) | Media (est.) | aprender | E1 | 9 US / 9 GB · A108 · B86. Va al final: PENDIENTES (muchísima competencia) |

## Competencia

Todo abierto el 29/11/2026. «Idiomas» es lo visto en las páginas abiertas. No hay datos de tráfico de nadie: «tiene página para» no significa que la visiten.

### Apps

| App | Tiene página para | Idiomas | Precio | Cuenta | Sin instalar |
| --- | --- | --- | --- | --- | --- |
| StrengthLog | [1RM](https://www.strengthlog.com/1rm-calculator/), [otras calculadoras](https://www.strengthlog.com/calculators/), [hoja para imprimir](https://www.strengthlog.com/printable-workout-log/), [cómo usar un registro](https://www.strengthlog.com/how-to-effectively-use-a-workout-log-app/), [torso-pierna](https://www.strengthlog.com/strengthlogs-upper-lower-program-4-days-week/), [5x5 Madcow](https://www.strengthlog.com/madcow-5x5/), [programas](https://www.strengthlog.com/training-programs/). C1–C8 | Inglés, sin `hreflang` | Gratis y Premium | Sí, para sincronizar y guardar copia | La calculadora de 1RM sí; el registro es app |
| Hevy | [22 casos de uso en su mapa](https://www.hevyapp.com/use-cases-sitemap.xml), [discos](https://www.hevyapp.com/features/weight-plate-calculator/), [RPE](https://www.hevyapp.com/features/how-to-calculate-rpe/), [nivel de fuerza](https://www.hevyapp.com/strength-level-calculator/), [push pull legs](https://www.hevyapp.com/push-pull-legs-ultimate-guide/), [torso-pierna](https://www.hevyapp.com/upper-lower-split-complete-guide/), [5x5](https://www.hevyapp.com/5x5-workout/), [sobrecarga](https://www.hevyapp.com/progressive-overload/), [importar desde Strong](https://www.hevyapp.com/import/strong/). C9–C17 | Inglés, sin `hreflang` | Gratis con límites y Pro | Sí: [hevy.com](https://hevy.com/) lleva a iniciar sesión | La calculadora de nivel sí; la web de registro pide sesión |
| Strong | [Portada](https://www.strong.app/) y [ayuda](https://help.strongapp.io/); su mapa tiene 5 direcciones y ninguna calculadora ni guía. C18–C21 | Inglés | Gratis y PRO; [la calculadora de discos es PRO](https://help.strongapp.io/article/169-plate-calculator) | Sí: [dice que se pide antes de usarla](https://help.strongapp.io/article/143-strong-account) (texto de 2021, que también avisa de que en iOS puede haber quien no la tenga) | No comprobado: la portada enlaza un [inicio de sesión](https://strong.app/login) que respondió 404 (C64) |
| FitNotes | [Portada](https://www.fitnotesapp.com/), [herramientas](https://www.fitnotesapp.com/workout_tools/): 1RM, discos y porcentajes. C22–C25 | Inglés | Gratis y sin anuncios; apoyo voluntario de pago | [No](https://www.fitnotesapp.com/privacy/) | No: solo Android |

Hevy publica además una [comparativa de precios](https://www.hevyapp.com/hevy-pricing-comparison/) de varias apps (parte interesada, precios del 14/10/2026): al mes, Pro de Hevy 2,99 USD, el de Strong 4,99 y el de StrengthLog 16,90 (C16).

### Calculadoras en inglés

| Sitio | Tiene página para | Idiomas | Precio y cuenta | Qué le falta |
| --- | --- | --- | --- | --- |
| Strength Level | [1RM](https://strengthlevel.com/one-rep-max-calculator), [discos](https://strengthlevel.com/plate-barbell-racking-calculator) y un registro web. C26, C27, C50 | `hreflang` en 7, con español | Calculadoras sin cuenta; el [registro pide cuenta](https://my.strengthlevel.com/login) | Registro sin cuenta |
| Calculator.net | [1RM](https://www.calculator.net/one-rep-max-calculator.html), tres fórmulas; guarda resultados. C28 | Inglés | Sin cuenta | Discos y registro, en esa página |
| RackMath | [Discos](https://rackmath.com/tools/barbell-calculator), [1RM](https://rackmath.com/tools/one-rep-max-calculator), calentamiento, [5x5](https://rackmath.com/workouts/5x5-workout-tracker), push pull legs, 3 programas y [app web](https://www.rackmath.app/) con registro. C29, C30, C51–C53 | Inglés | Gratis y Pro (3,97 USD al mes). El registro se puede usar sin cuenta: al marcar la serie probada pide crear una, la ventana se cierra y la serie queda guardada | En la gratis, la calculadora no cuenta cierres ni un número limitado de discos; importar programas y sincronizar son de Pro. No se ha probado si hay un límite sin cuenta |
| Omni Calculator | [1RM](https://www.omnicalculator.com/sports/one-rep-max) y [press banca](https://www.omnicalculator.com/sports/bench-press). C56, C57 | Inglés y español | Calculadoras sin cuenta | No se ha visto registro ni discos en las páginas abiertas |
| FitnessVolt | [Discos](https://fitnessvolt.com/plate-calculator/), [RPE](https://fitnessvolt.com/rpe-calculator/). C31, C32 | Inglés; su 1RM tiene versión en español (C58) | Sin cuenta | Registro de entrenos en esas páginas |
| Lift Vault | [Discos](https://liftvault.com/resources/barbell-plate-calculator/), con enlaces de afiliado. C33 | Inglés | Sin cuenta | Registro en esa página |
| Arvo | [Entrenador con IA](https://arvo.guru/) que guarda las series, y calculadoras. C34 | Varios, con español | Empieza gratis, con planes de pago; las series se guardan en tu cuenta | Registro sin cuenta |

### Calculadoras en español

| Sitio | Tiene página para | Precio y cuenta | Qué le falta |
| --- | --- | --- | --- |
| Strength Level | [1RM](https://strengthlevel.es/calculadora-de-una-repeticion-maxima), [discos](https://strengthlevel.es/calculadora-de-carga-de-placas) y enlace a su registro. C35, C36, C50 | Calculadoras sin cuenta; el registro pide cuenta | Registro sin cuenta; mezcla «placas» y «discos» |
| Fit Generation | [1RM](https://fitgeneration.es/calculadora/1rm/) y [más calculadoras](https://fitgeneration.es/calculadoras/). C37, C38 | Sin cuenta; pide correo para descargar su diario | Registro en la web |
| Calculadora RM | [1RM](https://calculadorarm.es/) con RIR y 9 páginas por ejercicio, como [press banca](https://calculadorarm.es/calcular-rm-press-banca/). C39, C40 | Sin cuenta | Discos y registro |
| Calculadora Fit | [1RM](https://calculadora-fit.com/calculadora-rm) con Epley, Brzycki, RIR y porcentajes. C41 | Sin cuenta | Discos y registro |
| BilboTeam | [1RM](https://bilboteam.com/calculadora-rm-repeticion-maxima-1rm/). C42 | Calculadora gratis; vende su método (4,99 € al mes en oferta) | Discos y registro |
| Calculover | [Discos](https://calculover.com/es/sports-athletics/weightlifting/plate-loader/). C43 | Sin cuenta | Traducción defectuosa («El completo peso usted quiero en el bar») |
| Arvo | [Discos](https://arvo.guru/es/tools/plate-calculator). C44 | Sin cuenta; promociona su entrenador | Registro sin su app |
| Omni Calculator | [1RM](https://www.omnicalculator.com/es/deportes/calculadora-repeticion-maxima) y [press banca](https://www.omnicalculator.com/es/deportes/calculadora-press-banca). C54, C55 | Sin cuenta | Discos y registro, en esas páginas |
| FitnessVolt | [1RM](https://fitnessvolt.com/calculadora-1rm/) con tabla de porcentajes. C58 | Sin cuenta | Discos y registro, en esa página |
| ENFAF | [1RM](https://enfaf.com/calculadora/calculadora-rm/) con RIR y tabla, [press banca](https://enfaf.com/calculadora/calculadora-1rm-press-banca/) y [powerlifting](https://enfaf.com/calculadora/calculadora-rm-powerlifting/). C59–C61 | Sin cuenta | No se ha visto calculadora de discos en su mapa ni registro en esas páginas |
| Prommer | [1RM](https://prommer.net/es/entrenamiento/calculadoras/fuerza/calculadora-1rm/) con tabla de porcentajes. C62 | Sin cuenta | La [de discos](https://prommer.net/es/entrenamiento/calculadoras/fuerza/calculadora-discos/), que salía en el buscador, responde 410 (C63). Sin registro en la página abierta |
| soypowerlifter.com | No abierta: 403 (C45) | — | — |

### Artículos «mejores apps» en español

| Artículo | Fecha | Apps que nombra | ¿Una web sin cuenta? |
| --- | --- | --- | --- |
| [Fit Generation](https://fitgeneration.es/mejores-apps-gym/) (C46) | 05/07/2025, cambiado el 30/03/2026 | Jefit, Strong, Fitbod, Nike Training Club, «Heavy» (Hevy), Sweat, StrengthLog, PUSH | No señala ninguna; cita una versión web de Jefit sin hablar de cuenta |
| [Digital Trends en español](https://es.digitaltrends.com/celular/apps-de-musculacion/) (C47) | 28/05/2020, cambiado el 06/09/2023 | Strong, Fitness Point, Simple Workout Log, Jefit, Stronglifts, Beginner Workout, Workout Trainer, Workout, You Are Your Own Gym, BodySpace | No señala ninguna; cita una web de Simple Workout Log sin hablar de cuenta |
| [AndroidAyuda](https://androidayuda.com/aplicaciones/listas/entrenar-gimnasio/) (C48) | 09/12/2025 | Jefit, Gym WP, Virtuagym, GYM Generation, Total Fitness, Fitbit Coach, Nike Training Club, Strong, Freeletics, Pocket Workouts y otras | No |

### Otra web sin cuenta

[Workout Tracker Online](https://freetoolonline.com/utility-tools/workout-tracker.html) (C49) funciona en el navegador, sin cuenta, con copia en un archivo. Es una lista de ejercicios que se marcan: ella misma dice que no es un registro de pesos y repeticiones.

### Qué no cubren

- En ninguna de las cuatro apps se ha comprobado un registro web sin cuenta (C1, C10, C20, C25, C64).
- Ninguna de las cuatro tiene páginas en español entre las abiertas.
- En StrengthLog, Hevy y Strong la calculadora de discos se usa dentro de la app (C4, C12, C19). En la lista de calculadoras web de StrengthLog no está (C3).
- Entre las webs de calculadoras, tres ofrecen además un registro: RackMath lo deja usar sin cuenta, aunque pide crear una (C51, probado con una serie); Strength Level y Arvo piden cuenta (C34, C50). Calculator.net guarda resultados de 1RM.
- En español las calculadoras de discos abiertas son tres, una con traducción defectuosa (C36, C43, C44); la cuarta que salía en el buscador ya no existe (C63). Las de 1RM son muchas.
- En las webs en español abiertas no se ha visto ningún registro que funcione sin cuenta.
- Ninguno de los tres artículos en español señala una web que funcione sin cuenta.

## Hipótesis de PENDIENTES.md

| Hipótesis | Resultado | Prueba |
| --- | --- | --- |
| Casi todas son apps que hay que instalar | Confirmada para las apps (Hevy tiene además web con sesión). No vale para las webs de calculadoras | C10, C25, C26–C44, C51–C62 |
| Piden cuenta | Confirmada en StrengthLog, Hevy y Strong. **No** en FitNotes; RackMath la pide, pero deja seguir sin ella (una serie probada) | C1, C10, C20, C24, C51 |
| Esconden la calculadora de discos o el 1RM detrás de pago | Confirmada solo para los discos en Strong. **No** en StrengthLog (discos gratis en la app y 1RM en la web) ni en FitNotes. En Hevy no consta que sea de pago | C2, C4, C12, C13, C19, C23 |
| Hueco: web, gratis, sin cuenta y con todo incluido | **En duda.** En inglés RackMath ya junta calculadoras, programas y un registro web que se puede usar sin cuenta, aunque pide crear una (probado con una serie); importar programas y sincronizar son de Pro. En español no se ha visto en lo abierto ninguna web que lo junte: Strength Level tiene calculadoras y registro, pero este pide cuenta. No es una búsqueda exhaustiva | C29, C30, C34, C50–C53 |
| StrengthLog es buen ejemplo de calculadoras y guías que traen tráfico | Tiene las páginas. El tráfico no se puede comprobar | S1, C2, C3 |
| «Cómo hacer press banca» tiene muchísima competencia | Sin confirmar: sale Alta/Media (est.), y «Media» no demuestra ni poca ni mucha competencia | B38 |
| Enero y septiembre suben | En parte: enero sí en los dos idiomas, con base débil; septiembre no. Ver [`tendencias-y-preguntas.md`](tendencias-y-preguntas.md#hipótesis-enero-y-septiembre-suben) | T1, T2, V1–V8 de [`tendencias-y-preguntas.md`](tendencias-y-preguntas.md#evidencia) |

De la lista semilla, sin señal: «app para apuntar series gimnasio», «registro de entrenamiento online», «calculadora de discos barra», «5x5» en español (ambigua), «cuánto peso subir cada semana» y «gym tracker without app». Con volumen Baja: «workout log online», «rir» y «5x5» en inglés.

## Conclusiones

### Páginas de la fase 5, en orden

Orden: la mejor fila de cada página entre los dos idiomas (par volumen/dificultad); a igualdad, la mejor fila del otro idioma, después el orden de los temas y, en el mismo tema, el número P. Los ejercicios, al final.
Ninguna búsqueda de volumen Alta o Media tiene poca competencia a la vista: el orden es un punto de partida que sale del volumen y de apartar lo claramente difícil. Están empatados en volumen y dificultad los puestos 1 a 2, 4 a 6 y 8 a 11: dentro de cada grupo, el orden no sale de los datos. Además, los puestos 1 y 2 (W3 y G2) se apoyan en búsquedas con justo 8 sitios útiles en alguna pasada («qué es 1rm» y «cuánto peso levantar»): un solo resultado puede moverlos. Antes de escribir una página, conviene mirar sus búsquedas a mano en Google.
W1 se ordena solo por búsquedas concretas: no cuentan «app gym gratis», «gym tracker» ni «workout tracker app free», porque `PENDIENTES.md` descarta competir de frente por «app de gimnasio».
Un puesto bajo por «Sin dato» no quiere decir que la búsqueda sea difícil. «P» es la prioridad en la tabla de su idioma. Los niveles son los estimados de las tablas, como volumen/dificultad.

| N.º | Página | Búsquedas en español | Búsquedas en inglés | Por qué | Estado |
| --- | --- | --- | --- | --- | --- |
| 1 | W3 Calculadora de 1RM, con selector de ejercicio y qué es el 1RM | qué es 1rm (P1), calculadora 1rm, calculadora rm, calcular rm, por ejercicio, Epley, Brzycki | what is 1rm (P5), brzycki formula, one rep max calculator, 1rm calculator, por ejercicio | «Qué es 1RM» y «what is 1rm» son Alta/Media. Las calculadoras generales son Alta/Alta o sin dato: no esperar posiciones pronto | Fase 5 |
| 2 | G2 Cuánto peso levantar y cuándo subirlo | cuánto peso levantar (P6), cuándo subir peso | when to increase weight (P12), how much should i lift | «Cuánto peso levantar» y «when to increase weight» son Alta/Media | Fase 5 |
| 3 | N1 Plantilla de registro | plantilla entrenamiento gym (P7), diario, registro en Excel y PDF | workout log template (P1), printable workout log, google sheets | Alta/Media en inglés y Media/Media en español; «diario de entrenamiento gym», la única con poca competencia, tiene poco volumen (Baja/Baja). Enlaza con la app; compite con sitios de plantillas | Nueva |
| 4 | R2 Torso-pierna 4 días | rutina torso pierna (P2), 4 días | upper lower split (P21) | Alta/Media en español; Alta/Alta en inglés | Fase 5 |
| 5 | N3 Rutina para mujer | rutina gym mujer (P4) | gym routine for women | Alta/Media en español; Alta/Alta en inglés | Nueva |
| 6 | N2 Rutina para principiantes | rutina de gimnasio (P5), rutina gym principiante | beginner gym routine | Alta/Media la búsqueda amplia; conecta con la primera vez de la fase 2 | Nueva |
| 7 | W1 Portada | app para apuntar pesos gym (P19), app para registrar entrenamientos, registro de entrenamiento gym | workout log (P2), workout log app, app to track gym workouts | Se titula con búsquedas concretas. «workout log» es Alta/Media; las de apps no tienen dificultad medida y, sin contar tiendas, parecerían más fáciles de lo que son. Ya existe en español: ajustarla no espera a este puesto | Existe (es) |
| 8 | W6 Calculadora de RPE y RIR | qué es rir en el gym, rpe y rir, escala rpe, calculadora rpe | rpe chart (P6), reps in reserve, rpe to rir, rpe calculator | Alta/Media en inglés. En español hay mucho volumen, pero la dificultad no se pudo medir | Fase 5 |
| 9 | R4 Rutina 5x5 | rutina 5x5 (P42) | 5x5 workout (P9) | Alta/Media en inglés; en español sin dificultad medida | Fase 5 |
| 10 | R1 Full body 3 días | rutina full body 3 días (P40) | full body workout 3 days a week (P10) | Alta/Media en inglés; en español sin dificultad medida | Fase 5 |
| 11 | G1 Sobrecarga progresiva | sobrecarga progresiva (P44) | progressive overload (P11) | «progressive overload» es Alta/Media y responden grandes medios; en español, volumen Alta y dificultad sin medir | Fase 5 |
| 12 | W5 Porcentajes del 1RM | tabla porcentajes 1rm (P14) | 1rm percentage chart (P16) | Media/Media en inglés y Baja/Media en español. Poco volumen en español: puede nacer dentro de W3 | Fase 5 |
| 13 | N4 Alternativa a Hevy y Strong (solo inglés) | sin señal | strong app alternative (P13), hevy alternative | Media/Media y llena de listas; «hevy alternative» tiene mucho volumen y la dificultad sin medir | Nueva |
| 14 | R3 Push pull legs | rutina push pull legs, push pull legs | ppl routine (P22), push pull legs | «ppl routine» es Alta/Alta; el resto, sin dificultad medida | Fase 5 |
| 15 | W4 Calculadora de discos, con el peso de la barra | calculadora de discos gym (P32), peso de la barra olímpica | barbell plate calculator (P26), plate calculator | La única medida es Media/Alta; «plate calculator» (volumen Alta) y las de español quedan sin dato, aunque en español hay calculadoras abiertas (C36, C43, C44). Revisar a mano antes de dejarla tan abajo | Fase 5 |
| 16 | G3 Cómo apuntar los entrenos | cómo registrar entrenamientos (P12) | how to track workouts (P27) | Poco volumen: Baja/Media en los dos. Las sugerencias miran a relojes y móviles | Fase 5 |
| 17 | W2 Instalar en el móvil | sin señal | sin señal | No responde a ninguna búsqueda medida. Se mantiene como ayuda y enlace para compartir | Fase 5 |
| 18 | E1 Guías de ejercicios | press banca, sentadillas, peso muerto | how to bench press, squat, deadlift | Mucho volumen; `PENDIENTES.md` ya prevé muchísima competencia: al final | No prevista |

### Criterios para el nombre

Salen de las búsquedas; los demás criterios de la fase 1 siguen valiendo.

1. **Que no sea «Reps» ni se apoye en «rep».** En español «reps» se completa con Repsol y REPSE (A114); «reps app», con apps para ganar dinero y códigos de invitación (A115, A119).
2. **Probar cada candidato antes de elegirlo:** solo y con «app», en el autocompletado de España, México, Estados Unidos y Reino Unido. Descartarlo si completa hacia otra cosa. Ya pasa: «strong app», en España y México, completa sobre todo a «Strong Apple» (6 de 9 sugerencias en cada país, A116).
3. **Que no se parezca a «liftlog».** Se mezcla con Liftlogic, Liftlogy y apps que ya se llaman así (A118, A122).
4. **Que no sea «gym log».** «Gym log» también lleva a logotipos e inicio de sesión (A123).
5. **Si lleva una palabra descriptiva en los dos idiomas, mejor «gym» que «gimnasio».** En español «app gym» completa hacia apps gratis, rutinas y marcas (A110), y «app gimnasio» hacia gimnasios de una ciudad o cadena (A111). En títulos, «gimnasio» sigue sirviendo («rutina de gimnasio», A49).
6. **Que en español no dependa de «series» ni de «apuntar» a secas.** «App para apuntar» va a horas de trabajo, gastos y series vistas (A109); «cómo apuntar», a trámites (A112). En títulos, decir qué se apunta: «apuntar pesos gym» (A3) o «registrar entrenamientos» (A6).
7. **No hace falta «log» ni «tracker» en el nombre**, pero sí en los textos en inglés: se usan los dos («workout log», A67; «gym tracker», A64). «Workout tracker no» se va a cuadernos y Notion (A124).

**Elegido el 30/11/2026: gymdiary** (`gymdiary.pages.dev`). Cumple 1 y 5 a 7 (5: lleva «gym»). En este estudio no hay sondeos de 2, 3 ni 4 con ese nombre (no es «gym log», el ejemplo de 4).

## Evidencia

Niveles y recuentos salen de los datos del 29/11/2026. Para el volumen, cada enlace de país abre la sugerencia con la búsqueda entera; puede cambiar con el tiempo.

### Autocompletado

- **A0** [Cómo funcionan las predicciones de Autocompletar](https://support.google.com/websearch/answer/7368877?hl=es) (29/11/2026): «reflejan búsquedas reales que se han hecho en Google» y tienen en cuenta idioma, lugar, interés reciente y búsquedas anteriores.

- **A1** `app para apuntar series gimnasio` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+apuntar+series+gimnasio): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+apuntar+series+gimnasio): no aparece, 0 del tema.
- **A2** `registro de entrenamiento online` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=registro+de+entrenamiento+online): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=registro+de+entrenamiento+online): no aparece, 0 del tema.
- **A3** `app para apuntar pesos gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+apuntar+pesos+gym): anticipo 75 %, 2 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+apuntar+pesos+gym): anticipo 75 %, 2 del tema.
- **A4** `app para apuntar pesos gym gratis` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+apuntar+pesos+gym+gratis): anticipo 50 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+apuntar+pesos+gym+gratis): anticipo 50 %, 0 del tema.
- **A5** `app para anotar pesos gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+anotar+pesos+gym): anticipo 50 %, 1 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+anotar+pesos+gym): anticipo 100 %, 1 del tema.
- **A6** `app para registrar entrenamientos` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+registrar+entrenamientos): anticipo 50 %, 5 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+registrar+entrenamientos): anticipo 75 %, 5 del tema.
- **A7** `app para registrar entrenamientos gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+registrar+entrenamientos+gym): anticipo 50 %, 2 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+registrar+entrenamientos+gym): anticipo 75 %, 2 del tema.
- **A8** `app gym gratis` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+gym+gratis): anticipo 50 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+gym+gratis): anticipo 50 %, 9 del tema.
- **A9** `app gimnasio sin descargar` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+gimnasio+sin+descargar): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+gimnasio+sin+descargar): no aparece, 0 del tema.
- **A10** `app gym sin registro` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+gym+sin+registro): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+gym+sin+registro): no aparece, 0 del tema.
- **A11** `registro de entrenamiento gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=registro+de+entrenamiento+gym): anticipo 75 %, 1 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=registro+de+entrenamiento+gym): anticipo 75 %, 1 del tema.
- **A12** `diario de entrenamiento gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=diario+de+entrenamiento+gym): anticipo 50 %, 2 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=diario+de+entrenamiento+gym): anticipo 50 %, 2 del tema.
- **A13** `registro de entrenamiento excel` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=registro+de+entrenamiento+excel): anticipo 75 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=registro+de+entrenamiento+excel): anticipo 75 %, 0 del tema.
- **A14** `registro de entrenamiento pdf` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=registro+de+entrenamiento+pdf): anticipo 75 %, 1 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=registro+de+entrenamiento+pdf): anticipo 75 %, 1 del tema.
- **A15** `plantilla entrenamiento gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=plantilla+entrenamiento+gym): anticipo 100 %, 5 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=plantilla+entrenamiento+gym): anticipo 100 %, 5 del tema.
- **A16** `alternativa a hevy` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=alternativa+a+hevy): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=alternativa+a+hevy): no aparece, 0 del tema.
- **A17** `cómo registrar entrenamientos` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+registrar+entrenamientos): anticipo 100 %, 1 del tema, 2 fuera de tema («como registrar entrenamientos en iphone», «como registrar entrenamientos en apple watch»). [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+registrar+entrenamientos): anticipo 100 %, 1 del tema, 2 fuera de tema («como registrar entrenamientos en iphone», «como registrar entrenamientos en apple watch»). La búsqueda sola no cuenta: 4 de 6 sugerencias son de otra cosa («como registrar entrenamientos en iphone», «como registrar entrenamientos en apple watch»).
- **A18** `calculadora 1rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+1rm): anticipo 100 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+1rm): anticipo 100 %, 9 del tema.
- **A19** `calculadora rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+rm): anticipo 100 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+rm): anticipo 100 %, 8 del tema.
- **A20** `calcular rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calcular+rm): anticipo 100 %, 7 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calcular+rm): anticipo 100 %, 7 del tema.
- **A21** `calculadora 1rm press banca` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+1rm+press+banca): anticipo 50 %, 1 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+1rm+press+banca): anticipo 50 %, 1 del tema.
- **A22** `calculadora 1rm sentadilla` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+1rm+sentadilla): anticipo 50 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+1rm+sentadilla): anticipo 75 %, 0 del tema.
- **A23** `calculadora 1rm peso muerto` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+1rm+peso+muerto): anticipo 50 %, 1 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+1rm+peso+muerto): anticipo 50 %, 1 del tema.
- **A24** `calculadora 1rm dominadas` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+1rm+dominadas): anticipo 75 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+1rm+dominadas): anticipo 75 %, 0 del tema.
- **A25** `fórmula epley` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=f%C3%B3rmula+epley): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=f%C3%B3rmula+epley): anticipo 75 %, 9 del tema.
- **A26** `fórmula brzycki` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=f%C3%B3rmula+brzycki): anticipo 75 %, 8 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=f%C3%B3rmula+brzycki): anticipo 75 %, 8 del tema.
- **A27** `qué es 1rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+1rm): anticipo 100 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+1rm): anticipo 100 %, 9 del tema.
- **A28** `calculadora de porcentajes rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+de+porcentajes+rm): anticipo 100 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+de+porcentajes+rm): anticipo 100 %, 0 del tema.
- **A29** `tabla porcentajes 1rm` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=tabla+porcentajes+1rm): anticipo 100 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=tabla+porcentajes+1rm): anticipo 100 %, 0 del tema.
- **A30** `calculadora de discos barra` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+de+discos+barra): no aparece, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+de+discos+barra): no aparece, 0 del tema.
- **A31** `calculadora de discos gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+de+discos+gym): anticipo 100 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+de+discos+gym): anticipo 75 %, 0 del tema.
- **A32** `calculadora de discos` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+de+discos): anticipo 100 %, 2 del tema, 6 fuera de tema («calculadora de discos duros», «calculadora de discos duros hikvision», «calculadora de discos raid», «calculadora de discos hikvision», «calculadora de discos duros dahua», «calculadora de discos dahua»). [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+de+discos): anticipo 100 %, 2 del tema, 6 fuera de tema («calculadora de discos duros», «calculadora de discos duros hikvision», «calculadora de discos raid», «calculadora de discos hikvision», «calculadora de discos duros dahua», «calculadora de discos dahua»). La búsqueda sola no cuenta: 12 de 16 sugerencias son de otra cosa («calculadora de discos duros», «calculadora de discos duros hikvision», «calculadora de discos raid», «calculadora de discos hikvision», «calculadora de discos duros dahua», «calculadora de discos dahua»).
- **A33** `peso de la barra olímpica` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=peso+de+la+barra+ol%C3%ADmpica): anticipo 50 %, 5 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=peso+de+la+barra+ol%C3%ADmpica): anticipo 50 %, 5 del tema.
- **A34** `calculadora rpe` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=calculadora+rpe): anticipo 100 %, 6 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=calculadora+rpe): anticipo 100 %, 6 del tema.
- **A35** `rir` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rir): anticipo 75 %, 3 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rir): anticipo 75 %, 1 del tema. La búsqueda sola no cuenta: 14 de 18 sugerencias son de otra cosa («rirpf», «rirs urologia», «ririro», «riri williams», «riri», «riruka», «ririsa una chica en 2.5d», «ririro cuentos», «riri rihanna», «riruka bleach», «ririsu waifu»).
- **A36** `qué es rir en el gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+rir+en+el+gym): anticipo 50 %, 6 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+rir+en+el+gym): anticipo 50 %, 6 del tema.
- **A37** `qué es rpe en gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=qu%C3%A9+es+rpe+en+gym): anticipo 75 %, 5 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=qu%C3%A9+es+rpe+en+gym): anticipo 75 %, 5 del tema.
- **A38** `escala rpe` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=escala+rpe): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=escala+rpe): anticipo 100 %, 9 del tema.
- **A39** `rpe y rir` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rpe+y+rir): anticipo 50 %, 7 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rpe+y+rir): anticipo 50 %, 7 del tema.
- **A40** `rutina full body 3 días` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+full+body+3+d%C3%ADas): anticipo 50 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+full+body+3+d%C3%ADas): anticipo 50 %, 9 del tema.
- **A41** `rutina torso pierna` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+torso+pierna): anticipo 50 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+torso+pierna): anticipo 50 %, 9 del tema.
- **A42** `rutina torso pierna 4 días` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+torso+pierna+4+d%C3%ADas): anticipo 50 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+torso+pierna+4+d%C3%ADas): anticipo 50 %, 9 del tema.
- **A43** `push pull legs` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=push+pull+legs): anticipo 50 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=push+pull+legs): anticipo 50 %, 9 del tema.
- **A44** `rutina push pull legs` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+push+pull+legs): no aparece, 10 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+push+pull+legs): no aparece, 10 del tema.
- **A45** `5x5` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=5x5): anticipo 50 %, 0 del tema, 4 fuera de tema («5x5 zanahoria», «5x5 ludwig johnson», «5x5 zanahoria contraindicaciones», «5x5 cubo»). [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=5x5): anticipo 50 %, 0 del tema, 5 fuera de tema («5x5 pulgadas a cm», «5x5 cm», «5x5 zanahoria», «5x5 cubo», «5x5 medida»). La búsqueda sola no cuenta: 20 de 20 sugerencias son de otra cosa («= 25», «5x5x5», «5x5 zanahoria», «5x50», «5x5x5x5», «5x5 ludwig johnson», «5x5 zanahoria contraindicaciones», «5x5x5x5x5», «5x5+5÷5», «5x5 cubo», «5x5 pulgadas a cm», «5x5 cm», «5x5 medida»).
- **A46** `rutina 5x5` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+5x5): anticipo 100 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+5x5): anticipo 75 %, 9 del tema.
- **A47** `rutina gym principiante` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+gym+principiante): no aparece, 4 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+gym+principiante): anticipo 50 %, 6 del tema.
- **A48** `rutina gym mujer` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+gym+mujer): anticipo 75 %, 8 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+gym+mujer): anticipo 50 %, 8 del tema.
- **A49** `rutina de gimnasio` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rutina+de+gimnasio): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rutina+de+gimnasio): anticipo 75 %, 9 del tema.
- **A50** `sobrecarga progresiva` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=sobrecarga+progresiva): anticipo 50 %, 7 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=sobrecarga+progresiva): anticipo 50 %, 7 del tema.
- **A51** `cuánto peso subir cada semana` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1nto+peso+subir+cada+semana): no aparece, 0 del tema, 1 fuera de tema («cuanto debe subir de peso un bebe cada semana»). [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1nto+peso+subir+cada+semana): no aparece, 0 del tema, 1 fuera de tema («cuanto debe subir de peso un bebe cada semana»). La búsqueda sola no cuenta: 2 de 2 sugerencias son de otra cosa («cuanto debe subir de peso un bebe cada semana»).
- **A52** `cuándo subir peso en el gimnasio` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1ndo+subir+peso+en+el+gimnasio): anticipo 50 %, 0 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1ndo+subir+peso+en+el+gimnasio): anticipo 50 %, 0 del tema.
- **A53** `cuánto peso levantar` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=cu%C3%A1nto+peso+levantar): anticipo 100 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=cu%C3%A1nto+peso+levantar): anticipo 100 %, 9 del tema.
- **A54** `cómo hacer press banca` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+hacer+press+banca): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+hacer+press+banca): anticipo 100 %, 9 del tema.
- **A55** `cómo hacer sentadillas` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+hacer+sentadillas): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+hacer+sentadillas): anticipo 75 %, 9 del tema.
- **A56** `cómo hacer peso muerto` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+hacer+peso+muerto): anticipo 75 %, 9 del tema. [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+hacer+peso+muerto): anticipo 75 %, 9 del tema.
- **A57** `workout log online` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+log+online): anticipo 100 %, 2 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+log+online): anticipo 100 %, 2 del tema.
- **A58** `gym tracker without app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+tracker+without+app): no aparece, 0 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+tracker+without+app): no aparece, 0 del tema.
- **A59** `app to track gym workouts` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=app+to+track+gym+workouts): anticipo 75 %, 4 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=app+to+track+gym+workouts): anticipo 75 %, 4 del tema.
- **A60** `workout log app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+log+app): anticipo 75 %, 7 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+log+app): anticipo 75 %, 7 del tema.
- **A61** `workout log app free` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+log+app+free): anticipo 75 %, 1 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+log+app+free): anticipo 75 %, 1 del tema.
- **A62** `gym log app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+log+app): anticipo 75 %, 4 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+log+app): anticipo 75 %, 4 del tema.
- **A63** `workout tracker app free` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+tracker+app+free): anticipo 50 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+tracker+app+free): anticipo 50 %, 3 del tema.
- **A64** `gym tracker` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+tracker): anticipo 75 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+tracker): anticipo 75 %, 7 del tema, 2 fuera de tema («gym tracker discovery», «gym tracker watch»).
- **A65** `workout tracker no subscription` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+tracker+no+subscription): anticipo 75 %, 1 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+tracker+no+subscription): anticipo 75 %, 1 del tema.
- **A66** `workout app no account` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+app+no+account): anticipo 75 %, 0 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+app+no+account): anticipo 75 %, 0 del tema.
- **A67** `workout log` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+log): anticipo 75 %, 7 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+log): anticipo 75 %, 7 del tema.
- **A68** `gym log` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+log): anticipo 100 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+log): anticipo 100 %, 2 del tema. La búsqueda sola no cuenta: 13 de 18 sugerencias son de otra cosa («gym logos», «gym logo ideas», «gym logo design», «gym logix», «gym lights», «gym login», «gym logo», «gym logo png», «gym logo images», «gym logistics»).
- **A69** `workout log template` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+log+template): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+log+template): anticipo 50 %, 9 del tema.
- **A70** `printable workout log` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=printable+workout+log): anticipo 75 %, 6 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=printable+workout+log): anticipo 75 %, 6 del tema.
- **A71** `workout tracker google sheets` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+tracker+google+sheets): anticipo 50 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+tracker+google+sheets): anticipo 50 %, 3 del tema.
- **A72** `hevy alternative` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=hevy+alternative): anticipo 50 %, 6 del tema, 3 fuera de tema («hevy alternative exercises», «hevy alternative garmin», «hevy app alternative exercise»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=hevy+alternative): anticipo 50 %, 6 del tema, 3 fuera de tema («hevy alternative exercises», «hevy alternative garmin», «hevy app alternative exercise»).
- **A73** `hevy alternative free` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=hevy+alternative+free): anticipo 50 %, 2 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=hevy+alternative+free): anticipo 50 %, 2 del tema.
- **A74** `strong app alternative` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=strong+app+alternative): anticipo 75 %, 5 del tema, 1 fuera de tema («strong app - alternative exercises»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=strong+app+alternative): anticipo 75 %, 5 del tema, 1 fuera de tema («strong app - alternative exercises»).
- **A75** `strong app alternative free` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=strong+app+alternative+free): anticipo 50 %, 0 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=strong+app+alternative+free): anticipo 50 %, 0 del tema.
- **A76** `how to track workouts` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+track+workouts): anticipo 75 %, 2 del tema, 7 fuera de tema («how to track workouts on apple watch», «how to track workouts on garmin», «how to track workouts on iphone», «how to track workouts with oura ring», «how to track workouts on garmin vivoactive 5», «how to track workouts on samsung health», «how to track workouts with whoop»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+track+workouts): anticipo 75 %, 2 del tema, 7 fuera de tema («how to track workouts on apple watch», «how to track workouts on garmin», «how to track workouts on garmin vivoactive 5», «how to track workouts on iphone», «how to track workouts with oura ring», «how to track workouts on samsung health», «how to track workouts with fitbit air»). La búsqueda sola no cuenta: 14 de 18 sugerencias son de otra cosa («how to track workouts on apple watch», «how to track workouts on garmin», «how to track workouts on iphone», «how to track workouts with oura ring», «how to track workouts on garmin vivoactive 5», «how to track workouts on samsung health», «how to track workouts with whoop», «how to track workouts with fitbit air»).
- **A77** `one rep max calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=one+rep+max+calculator): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=one+rep+max+calculator): anticipo 50 %, 9 del tema.
- **A78** `1rm calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=1rm+calculator): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=1rm+calculator): anticipo 50 %, 9 del tema.
- **A79** `bench press max calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=bench+press+max+calculator): anticipo 50 %, 5 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=bench+press+max+calculator): anticipo 50 %, 5 del tema.
- **A80** `squat 1rm calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=squat+1rm+calculator): anticipo 50 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=squat+1rm+calculator): anticipo 50 %, 3 del tema.
- **A81** `deadlift 1rm calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=deadlift+1rm+calculator): anticipo 50 %, 5 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=deadlift+1rm+calculator): anticipo 50 %, 5 del tema.
- **A82** `epley formula` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=epley+formula): anticipo 50 %, 8 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=epley+formula): anticipo 50 %, 8 del tema.
- **A83** `brzycki formula` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=brzycki+formula): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=brzycki+formula): anticipo 50 %, 9 del tema.
- **A84** `what is 1rm` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+is+1rm): anticipo 100 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+is+1rm): anticipo 100 %, 9 del tema.
- **A85** `1rm percentage chart` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=1rm+percentage+chart): anticipo 50 %, 4 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=1rm+percentage+chart): anticipo 50 %, 4 del tema.
- **A86** `plate calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=plate+calculator): anticipo 50 %, 7 del tema, 2 fuera de tema («plate calculator dmv», «plate calculator michigan»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=plate+calculator): anticipo 50 %, 7 del tema, 2 fuera de tema («plate calculator michigan», «plate calculator dmv»).
- **A87** `barbell plate calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=barbell+plate+calculator): anticipo 50 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=barbell+plate+calculator): anticipo 50 %, 3 del tema.
- **A88** `rpe calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=rpe+calculator): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=rpe+calculator): anticipo 50 %, 9 del tema.
- **A89** `rpe chart` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=rpe+chart): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=rpe+chart): anticipo 50 %, 9 del tema.
- **A90** `rir calculator` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=rir+calculator): anticipo 50 %, 4 del tema, 2 fuera de tema («osha rir calculator», «rir rate calculator»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=rir+calculator): anticipo 50 %, 4 del tema, 2 fuera de tema («osha rir calculator», «rir rate calculator»). La búsqueda sola no cuenta: 10 de 18 sugerencias son de otra cosa («trir calculator», «trir calculator online», «trir calculator excel», «osha rir calculator», «rir rate calculator»).
- **A91** `reps in reserve` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=reps+in+reserve): anticipo 50 %, 8 del tema, 1 fuera de tema («reps in reserve crossword clue»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=reps+in+reserve): anticipo 50 %, 8 del tema, 1 fuera de tema («reps in reserve crossword clue»).
- **A92** `rpe to rir` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=rpe+to+rir): anticipo 50 %, 8 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=rpe+to+rir): anticipo 50 %, 8 del tema.
- **A93** `what is rir in gym` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=what+is+rir+in+gym): anticipo 75 %, 3 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=what+is+rir+in+gym): anticipo 75 %, 3 del tema.
- **A94** `full body workout 3 days a week` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=full+body+workout+3+days+a+week): anticipo 50 %, 7 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=full+body+workout+3+days+a+week): anticipo 75 %, 7 del tema.
- **A95** `upper lower split` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=upper+lower+split): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=upper+lower+split): anticipo 50 %, 9 del tema.
- **A96** `push pull legs` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=push+pull+legs): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=push+pull+legs): anticipo 50 %, 9 del tema.
- **A97** `ppl routine` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=ppl+routine): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=ppl+routine): anticipo 50 %, 9 del tema.
- **A98** `5x5` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=5x5): anticipo 50 %, 1 del tema, 4 fuera de tema («5x5 storage unit», «5x5 frame», «5x5 wheels», «5x5 rubik's cube»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=5x5): anticipo 50 %, 1 del tema, 5 fuera de tema («5x5 storage unit», «5x5 rubik's cube», «5x5 parity», «5x5 frame», «5x5 parity algorithm»). La búsqueda sola no cuenta: 18 de 20 sugerencias son de otra cosa («= 25», «5x5 storage unit», «5x5.5 wheels», «5x5x5», «5x5 frame», «5x50», «5x5 wheels», «5x5 rubik's cube», «5x5.5 bolt pattern», «5x5 parity», «5x5 parity algorithm»).
- **A99** `5x5 workout` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=5x5+workout): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=5x5+workout): anticipo 50 %, 9 del tema.
- **A100** `beginner gym routine` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=beginner+gym+routine): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=beginner+gym+routine): anticipo 50 %, 9 del tema.
- **A101** `gym routine for women` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+routine+for+women): anticipo 50 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+routine+for+women): anticipo 50 %, 9 del tema.
- **A102** `progressive overload` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=progressive+overload): anticipo 75 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=progressive+overload): anticipo 75 %, 9 del tema.
- **A103** `how much weight to increase each week` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+much+weight+to+increase+each+week): anticipo 100 %, 0 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+much+weight+to+increase+each+week): anticipo 100 %, 0 del tema. La búsqueda sola no cuenta: 14 de 18 sugerencias son de otra cosa («how much weight to gain each week of pregnancy», «how much weight to gain per week pregnancy», «how much weight to gain per week bulking», «how much weight to gain per week», «how much weight to gain by week pregnancy», «how much weight to gain per week third trimester», «how much weight to gain by week 20»).
- **A104** `when to increase weight` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=when+to+increase+weight): anticipo 75 %, 8 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=when+to+increase+weight): anticipo 75 %, 9 del tema.
- **A105** `how much should i lift` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+much+should+i+lift): anticipo 100 %, 7 del tema, 2 fuera de tema («how much should i lift my truck», «how much should i lift my tacoma»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+much+should+i+lift): anticipo 100 %, 8 del tema, 1 fuera de tema («how much should i lift my truck»).
- **A106** `how to bench press` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+bench+press): anticipo 75 %, 8 del tema, 1 fuera de tema («how to bench press gta 6»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+bench+press): anticipo 75 %, 9 del tema.
- **A107** `how to squat` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+squat): anticipo 75 %, 8 del tema, 1 fuera de tema («how to squat truck in gta 6»). [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+squat): anticipo 75 %, 9 del tema.
- **A108** `how to deadlift` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=how+to+deadlift): anticipo 75 %, 9 del tema. [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=how+to+deadlift): anticipo 75 %, 9 del tema.

### Sondeos para el nombre

Todas las sugerencias de una consulta por país.

- **A109** `app para apuntar` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+para+apuntar): «app para apuntar horas de trabajo», «app para apuntar pesos gym gratis», «app para apuntar gastos», «app para apuntar gastos diarios», «app para apuntar lo que comes», «app para apuntar peliculas», «app para apuntar series vistas», «app para apuntar series y peliculas», «app para apuntar pesos gym», «app para apuntar el peso». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+para+apuntar): «app para apuntar gastos diarios», «app para apuntar horas de trabajo», «app para apuntar pesos gym gratis», «app para apuntar gastos», «app para apuntar lo que comes», «app para apuntar peliculas», «app para apuntar pesos gym», «app para apuntar series vistas», «app para apuntar series y peliculas», «app para apuntar el peso».
- **A110** `app gym` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+gym): «app gym», «app gym gratis», «app gymshark», «app gym rutinas», «app gym virtual», «app gymtone», «app gym en casa», «app gymshark en español», «app gym sportclub», «app gymnasium». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+gym): «app gym», «app gym gratis», «app gym rutinas», «app gym sportclub», «app gymshark», «app gymnasium», «app gym virtual», «app gym wp», «app gymtone», «app gym life».
- **A111** `app gimnasio` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=app+gimnasio): «app gimnasio», «app gimnasio gratis», «app gimnasio virtual», «app gimnasio forus», «app gimnasios barcelona», «app gimnasios madrid», «app gimnasios municipales madrid», «app gimnasio virtual neo irun», «app gimnasio campestre». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=app+gimnasio): «app gimnasio», «app gimnasio gratis», «app gimnasio virtual», «app gimnasios barcelona», «app gimnasio campestre», «app gimnasios madrid», «app gimnasio forus», «app gimnasio virtual neo irun», «app gimnasios municipales madrid».
- **A112** `cómo apuntar` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+apuntar): «cómo apuntarse al imserso», «cómo apuntarse en una lista de whatsapp», «cómo apuntarse a los viajes del imserso», «cómo apuntarse al paro», «cómo apuntarse a la ruleta de la suerte», «cómo apuntarse al paro online», «cómo apuntarse a la lista robinson», «cómo apuntarse a la casa de los retos», «cómo apuntarme como demandante de empleo», «cómo apuntarse a los balnearios del imserso». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+apuntar): «cómo apuntar a mi hija a la beca rita cetina», «cómo apuntarme a la beca benito juárez», «cómo apuntar un rifle», «cómo apuntar una mira telescópica», «cómo apuntarse para la beca rita cetina», «cómo apuntarse ala beca rita cetina», «cómo apuntar en la beca rita cetina», «cómo apuntar con el dedo en gta v online», «cómo apuntarme para las casas del bienestar», «cómo apuntar a mi hija a la beca benito juárez».
- **A113** `diario de entrenamiento` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=diario+de+entrenamiento): «diario de entrenamiento», «diario de entrenamiento pdf», «diario de entrenamiento fit generation pdf», «diario de entrenamiento fit generation», «diario de entrenamiento gym», «diario de entrenamiento pdf gratis», «diario de entrenamiento app», «diario de entrenamiento gym pdf», «diario de entrenamiento excel», «diario de entrenamiento amazon». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=diario+de+entrenamiento): «diario de entrenamiento», «diario de entrenamiento pdf», «diario de entrenamiento fit generation pdf», «diario de entrenamiento fit generation», «diario de entrenamiento pdf gratis», «diario de entrenamiento gym», «diario de entrenamiento app», «diario de entrenamiento excel», «diario de entrenamiento gym pdf», «diario de entrenamiento amazon».
- **A114** `reps` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=reps): «repsol», «repsol luz», «repsol clientes», «repsol azuqueca de henares», «repsol guadalajara», «repsol cerca de mí», «repsol atencion al cliente», «repsol puertollano», «repsol luz clientes», «repsol albacete». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=reps): «repse», «repse que es», «repsol», «repse consulta», «repsol facturacion», «repse stps», «repse registro», «repsol moto», «repsol 20w50», «reps».
- **A115** `reps app` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=reps+app): «reps app», «reps app get paid», «reps app review», «reps app download», «reps app for android», «reps app get paid android», «reps application», «reps app strap», «reps app free», «reps app referral code». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=reps+app): «reps app», «reps app get paid», «reps app review», «reps app download», «reps app for android», «reps app get paid android», «reps application», «reps app strap», «reps app free», «reps app referral code».
- **A116** `strong app` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=strong+app): «strong app», «strong app gym», «strong apple», «strong apple sabor», «strong apple life pod que sabor es», «strong apple en español», «strong app api», «strong apple life pod», «strong apple bebida». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=strong+app): «strong app», «strong apple», «strong apple bebida», «strong apple sabor», «strong apple life pod que sabor es», «strong app gym», «strong apple en español», «strong app api», «strong apple life pod».
- **A117** `hevy` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=hevy): «hevy», «hevy app», «hevy app gym», «hevy coach», «hevy pro», «heavy que es», «heavy metal», «hevy apk premium», «hevy garmin», «hevy pro apk». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=hevy): «hevy», «hevy app», «hevy coach», «hevy español», «hevy apk premium», «heavy», «heavy crisis festival», «heavy duty», «hevy app gym», «heavy cream».
- **A118** `liftlog` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=liftlog): «liftlog», «liftlogic yaman», «liftlogic», «liftlogic co sas», «liftlog 100», «liftlogy sp yaman», «liftlogix garage door opener manual», «liftlogix garage door», «liftlogic moving solutions reviews», «liftlog ursus». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=liftlog): «liftlog», «liftlogic», «liftlogic co sas», «liftlogic yaman», «liftlog 100», «liftlogy sp yaman», «liftlogix garage door opener manual», «liftlogix garage door», «liftlogic moving solutions reviews», «liftlog ursus».
- **A119** `reps app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=reps+app): «reps app», «reps app review», «reps app get paid», «reps app earn money», «reps app strap», «reps app reddit», «reps app for android», «reps app download», «reps app referral code», «reps app customer service». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=reps+app): «reps app», «reps app get paid», «reps app earn money», «reps app download», «reps app review», «reps app for android», «reps app get paid android», «reps app for earning», «reps app strap», «reps app download for android».
- **A120** `strong app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=strong+app): «strong app», «strong appetite suppressant», «strong app cost», «strong app login», «strong app review», «strong app workout», «strong app apple watch», «strong appetite», «strong app api», «strong app vs hevy». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=strong+app): «strong app», «strong appetite suppressant», «strong apple id password», «strong app cost», «strong app review», «strong app login», «strong appeal meaning», «strong appetite», «strong app api», «strong app mod apk».
- **A121** `hevy` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=hevy): «hevy», «hevy app», «hevy app review», «hevy workout app», «hevy black friday sale», «hevy login», «hevy vs strong», «heavy cream», «hevy app black friday», «hevy api». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=hevy): «hevy», «hevy app», «hevy app review», «hevy login», «hevy api», «hevy workout app», «hevy coach», «hevy vs strong», «hevy mcp», «hevy pro».
- **A122** `liftlog` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=liftlog): «liftlog», «liftlogic», «liftlogy sp», «liftlogix», «liftlogy pro», «liftlog github», «liftlog app», «liftlogy yaman», «liftlogy», «liftlogic ab». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=liftlog): «liftlog», «liftlogic», «liftlogy sp», «liftlogy pro», «liftlog github», «liftlog app», «liftlogy», «liftlogy yaman», «liftlogic ab», «liftlogix».
- **A123** `gym log` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+log): «gym logos», «gym log», «gym log app», «gym log book», «gym logo ideas», «gym logo design», «gym logix», «gym lights», «gym login», «gym log template». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+log): «gym logo», «gym logo design», «gym log book», «gym logo png», «gym log», «gym logo images», «gym log app», «gym logo ideas», «gym login», «gym logistics».
- **A124** `workout tracker no` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=workout+tracker+no): «workout tracker notebook», «workout tracker notion», «workout tracker notion template», «workout tracker notion template free», «workout tracker notepad», «workout tracker no subscription», «workout tracker notes», «workout tracker notion free», «workout tracking notebook», «workout tracking notion». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=workout+tracker+no): «workout tracker notebook», «workout tracker notion», «workout tracker notion template», «workout tracker notion template free», «workout tracker notepad», «workout tracker no subscription», «workout tracker notes», «workout tracker notion free», «workout tracking notebook», «workout tracking notion».
- **A125** `rir` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=rir): «rir», «rirpf», «rirs urologia», «rir gym», «ririro», «riri williams», «rir 0», «riri», «rir que es», «riruka». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=rir): «ririro», «rir», «ririsa una chica en 2.5d», «riri williams», «rir gym», «riri», «ririro cuentos», «riri rihanna», «riruka bleach», «ririsu waifu».
- **A126** `cómo registrar entrenamientos` (2026-11-29). [ES](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=es&oe=utf-8&q=c%C3%B3mo+registrar+entrenamientos): «como registrar entrenamientos en iphone», «como registrar entrenamientos en apple watch», «como registrar entrenamientos», «como registrar mis entrenamientos». [MX](https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=mx&oe=utf-8&q=c%C3%B3mo+registrar+entrenamientos): «como registrar entrenamientos en iphone», «como registrar entrenamientos en apple watch», «como registrar entrenamientos», «como registrar mis entrenamientos».
- **A127** `gym tracker without app` (2026-11-29). [US](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&oe=utf-8&q=gym+tracker+without+app): «fitness tracker without app», «fitness tracker app without watch», «best fitness tracker without app», «can you track workout without apple watch», «how to track workout without apple watch», «is there an app to track exercise». [GB](https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=gb&oe=utf-8&q=gym+tracker+without+app): «fitness tracker without app», «fitness tracker app without watch», «best fitness tracker without app», «can you track workout without apple watch», «how to track workout without apple watch», «is there an app to track exercise».

### Resultados de búsqueda

Buscador `WebSearch` (índice de EE. UU., no es el orden de Google). «Sitios» son los 10 primeros distintos; «útiles», los que tienen algún enlace del tema y en el idioma; «dedicadas» y «otros del tema», los competidores entre ellos. La segunda pasada solo se hizo si la primera daba nivel.

- **B1** `app para apuntar pesos gym` (2026-11-29). Pasada 1 (08:57 UTC): 2 sitios, 2 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 1 (ulpgc.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B2** `app para apuntar pesos gym gratis` (2026-11-29). Pasada 1 (09:03 UTC): 2 sitios, 2 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 1 (digitaltrends.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B3** `app para registrar entrenamientos` (2026-11-29). Pasada 1 (08:56 UTC): 4 sitios, 4 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 3 (uab.cat, uma.es, ulpgc.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B4** `app gym gratis` (2026-11-29). Pasada 1 (08:56 UTC): 5 sitios, 4 útiles, 5/7 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 3 (digitaltrends.com, fitgeneration.es, gymshark.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B5** `registro de entrenamiento gym` (2026-11-29). Pasada 1 (09:03 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 4 (clickup.com, carepatron.com, fitwill.app, kidshealth.org); otros del tema: 4 (uab.cat, tally.so, ub.edu, fitgeneration.es); da Media. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 4 (clickup.com, carepatron.com, fitwill.app, kidshealth.org); otros del tema: 4 (uab.cat, tally.so, ub.edu, fitgeneration.es); da Media. Resultado: Media (est.), igual en las dos.
- **B6** `diario de entrenamiento gym` (2026-11-29). Pasada 1 (09:03 UTC): 10 sitios, 9 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (vitonica.com, carepatron.com); otros del tema: 3 (tally.so, fitgeneration.es, clickup.com); da Baja. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (vitonica.com, carepatron.com); otros del tema: 3 (tally.so, fitgeneration.es, clickup.com); da Baja. Resultado: Baja (est.), igual en las dos.
- **B7** `plantilla entrenamiento gym` (2026-11-29). Pasada 1 (08:57 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (canva.com, clickup.com, scribd.com, notion.com); otros del tema: 4 (uva.es, universidadeuropea.com, ucundinamarca.edu.co, slidesgo.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (canva.com, clickup.com, scribd.com, notion.com); otros del tema: 4 (uva.es, universidadeuropea.com, ucundinamarca.edu.co, slidesgo.com); da Media. Resultado: Media (est.), igual en las dos.
- **B8** `cómo registrar entrenamientos` (2026-11-29). Pasada 1 (08:57 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 1 (setgraph.app); otros del tema: 4 (carepatron.com, garmin.com, clickup.com, uab.cat); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 1 (setgraph.app); otros del tema: 5 (carepatron.com, garmin.com, clickup.com, uab.cat, espn.com); da Media. Resultado: Media (est.), igual en las dos.
- **B9** `calculadora 1rm` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 10 útiles, 9/10 primeros enlaces útiles; dedicadas: 9 (omnicalculator.com, miniwebtool.com, fitnessvolt.com, fitgeneration.es, enfaf.com, hacecuentas.com, calculoseguro.mx, macaron.im, arvo.guru); otros del tema: 0 (ninguno); especialistas con portada de sección: fitnessvolt.com (S4), enfaf.com (S5), arvo.guru (S6); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 9/10 primeros enlaces útiles; dedicadas: 9 (omnicalculator.com, miniwebtool.com, fitnessvolt.com, fitgeneration.es, enfaf.com, hacecuentas.com, calculoseguro.mx, macaron.im, arvo.guru); otros del tema: 0 (ninguno); especialistas con portada de sección: fitnessvolt.com (S4), enfaf.com (S5), arvo.guru (S6); da Alta. Resultado: Alta (est.), igual en las dos.
- **B10** `calculadora rm` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 3 útiles, 3/10 primeros enlaces útiles; dedicadas: 2 (enfaf.com, coachway.io); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B11** `calcular rm` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 8 (omnicalculator.com, fitnessvolt.com, espn.com, fitgeneration.es, miniwebtool.com, enfaf.com, hsnstore.com, coachway.io); otros del tema: 1 (physiotutors.com); especialistas con portada de sección: fitnessvolt.com (S4), enfaf.com (S5); da Alta. Pasada 2 (09:59 UTC): 9 sitios, 5 útiles, 6/10 primeros enlaces útiles; dedicadas: 5 (omnicalculator.com, fitgeneration.es, enfaf.com, hsnstore.com, fitnessvolt.com); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato, resultados inestables.
- **B12** `calculadora 1rm press banca` (2026-11-29). Pasada 1 (09:03 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (omnicalculator.com, fitgeneration.es, enfaf.com, arvo.guru, prommer.net); otros del tema: 4 (fitnessvolt.com, coachway.io, hacecuentas.com, getfitcraft.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (omnicalculator.com, fitgeneration.es, enfaf.com, arvo.guru, prommer.net); otros del tema: 4 (fitnessvolt.com, coachway.io, hacecuentas.com, getfitcraft.com); da Media. Resultado: Media (est.), igual en las dos.
- **B13** `fórmula epley` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 0 útiles, 0/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B14** `fórmula brzycki` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 1 útiles, 1/10 primeros enlaces útiles; dedicadas: 1 (corahealth.app); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B15** `qué es 1rm` (2026-11-29). Pasada 1 (08:56 UTC): 10 sitios, 8 útiles, 7/10 primeros enlaces útiles; dedicadas: 1 (hsnstore.com); otros del tema: 6 (fitgeneration.es, omnicalculator.com, espn.com, setgraph.app, miniwebtool.com, enfaf.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 7/10 primeros enlaces útiles; dedicadas: 1 (hsnstore.com); otros del tema: 6 (fitgeneration.es, omnicalculator.com, espn.com, setgraph.app, miniwebtool.com, enfaf.com); da Media. Resultado: Media (est.), igual en las dos.
- **B16** `tabla porcentajes 1rm` (2026-11-29). Pasada 1 (09:03 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 10 (espn.com, omnicalculator.com, educacion.gob.es, enfaf.com, fitgeneration.es, miniwebtool.com, arvo.guru, vitonica.com, ua.es, hsnstore.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 10 (espn.com, omnicalculator.com, educacion.gob.es, enfaf.com, arvo.guru, fitgeneration.es, vitonica.com, miniwebtool.com, getfitcraft.com, hacecuentas.com); da Media. Resultado: Media (est.), igual en las dos.
- **B17** `calculadora de discos barra` (2026-11-29). Pasada 1 (08:57 UTC): 4 sitios, 2 útiles, 10/10 primeros enlaces útiles; dedicadas: 1 (arvo.guru); otros del tema: 1 (calculover.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B18** `calculadora de discos gym` (2026-11-29). Pasada 1 (09:03 UTC): 5 sitios, 5 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (arvo.guru, prommer.net); otros del tema: 2 (calculover.com, fitgeneration.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B19** `calculadora de discos` (2026-11-29). Pasada 1 (08:57 UTC): 10 sitios, 2 útiles, 2/10 primeros enlaces útiles; dedicadas: 1 (arvo.guru); otros del tema: 1 (calculover.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B20** `peso de la barra olímpica` (2026-11-29). Pasada 1 (08:57 UTC): 4 sitios, 4 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (gym-mikolo.com, mediamarkt.es); otros del tema: 2 (vitonica.com, decathlon.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B21** `calculadora rpe` (2026-11-29). Pasada 1 (08:57 UTC): 10 sitios, 6 útiles, 4/10 primeros enlaces útiles; dedicadas: 4 (hacecuentas.com, arvo.guru, prommer.net, fitgeneration.es); otros del tema: 2 (miniwebtool.com, getfitcraft.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B22** `rir` (2026-11-29). Pasada 1 (08:57 UTC): 10 sitios, 0 útiles, 0/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B23** `qué es rir en el gym` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 3 útiles, 2/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 3 (fitgeneration.es, vitonica.com, hsnstore.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B24** `qué es rpe en gym` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 1 útiles, 1/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 1 (gymshark.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B25** `escala rpe` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 5 útiles, 3/10 primeros enlaces útiles; dedicadas: 2 (simplifaster.com, carepatron.com); otros del tema: 3 (unirioja.es, getfitcraft.com, fitgeneration.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B26** `rpe y rir` (2026-11-29). Pasada 1 (08:58 UTC): 4 sitios, 4 útiles, 10/10 primeros enlaces útiles; dedicadas: 1 (fitgeneration.es); otros del tema: 3 (fecyt.es, hsnstore.com, unileon.es); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B27** `rutina full body 3 días` (2026-11-29). Pasada 1 (08:58 UTC): 8 sitios, 7 útiles, 8/10 primeros enlaces útiles; dedicadas: 5 (myprotein.com, fitgeneration.es, ulike.com, arvo.guru, enfaf.com); otros del tema: 2 (eluniverso.com, hsnstore.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B28** `rutina torso pierna` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (jefit.com, hsnstore.com, enfaf.com, studylib.net); otros del tema: 6 (scribd.com, vitonica.com, fitgeneration.es, google.com, boostcamp.app, elmarplatense.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (jefit.com, hsnstore.com, enfaf.com, studylib.net); otros del tema: 6 (scribd.com, vitonica.com, fitgeneration.es, google.com, boostcamp.app, elmarplatense.com); da Media. Resultado: Media (est.), igual en las dos.
- **B29** `rutina torso pierna 4 días` (2026-11-29). Pasada 1 (08:58 UTC): 9 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 2 (studylib.net, enfaf.com); otros del tema: 6 (fitgeneration.es, hsnstore.com, vitonica.com, coachway.io, scribd.com, getfitcraft.com); da Media. Pasada 2 (09:59 UTC): 9 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 2 (studylib.net, enfaf.com); otros del tema: 6 (fitgeneration.es, hsnstore.com, vitonica.com, coachway.io, scribd.com, getfitcraft.com); da Media. Resultado: Media (est.), igual en las dos.
- **B30** `push pull legs` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 0 útiles, 0/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Pasada 2 (09:59 UTC): 10 sitios, 0 útiles, 0/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; la primera pasada no da nivel.
- **B31** `rutina push pull legs` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 7 útiles, 6/10 primeros enlaces útiles; dedicadas: 5 (fitgeneration.es, enfaf.com, jefit.com, getfitcraft.com, arvo.guru); otros del tema: 2 (hsnstore.com, nakednutrition.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B32** `rutina 5x5` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 7 útiles, 9/10 primeros enlaces útiles; dedicadas: 3 (fitgeneration.es, vitonica.com, strongrfastr.com); otros del tema: 4 (scribd.com, jefit.com, hsnstore.com, universidadeuropea.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B33** `rutina gym principiante` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (univision.com, hsnstore.com, culturacolectiva.com, getfitcraft.com, musclewiki.com, gym-mikolo.com, prensamercosur.org); otros del tema: 3 (redbull.com, blogs.ua.es, scribd.com); especialistas con portada de sección: musclewiki.com (S7); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (univision.com, hsnstore.com, culturacolectiva.com, getfitcraft.com, musclewiki.com, gym-mikolo.com, prensamercosur.org); otros del tema: 3 (redbull.com, blogs.ua.es, scribd.com); especialistas con portada de sección: musclewiki.com (S7); da Media. Resultado: Media (est.), igual en las dos.
- **B34** `rutina gym mujer` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 6 (fitgeneration.es, tvazteca.com, enfaf.com, coachway.io, basic-fit.com, gym-mikolo.com); otros del tema: 3 (blogs.ua.es, hsnstore.com, cronista.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 6 (fitgeneration.es, tvazteca.com, enfaf.com, coachway.io, basic-fit.com, gym-mikolo.com); otros del tema: 3 (blogs.ua.es, hsnstore.com, cronista.com); da Media. Resultado: Media (est.), igual en las dos.
- **B35** `rutina de gimnasio` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (perfil.com, eltiempo.com, fitgeneration.es, vitonica.com); otros del tema: 5 (redbull.com, scribd.com, elheraldo.co, cronista.com, planetfitness.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (perfil.com, eltiempo.com, fitgeneration.es, vitonica.com); otros del tema: 5 (redbull.com, scribd.com, elheraldo.co, cronista.com, planetfitness.com); da Media. Resultado: Media (est.), igual en las dos.
- **B36** `sobrecarga progresiva` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 7 útiles, 7/10 primeros enlaces útiles; dedicadas: 7 (barbellmedicine.com, fitgeneration.es, nakednutrition.com, vitonica.com, enfaf.com, diariodelsur.com.co, arvo.guru); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Pasada 2 (09:59 UTC): 10 sitios, 7 útiles, 7/10 primeros enlaces útiles; dedicadas: 7 (barbellmedicine.com, fitgeneration.es, nakednutrition.com, vitonica.com, enfaf.com, diariodelsur.com.co, arvo.guru); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; la primera pasada no da nivel.
- **B37** `cuánto peso levantar` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (eluniversal.com.mx, elmostrador.cl, eldiariony.com, vitonica.com); otros del tema: 6 (boxlifemagazine.com, espn.com, omnicalculator.com, intramed.net, mayoclinic.org, getfitcraft.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 2 (eluniverso.com, vitonica.com); otros del tema: 6 (scribd.com, getfitcraft.com, blogs.ua.es, mayoclinic.org, espn.com, univision.com); da Media. Resultado: Media (est.), igual en las dos.
- **B38** `cómo hacer press banca` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 7 (basic-fit.com, myprotein.com, hsnstore.com, sensai.fit, fitgeneration.es, gym-mikolo.com, vitonica.com); otros del tema: 1 (coda.io); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 4 (basic-fit.com, myprotein.com, hsnstore.com, sensai.fit); otros del tema: 4 (coda.io, musclewiki.com, encancha.cl, tuasaude.com); da Media. Resultado: Media (est.), igual en las dos.
- **B39** `cómo hacer sentadillas` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 7 (hingehealth.com, laopinion.com, elespectador.com, hsnstore.com, theobjective.com, hola.com, iprofesional.com); otros del tema: 2 (coda.io, eltiempo.com); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 7 (hingehealth.com, laopinion.com, elespectador.com, hola.com, theobjective.com, hsnstore.com, iprofesional.com); otros del tema: 2 (coda.io, mayoclinic.org); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B40** `cómo hacer peso muerto` (2026-11-29). Pasada 1 (09:01 UTC): 8 sitios, 7 útiles, 8/10 primeros enlaces útiles; dedicadas: 5 (basic-fit.com, hsnstore.com, hola.com, fitgeneration.es, vitonica.com); otros del tema: 2 (palermo.edu, myprotein.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B41** `workout log online` (2026-11-29). Pasada 1 (08:59 UTC): 7 sitios, 7 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 4 (jotform.com, concept2.com, vertex42.com, wpforms.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B42** `gym tracker without app` (2026-11-29). Pasada 1 (08:59 UTC): 3 sitios, 3 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 1 (freetoolonline.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B43** `app to track gym workouts` (2026-11-29). Pasada 1 (09:09 UTC): 1 sitios, 1 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B44** `workout log app` (2026-11-29). Pasada 1 (08:59 UTC): 2 sitios, 2 útiles, 4/4 primeros enlaces útiles; dedicadas: 1 (jotform.com); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B45** `gym log app` (2026-11-29). Pasada 1 (09:01 UTC): 2 sitios, 2 útiles, 3/3 primeros enlaces útiles; dedicadas: 1 (jotform.com); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B46** `workout tracker app free` (2026-11-29). Pasada 1 (09:09 UTC): 1 sitios, 1 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B47** `gym tracker` (2026-11-29). Pasada 1 (09:01 UTC): 7 sitios, 7 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (jotform.com, github.com, obsidian.md, peerlist.io, alphaprogression.com); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B48** `workout tracker no subscription` (2026-11-29). Pasada 1 (09:01 UTC): 1 sitios, 1 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B49** `workout log` (2026-11-29). Pasada 1 (09:11 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (jotform.com, cedars-sinai.org, polar.com, iu.edu, nationwidechildrens.org, vertex42.com, github.com); otros del tema: 1 (obsidian.md); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (jotform.com, cedars-sinai.org, polar.com, iu.edu, nationwidechildrens.org, vertex42.com, github.com); otros del tema: 1 (obsidian.md); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B50** `gym log` (2026-11-29). Pasada 1 (09:11 UTC): 2 sitios, 2 útiles, 3/3 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B51** `workout log template` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 7 (iu.edu, jotform.com, clickup.com, visme.co, vertex42.com, notion.com, quadratichq.com); otros del tema: 1 (template.net); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 7 (iu.edu, jotform.com, clickup.com, visme.co, vertex42.com, quadratichq.com, sampletemplates.com); otros del tema: 1 (template.net); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B52** `printable workout log` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 8 útiles, 7/10 primeros enlaces útiles; dedicadas: 4 (iu.edu, strengthlog.com, template.net, dochub.com); otros del tema: 3 (vertex42.com, visme.co, thehousewifemodern.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 7/10 primeros enlaces útiles; dedicadas: 4 (iu.edu, strengthlog.com, template.net, dochub.com); otros del tema: 3 (vertex42.com, visme.co, thehousewifemodern.com); da Media. Resultado: Media (est.), igual en las dos.
- **B53** `workout tracker google sheets` (2026-11-29). Pasada 1 (09:11 UTC): 1 sitios, 1 útiles, 10/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B54** `hevy alternative` (2026-11-29). Pasada 1 (09:01 UTC): 6 sitios, 6 útiles, 10/10 primeros enlaces útiles; dedicadas: 3 (alternativeto.net, boostcamp.app, lyfta.app); otros del tema: 1 (similarweb.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B55** `strong app alternative` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (alternativeto.net, boostcamp.app, lastlift.pages.dev, brace-ai.pages.dev, selfhostedworld.com, dr-muscle.com, docs-nine-silk.vercel.app, setgraph.app, soma-web.pages.dev, lagerland-apps.github.io); otros del tema: 0 (ninguno); especialistas con portada de sección: boostcamp.app (S8); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (alternativeto.net, boostcamp.app, lastlift.pages.dev, brace-ai.pages.dev, selfhostedworld.com, dr-muscle.com, docs-nine-silk.vercel.app, setgraph.app, soma-web.pages.dev, lagerland-apps.github.io); otros del tema: 0 (ninguno); especialistas con portada de sección: boostcamp.app (S8); da Media. Resultado: Media (est.), igual en las dos.
- **B56** `how to track workouts` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (techradar.com, fitbod.me, hevyapp.com, livescience.com, fitnessfirst.co.uk); otros del tema: 4 (jamesclear.com, anytimefitness.com, uclahealth.org, yonka.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (techradar.com, hevyapp.com, fitbod.me, livescience.com, fitnessfirst.co.uk); otros del tema: 4 (jamesclear.com, anytimefitness.com, uclahealth.org, yonka.com); da Media. Resultado: Media (est.), igual en las dos.
- **B57** `one rep max calculator` (2026-11-29). Pasada 1 (08:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (nasm.org, masterclass.com, omnicalculator.com, athleanx.com, topendsports.com, calculator.net, bodybuilding.com, powerliftingtechnique.com); otros del tema: 2 (yahoo.com, aol.com); especialistas con portada de sección: nasm.org (S9), athleanx.com (S10), powerliftingtechnique.com (S11); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (nasm.org, masterclass.com, omnicalculator.com, athleanx.com, topendsports.com, calculator.net, bodybuilding.com, powerliftingtechnique.com); otros del tema: 2 (yahoo.com, aol.com); especialistas con portada de sección: nasm.org (S9), athleanx.com (S10), powerliftingtechnique.com (S11); da Alta. Resultado: Alta (est.), igual en las dos.
- **B58** `1rm calculator` (2026-11-29). Pasada 1 (08:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (nasm.org, topendsports.com, omnicalculator.com, athleanx.com, calculator.net, gigacalculator.com, builtwithscience.com, fitnessvolt.com, strengthlog.com); otros del tema: 0 (ninguno); especialistas con portada de sección: nasm.org (S9), athleanx.com (S10), fitnessvolt.com (S4), strengthlog.com (S12); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (nasm.org, topendsports.com, athleanx.com, omnicalculator.com, calculator.net, builtwithscience.com, bodybuilding.com); otros del tema: 2 (yahoo.com, barbend.com); especialistas con portada de sección: nasm.org (S9), athleanx.com (S10); da Alta. Resultado: Alta (est.), igual en las dos.
- **B59** `bench press max calculator` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (omnicalculator.com, inchcalculator.com, athleanx.com, topendsports.com, muscleandstrength.com, strengthlevel.com, fitnessvolt.com, legionathletics.com, stylecraze.com); otros del tema: 0 (ninguno); especialistas con portada de sección: athleanx.com (S10), muscleandstrength.com (S13), strengthlevel.com (S14), fitnessvolt.com (S4), legionathletics.com (S15); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (omnicalculator.com, inchcalculator.com, athleanx.com, topendsports.com, muscleandstrength.com, strengthlevel.com, fitnessvolt.com, legionathletics.com, stylecraze.com); otros del tema: 0 (ninguno); especialistas con portada de sección: athleanx.com (S10), muscleandstrength.com (S13), strengthlevel.com (S14), fitnessvolt.com (S4), legionathletics.com (S15); da Alta. Resultado: Alta (est.), igual en las dos.
- **B60** `squat 1rm calculator` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (fitnessvolt.com, inchcalculator.com, inspireusafoundation.org, ironbullstrength.com, mundoentrenamiento.com); otros del tema: 4 (nasm.org, yahoo.com, nih.gov, gymbeam.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (fitnessvolt.com, inchcalculator.com, inspireusafoundation.org, ironbullstrength.com, mundoentrenamiento.com); otros del tema: 4 (nasm.org, yahoo.com, nih.gov, gymbeam.com); da Media. Resultado: Media (est.), igual en las dos.
- **B61** `deadlift 1rm calculator` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 6 (inchcalculator.com, fitnessvolt.com, endomondo.com, ironbullstrength.com, inspireusafoundation.org, hacecuentas.com); otros del tema: 3 (nasm.org, yahoo.com, omnicalculator.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 6 (inchcalculator.com, fitnessvolt.com, endomondo.com, ironbullstrength.com, inspireusafoundation.org, hacecuentas.com); otros del tema: 3 (nasm.org, yahoo.com, omnicalculator.com); da Media. Resultado: Media (est.), igual en las dos.
- **B62** `epley formula` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 0 útiles, 0/10 primeros enlaces útiles; dedicadas: 0 (ninguna); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B63** `brzycki formula` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (arvo.guru, strengthjourneys-git-main-wayneschullers-projects.vercel.app, vcalc.com, calculator.academy); otros del tema: 6 (wikipedia.org, arxiv.org, vis.org.au, etsu.edu, dev.to, fitnessvolt.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 9/10 primeros enlaces útiles; dedicadas: 4 (strengthjourneys-git-main-wayneschullers-projects.vercel.app, arvo.guru, vcalc.com, maxdeadliftcalculator.pages.dev); otros del tema: 6 (wikipedia.org, arxiv.org, vis.org.au, etsu.edu, dev.to, fitnessvolt.com); da Media. Resultado: Media (est.), igual en las dos.
- **B64** `what is 1rm` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 9 útiles, 8/10 primeros enlaces útiles; dedicadas: 2 (wikipedia.org, hprc-online.org); otros del tema: 5 (taylorfrancis.com, yahoo.com, onepeloton.com, bodybuilding.com, scienceforsport.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 3 (wikipedia.org, hprc-online.org, alphaprogression.com); otros del tema: 5 (taylorfrancis.com, yahoo.com, onepeloton.com, scienceforsport.com, bodybuilding.com); da Media. Resultado: Media (est.), igual en las dos.
- **B65** `1rm percentage chart` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 1 (torokhtiy.com); otros del tema: 8 (nsca.com, fitnessvolt.com, google.com, nih.gov, hprc-online.org, biomedcentral.com, healthline.com, achievable.me); da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 1 (torokhtiy.com); otros del tema: 7 (fitnessvolt.com, nsca.com, hprc-online.org, healthline.com, achievable.me, google.com, liftvault.com); da Media. Resultado: Media (est.), igual en las dos.
- **B66** `plate calculator` (2026-11-29). Pasada 1 (08:59 UTC): 10 sitios, 4 útiles, 6/10 primeros enlaces útiles; dedicadas: 2 (alphaprogression.com, fitnessvolt.com); otros del tema: 0 (ninguno); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B67** `barbell plate calculator` (2026-11-29). Pasada 1 (08:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (torokhtiy.com, exrx.net, fitnessvolt.com, liftvault.com, strengthlevel.com, sportivetricks.co, elysiatools.com); otros del tema: 0 (ninguno); especialistas con portada de sección: torokhtiy.com (S16), fitnessvolt.com (S4), strengthlevel.com (S14); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (torokhtiy.com, exrx.net, fitnessvolt.com, strengthlevel.com, liftvault.com, sportivetricks.co, elysiatools.com); otros del tema: 0 (ninguno); especialistas con portada de sección: torokhtiy.com (S16), fitnessvolt.com (S4), strengthlevel.com (S14); da Alta. Resultado: Alta (est.), igual en las dos.
- **B68** `rpe calculator` (2026-11-29). Pasada 1 (08:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (powerliftingtechnique.com, fitnessvolt.com, github.com, liftvault.com, gravitus.com, calculator.academy, elysiatools.com, myrpecalculator.pages.dev); otros del tema: 0 (ninguno); especialistas con portada de sección: powerliftingtechnique.com (S11), fitnessvolt.com (S4); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (powerliftingtechnique.com, fitnessvolt.com, github.com, liftvault.com, gravitus.com, calculator.academy, elysiatools.com, myrpecalculator.pages.dev); otros del tema: 0 (ninguno); especialistas con portada de sección: powerliftingtechnique.com (S11), fitnessvolt.com (S4); da Alta. Resultado: Alta (est.), igual en las dos.
- **B69** `rpe chart` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (clevelandclinic.org, whoop.com, wikipedia.org, e1rm.pages.dev); otros del tema: 6 (healthline.com, static1.squarespace.com, nasm.org, fitnessvolt.com, unc.edu, umass.edu); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 4 (clevelandclinic.org, whoop.com, wikipedia.org, e1rm.pages.dev); otros del tema: 6 (healthline.com, static1.squarespace.com, fitnessvolt.com, nasm.org, unc.edu, umass.edu); da Media. Resultado: Media (est.), igual en las dos.
- **B70** `rir calculator` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 3 útiles, 3/10 primeros enlaces útiles; dedicadas: 2 (coachway.io, prommer.net); otros del tema: 1 (arxiv.org); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B71** `reps in reserve` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 9 útiles, 9/10 primeros enlaces útiles; dedicadas: 7 (obsidian.md, nasm.org, brookbushinstitute.com, aol.com, chihuahua-magenta-ysl2.squarespace.com, invictusfitness.com, trainheroic.com); otros del tema: 2 (patreon.com, strongfirst.com); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (nasm.org, obsidian.md, aol.com, brookbushinstitute.com, chihuahua-magenta-ysl2.squarespace.com, herts.ac.uk, trainheroic.com, invictusfitness.com); otros del tema: 2 (patreon.com, strongfirst.com); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B72** `rpe to rir` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 3 (fitnessvolt.com, arvo.guru, prommer.net); otros del tema: 5 (coachway.io, healthcalculatoronline.pages.dev, wellfitinsider.com, sensai.fit, aifithub-monorepo.pages.dev); da Media. Pasada 2 (09:59 UTC): 10 sitios, 8 útiles, 8/10 primeros enlaces útiles; dedicadas: 3 (fitnessvolt.com, arvo.guru, prommer.net); otros del tema: 5 (coachway.io, healthcalculatoronline.pages.dev, wellfitinsider.com, sensai.fit, aifithub-monorepo.pages.dev); da Media. Resultado: Media (est.), igual en las dos.
- **B73** `what is rir in gym` (2026-11-29). Pasada 1 (09:11 UTC): 7 sitios, 7 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (aol.com, brookbushinstitute.com); otros del tema: 4 (sdstate.edu, nasm.org, obsidian.md, topendsports.com); sin nivel: menos de 8 sitios útiles. Resultado: Sin dato; no se repitió.
- **B74** `full body workout 3 days a week` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (gymgeek.com, muscleandstrength.com); otros del tema: 8 (bodybuilding.com, exercise.com, setforset.com, builtwithscience.com, eatthis.com, medium.com, athleanx.com, nourishmovelove.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 2 (gymgeek.com, muscleandstrength.com); otros del tema: 8 (bodybuilding.com, exercise.com, setforset.com, builtwithscience.com, eatthis.com, medium.com, athleanx.com, nourishmovelove.com); da Media. Resultado: Media (est.), igual en las dos.
- **B75** `upper lower split` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 9 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (nasm.org, puregym.com, legionathletics.com, setforset.com, powerliftingtechnique.com, hevyapp.com, jefit.com, muscleevo.net, boostcamp.app); otros del tema: 0 (ninguno); especialistas con portada de sección: puregym.com (S17), setforset.com (S18), jefit.com (S19), boostcamp.app (S20); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 9 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (nasm.org, puregym.com, legionathletics.com, setforset.com, powerliftingtechnique.com, hevyapp.com, jefit.com, muscleevo.net, boostcamp.app); otros del tema: 0 (ninguno); especialistas con portada de sección: puregym.com (S17), setforset.com (S18), jefit.com (S19), boostcamp.app (S20); da Alta. Resultado: Alta (est.), igual en las dos.
- **B76** `push pull legs` (2026-11-29). Pasada 1 (08:58 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (aston.ac.uk, puregym.com, aol.com, barbend.com, athleanx.com, myprotein.com, t3.com, menshealth.com, jefit.com, repfitness.com); otros del tema: 0 (ninguno); especialistas con portada de sección: puregym.com (S17), barbend.com (S21), jefit.com (S19); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (themanual.com, aston.ac.uk, tonal.com, puregym.com, menshealth.com, athleanx.com, scribd.com); otros del tema: 3 (healthline.com, slideshare.net, uky.edu); especialistas con portada de sección: puregym.com (S17); da Media. Resultado: Sin dato, resultados inestables.
- **B77** `ppl routine` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (themanual.com, athleanx.com, puregym.com, garagegymreviews.com, setforset.com, repfitness.com, sportskeeda.com, scribd.com); otros del tema: 2 (aston.ac.uk, slideshare.net); especialistas con portada de sección: puregym.com (S17), setforset.com (S18); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (garagegymreviews.com, sportskeeda.com, repfitness.com, athleanx.com, themanual.com, setforset.com, fitnessvolt.com, muscleandstrength.com, transparentlabs.com); otros del tema: 1 (puregym.com); especialistas con portada de sección: setforset.com (S18), fitnessvolt.com (S22), muscleandstrength.com (S23); da Alta. Resultado: Alta (est.), igual en las dos.
- **B78** `5x5 workout` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (healthline.com, aol.com, breakingmuscle.com, garagegymreviews.com, greatist.com, fitbod.me, themanual.com, womanandhome.com, exercise.com, vimeo.com); otros del tema: 0 (ninguno); especialistas con portada de sección: breakingmuscle.com (S24); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (healthline.com, aol.com, breakingmuscle.com, garagegymreviews.com, greatist.com, fitbod.me, themanual.com, womanandhome.com, exercise.com, vimeo.com); otros del tema: 0 (ninguno); especialistas con portada de sección: breakingmuscle.com (S24); da Media. Resultado: Media (est.), igual en las dos.
- **B79** `beginner gym routine` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (anytimefitness.com, puregym.com, nuffieldhealth.com, goldsgym.com, coachweb.com, nasm.org, marieclaire.co.uk); otros del tema: 3 (clevelandclinic.org, healthline.com, livestrong.com); especialistas con portada de sección: puregym.com (S17), goldsgym.com (S25); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (anytimefitness.com, puregym.com, nuffieldhealth.com, goldsgym.com, coachweb.com, nasm.org, marieclaire.co.uk); otros del tema: 3 (clevelandclinic.org, healthline.com, livestrong.com); especialistas con portada de sección: puregym.com (S17), goldsgym.com (S25); da Alta. Resultado: Alta (est.), igual en las dos.
- **B80** `gym routine for women` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (nourishmovelove.com, saga.co.uk, legionathletics.com, transparentlabs.com, coachmag.co.uk, slideshare.net, gymgeek.com, setforset.com); otros del tema: 2 (livestrong.com, scribd.com); especialistas con portada de sección: gymgeek.com (S26), setforset.com (S18); da Alta. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (nourishmovelove.com, saga.co.uk, transparentlabs.com, legionathletics.com, coachmag.co.uk, slideshare.net, gymgeek.com, setforset.com); otros del tema: 2 (livestrong.com, scribd.com); especialistas con portada de sección: gymgeek.com (S26), setforset.com (S18); da Alta. Resultado: Alta (est.), igual en las dos.
- **B81** `progressive overload` (2026-11-29). Pasada 1 (09:00 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (wikipedia.org, clevelandclinic.org, healthline.com, nasm.org, webmd.com, gymshark.com, patreon.com, masterclass.com, livescience.com, tomsguide.com); otros del tema: 0 (ninguno); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (wikipedia.org, clevelandclinic.org, healthline.com, nasm.org, webmd.com, gymshark.com, patreon.com, masterclass.com, livescience.com, tomsguide.com); otros del tema: 0 (ninguno); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B82** `when to increase weight` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 7 (active.com, 1news.co.nz, hydrow.com, bodybuilding.com, skool.com, cathe.com, anytimefitness.com); otros del tema: 3 (barbend.com, lifetime.life, wellandgood.com); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (active.com, 1news.co.nz, hydrow.com, bodybuilding.com, skool.com, cathe.com, anytimefitness.com, programminginsider.com); otros del tema: 2 (barbend.com, lifetime.life); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B83** `how much should i lift` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 5 (marieclaire.co.uk, healthline.com, pressreader.com, boxrox.com, bodybuilding.com); otros del tema: 5 (menshealth.com, weightwatchers.com, onepeloton.com, lifetime.life, greatist.com); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 8 (bodybuilding.com, greatist.com, lifetime.life, fitnessblender.com, sweat.com, exercise.com, athleanx.com, blenderbottle.com); otros del tema: 2 (onepeloton.com, stylist.co.uk); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B84** `how to bench press` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (nike.com, webmd.com, clevelandclinic.org, tomsguide.com, businessinsider.com, artofmanliness.com, t3.com, gymshark.com, quickanddirtytips.com); otros del tema: 1 (lifetime.life); especialistas con portada de sección: ninguno; da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (nike.com, webmd.com, clevelandclinic.org, tomsguide.com, businessinsider.com, artofmanliness.com, t3.com, gymshark.com, quickanddirtytips.com); otros del tema: 1 (lifetime.life); especialistas con portada de sección: ninguno; da Media. Resultado: Media (est.), igual en las dos.
- **B85** `how to squat` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (healthline.com, gymshark.com, clevelandclinic.org, fatherly.com, yahoo.com, tn.gov, humankinetics.com, strongerbyscience.com, stronglifts.com); otros del tema: 1 (lifetime.life); especialistas con portada de sección: strongerbyscience.com (S27); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 9 (healthline.com, gymshark.com, clevelandclinic.org, fatherly.com, yahoo.com, tn.gov, humankinetics.com, strongerbyscience.com, stronglifts.com); otros del tema: 1 (lifetime.life); especialistas con portada de sección: strongerbyscience.com (S27); da Media. Resultado: Media (est.), igual en las dos.
- **B86** `how to deadlift` (2026-11-29). Pasada 1 (09:01 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (artofmanliness.com, strongerbyscience.com, tomsguide.com, webmd.com, t3.com, athleanx.com, masterclass.com, garagegymreviews.com, yahoo.com, bodybuilding.com); otros del tema: 0 (ninguno); especialistas con portada de sección: strongerbyscience.com (S27); da Media. Pasada 2 (09:59 UTC): 10 sitios, 10 útiles, 10/10 primeros enlaces útiles; dedicadas: 10 (artofmanliness.com, strongerbyscience.com, tomsguide.com, webmd.com, t3.com, athleanx.com, masterclass.com, garagegymreviews.com, aol.com, yahoo.com); otros del tema: 0 (ninguno); especialistas con portada de sección: strongerbyscience.com (S27); da Media. Resultado: Media (est.), igual en las dos.

### Páginas de la competencia

Abiertas el 29/11/2026. Las fechas entre paréntesis son las que declara la página.

- **C1** [StrengthLog, portada](https://www.strengthlog.com/) (26/11/2026): registro ilimitado gratis y sin anuncios; Premium para programación avanzada; la cuenta sirve para sincronizar y guardar copia.
- **C2** [Calculadora de 1RM](https://www.strengthlog.com/1rm-calculator/) (19/04/2024): pública, con Epley y tabla de 1RM a 10RM.
- **C3** [Calculadoras](https://www.strengthlog.com/calculators/) (03/11/2026): 1RM, calentamiento, intentos de powerlifting, kilos a libras y nutrición; no hay de discos.
- **C4** [Calculadora de discos](https://www.strengthlog.com/the-best-free-plate-calculator-app/) (10/05/2023): dentro de la app, gratis para todos.
- **C5** [Hoja de registro para imprimir](https://www.strengthlog.com/printable-workout-log/) (18/01/2024): gratis, sin pago ni boletín.
- **C6** [Cómo usar un registro](https://www.strengthlog.com/how-to-effectively-use-a-workout-log-app/) (18/01/2024): explica «levantar más que la última vez» con su app.
- **C7** [Torso-pierna 4 días](https://www.strengthlog.com/strengthlogs-upper-lower-program-4-days-week/) y [Madcow 5x5](https://www.strengthlog.com/madcow-5x5/) (12/2024): tabla pública; para seguirlo, su app.
- **C8** [Programas](https://www.strengthlog.com/training-programs/) (27/11/2026): los básicos gratis, los avanzados Premium.
- **C9** [Hevy, casos de uso](https://www.hevyapp.com/use-cases/) (el título dice 19 y enlaza 21; su mapa tiene 22, S2) y [registro de entrenos](https://www.hevyapp.com/use-cases/workout-log-app/) (29/01/2025): esta dice que todo está en la versión gratis, y C16 enumera límites.
- **C10** [Hevy, portada](https://www.hevyapp.com/) (20/11/2026) y [web](https://hevy.com/): apps para iOS y Android; la web redirige a `/login`.
- **C11** [Dispositivos y cuenta](https://www.hevyapp.com/help/switch-devices-or-platforms/): se entra con usuario y contraseña.
- **C12** [Calculadora de discos](https://www.hevyapp.com/features/weight-plate-calculator/) (03/02/2026) y [su ayuda](https://www.hevyapp.com/help/how-to-use-the-plate-calculator/): se abre durante un entreno, en kg y lb.
- **C13** [Nivel de fuerza](https://www.hevyapp.com/strength-level-calculator/) (25/11/2026): calculadora web pública con 1RM estimado.
- **C14** [RPE](https://www.hevyapp.com/features/how-to-calculate-rpe/) (25/11/2026): anotar RPE de 6 a 10 en la app.
- **C15** [Importar desde Strong](https://www.hevyapp.com/import/strong/) (08/10/2026).
- **C16** [Comparativa de precios](https://www.hevyapp.com/hevy-pricing-comparison/) (18/11/2026; precios del 14/10/2026): Pro para más de 4 rutinas, más de 7 ejercicios propios y estadísticas avanzadas. Parte interesada.
- **C17** Guías: [sobrecarga](https://www.hevyapp.com/progressive-overload/), [escala RPE](https://www.hevyapp.com/rpe-scale/), [push pull legs](https://www.hevyapp.com/push-pull-legs-ultimate-guide/), [torso-pierna](https://www.hevyapp.com/upper-lower-split-complete-guide/), [5x5](https://www.hevyapp.com/5x5-workout/).
- **C18** [Strong, portada](https://www.strong.app/): iPhone, Android y Apple Watch; cuentas gratis y PRO.
- **C19** [Calculadora de discos](https://help.strongapp.io/article/169-plate-calculator) (08/02/2021): solo PRO.
- **C20** [Cuenta](https://help.strongapp.io/article/143-strong-account) (21/09/2021): «All users will be prompted to sign up for an account before using Strong». El mismo texto avisa de que en iOS puede haber usuarios sin cuenta.
- **C21** [Strong PRO](https://help.strongapp.io/article/132-strong-pro) (19/05/2021): discos, calentamiento, plantillas sin límite y todas las gráficas.
- **C22** [FitNotes, portada](https://www.fitnotesapp.com/): solo Android, gratis, sin anuncios.
- **C23** [Herramientas](https://www.fitnotesapp.com/workout_tools/): descanso, 1RM, porcentajes y discos.
- **C24** [Privacidad](https://www.fitnotesapp.com/privacy/): sin cuenta; datos en el móvil; copia opcional en Drive.
- **C25** [Ficha en Google Play](https://play.google.com/store/apps/details?id=com.github.jamesgay.fitnotes&hl=en&gl=US) (24/10/2025) y [preguntas](https://www.fitnotesapp.com/faq/): no hay versión para iOS.
- **C26** [Strength Level, 1RM](https://strengthlevel.com/one-rep-max-calculator): porcentajes de 1 a 30 repeticiones, kg y lb.
- **C27** [Strength Level, discos](https://strengthlevel.com/plate-barbell-racking-calculator): discos a medida; anuncia app de Android.
- **C28** [Calculator.net, 1RM](https://www.calculator.net/one-rep-max-calculator.html): Epley, Brzycki y Lombardi; botón de guardar.
- **C29** [RackMath, calculadora](https://rackmath.com/tools/barbell-calculator): «No signup needed»; no cuenta cierres ni inventario limitado.
- **C30** [RackMath, portada](https://rackmath.com/) y [preguntas](https://rackmath.com/faq): registro de series; Pro 3,97 USD al mes o 31 al año.
- **C31** [FitnessVolt, discos](https://fitnessvolt.com/plate-calculator/): barras, cierres y discos propios; guarda el ajuste en el dispositivo.
- **C32** [FitnessVolt, RPE](https://fitnessvolt.com/rpe-calculator/): porcentaje del 1RM según repeticiones y RPE.
- **C33** [Lift Vault, discos](https://liftvault.com/resources/barbell-plate-calculator/) (17/07/2026): kg y lb; enlaces de afiliado.
- **C34** [Arvo, portada](https://arvo.guru/): entrenador con IA, empieza gratis; «Each set is saved to your account when you log it».
- **C35** [Strength Level en español, 1RM](https://strengthlevel.es/calculadora-de-una-repeticion-maxima): con `hreflang`.
- **C36** [Strength Level en español, discos](https://strengthlevel.es/calculadora-de-carga-de-placas): «carga de placas».
- **C37** [Fit Generation, 1RM](https://fitgeneration.es/calculadora/1rm/): calculadora y formulario para descargar un diario.
- **C38** [Fit Generation, calculadoras](https://fitgeneration.es/calculadoras/) (23/03/2026).
- **C39** [Calculadora RM](https://calculadorarm.es/) (15/06/2026): varias fórmulas, RIR, kg y lb.
- **C40** [Calculadora RM, press banca](https://calculadorarm.es/calcular-rm-press-banca/) (12/06/2026).
- **C41** [Calculadora Fit, 1RM](https://calculadora-fit.com/calculadora-rm): RIR y tabla de porcentajes.
- **C42** [BilboTeam, 1RM](https://bilboteam.com/calculadora-rm-repeticion-maxima-1rm/) (22/03/2026).
- **C43** [Calculover, discos](https://calculover.com/es/sports-athletics/weightlifting/plate-loader/) (14/06/2026): calentamiento incluido; traducción defectuosa.
- **C44** [Arvo, discos](https://arvo.guru/es/tools/plate-calculator) (11/2026): kg y lb; invita a su entrenador.
- **C45** [soypowerlifter.com](https://soypowerlifter.com/): 403.
- **C46** [Fit Generation, mejores apps](https://fitgeneration.es/mejores-apps-gym/) (30/03/2026).
- **C47** [Digital Trends, apps de musculación](https://es.digitaltrends.com/celular/apps-de-musculacion/) (06/09/2023).
- **C48** [AndroidAyuda, apps de gimnasio](https://androidayuda.com/aplicaciones/listas/entrenar-gimnasio/) (09/12/2025).
- **C49** [Workout Tracker Online](https://freetoolonline.com/utility-tools/workout-tracker.html) (revisada el 04/09/2026, actualizada el 05/11/2026): lista para marcar, sin cuenta; no registra pesos ni repeticiones.
- **C50** [Strength Level, registro](https://my.strengthlevel.com/login): pide cuenta (correo, Google, Apple o Facebook). Sus calculadoras en [inglés](https://strengthlevel.com/one-rep-max-calculator) y español enlazan a él.
- **C51** [RackMath, app web](https://www.rackmath.app/): probada en Chrome sin interfaz, sin cuenta y rechazando las cookies no esenciales. Al marcar una serie (sentadilla, 135 lb × 5) sale «Create Account» («Save and sync unlimited workouts with a free account»); se cierra con la X y la serie sigue en el historial al recargar y al volver a abrir el navegador. Solo una serie.
- **C52** [RackMath, 1RM](https://rackmath.com/tools/one-rep-max-calculator): «This tool gives you the quick answer without requiring an account».
- **C53** [RackMath, 5x5](https://rackmath.com/workouts/5x5-workout-tracker): tabla del plan y registro en su app; el menú de [la calculadora](https://rackmath.com/tools/barbell-calculator) lista calentamiento, push pull legs y 3 programas.
- **C54** [Omni, 1RM en español](https://www.omnicalculator.com/es/deportes/calculadora-repeticion-maxima) (30/10/2024): calculadora y explicación.
- **C55** [Omni, press banca en español](https://www.omnicalculator.com/es/deportes/calculadora-press-banca) (05/05/2025).
- **C56** [Omni, 1RM](https://www.omnicalculator.com/sports/one-rep-max) (20/08/2026).
- **C57** [Omni, press banca](https://www.omnicalculator.com/sports/bench-press) (20/08/2026).
- **C58** [FitnessVolt, 1RM en español](https://fitnessvolt.com/calculadora-1rm/) (23/09/2024): calculadora con tabla de porcentajes; `hreflang` de inglés, español y alemán.
- **C59** [ENFAF, 1RM](https://enfaf.com/calculadora/calculadora-rm/) (18/11/2026): 1RM con repeticiones en reserva y tabla de porcentajes.
- **C60** [ENFAF, press banca](https://enfaf.com/calculadora/calculadora-1rm-press-banca/) (18/11/2026).
- **C61** [ENFAF, powerlifting](https://enfaf.com/calculadora/calculadora-rm-powerlifting/) (25/10/2026): 1RM de los tres levantamientos y total.
- **C62** [Prommer, 1RM en español](https://prommer.net/es/entrenamiento/calculadoras/fuerza/calculadora-1rm/): Epley, Brzycki y Lombardi, con tabla de porcentajes.
- **C63** [Prommer, discos en español](https://prommer.net/es/entrenamiento/calculadoras/fuerza/calculadora-discos/): 410.
- **C64** [Strong, inicio de sesión](https://strong.app/login), enlazado en su portada: 404 a una petición simple.

### Mapas de sitio

Mirados el 29/11/2026; en los sitios grandes, solo una parte de sus mapas, así que las cifras son mínimos. S1 a S3 son de la competencia; desde S4, las portadas de sección que hacen contar a un sitio como especialista en alguna búsqueda. Un sitio sin portada del tema en lo mirado no cuenta, aunque tenga entradas sueltas (por ejemplo, Cathe o Invictus Fitness).

- **S1** [StrengthLog](https://www.strengthlog.com/sitemap_index.xml): 778 entradas y 468 páginas; calculadoras y programas.
- **S2** [Hevy](https://www.hevyapp.com/use-cases-sitemap.xml): 22 casos de uso; su [índice](https://www.hevyapp.com/sitemap_index.xml) lleva además 51 de funciones y 121 entradas de blog.
- **S3** [Strong](https://www.strong.app/sitemap.xml): 5 direcciones.
- **S4** [fitnessvolt.com](https://fitnessvolt.com/calculators/): portada de calculadoras.
- **S5** [enfaf.com](https://enfaf.com/calculadoras/): portada de calculadoras.
- **S6** [arvo.guru](https://arvo.guru/es/tools): portada de calculadoras.
- **S7** [musclewiki.com](https://musclewiki.com/routines): portada de rutinas.
- **S8** [boostcamp.app](https://www.boostcamp.app/alternatives): portada de alternativas.
- **S9** [nasm.org](https://www.nasm.org/resource-center/fitness-calculators): portada de calculadoras.
- **S10** [athleanx.com](https://learn.athleanx.com/calculators): portada de calculadoras.
- **S11** [powerliftingtechnique.com](https://powerliftingtechnique.com/category/calculators/): portada de calculadoras.
- **S12** [strengthlog.com](https://www.strengthlog.com/calculators/): portada de calculadoras.
- **S13** [muscleandstrength.com](https://www.muscleandstrength.com/tools): portada de calculadoras.
- **S14** [strengthlevel.com](https://strengthlevel.com/calculators): portada de calculadoras.
- **S15** [legionathletics.com](https://legionathletics.com/tools/): portada de calculadoras.
- **S16** [torokhtiy.com](https://torokhtiy.com/blogs/category/tools): portada de calculadoras.
- **S17** [puregym.com](https://www.puregym.com/blog/workout-exercise-routines/): portada de rutinas.
- **S18** [setforset.com](https://www.setforset.com/blogs/workout-plans): portada de rutinas.
- **S19** [jefit.com](https://www.jefit.com/routines): portada de rutinas.
- **S20** [boostcamp.app](https://www.boostcamp.app/programs): portada de rutinas.
- **S21** [barbend.com](https://barbend.com/workouts/): portada de rutinas.
- **S22** [fitnessvolt.com](https://fitnessvolt.com/workout-plans/): portada de rutinas.
- **S23** [muscleandstrength.com](https://www.muscleandstrength.com/workout-routines): portada de rutinas.
- **S24** [breakingmuscle.com](https://breakingmuscle.com/workouts/): portada de rutinas.
- **S25** [goldsgym.com](https://www.goldsgym.com/blog/category/workouts/): portada de rutinas.
- **S26** [gymgeek.com](https://gymgeek.com/workout-routines/): portada de rutinas.
- **S27** [strongerbyscience.com](https://www.strongerbyscience.com/technique/): portada de ejercicios.

## Para abrir a mano en Google Trends

No pide cuenta. Cada enlace compara 5 búsquedas en 5 años.

| Qué comparar | Enlaces | Qué resolvería |
| --- | --- | --- |
| Rutinas, calculadora y guía en español | [España](https://trends.google.com/trends/explore?date=today%205-y&geo=ES&q=calculadora%201rm,rutina%20torso%20pierna,rutina%20full%20body,rutina%205x5,sobrecarga%20progresiva&hl=es), [México](https://trends.google.com/trends/explore?date=today%205-y&geo=MX&q=calculadora%201rm,rutina%20torso%20pierna,rutina%20full%20body,rutina%205x5,sobrecarga%20progresiva&hl=es) | El orden entre rutinas, W3 y G1, y si suben en enero y septiembre |
| «Gym» y «gimnasio» | [España](https://trends.google.com/trends/explore?date=today%205-y&geo=ES&q=app%20gym,app%20gimnasio,rutina%20gym,rutina%20de%20gimnasio,plantilla%20gym&hl=es), [México](https://trends.google.com/trends/explore?date=today%205-y&geo=MX&q=app%20gym,app%20gimnasio,rutina%20gym,rutina%20de%20gimnasio,plantilla%20gym&hl=es) | La palabra de los títulos y del criterio 5 del nombre |
| Palabras de la herramienta en inglés | [Estados Unidos](https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=workout%20log,gym%20tracker,workout%20tracker,gym%20log,workout%20log%20template&hl=en), [Reino Unido](https://trends.google.com/trends/explore?date=today%205-y&geo=GB&q=workout%20log,gym%20tracker,workout%20tracker,gym%20log,workout%20log%20template&hl=en) | «Log» o «tracker», el peso de N1 y la estacionalidad |
| Calculadoras y guías en inglés | [Estados Unidos](https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=one%20rep%20max%20calculator,plate%20calculator,rpe%20calculator,progressive%20overload,hevy%20alternative&hl=en), [Reino Unido](https://trends.google.com/trends/explore?date=today%205-y&geo=GB&q=one%20rep%20max%20calculator,plate%20calculator,rpe%20calculator,progressive%20overload,hevy%20alternative&hl=en) | El orden entre W3, W4, W6, G1 y N4 |

## Planificador de palabras clave

Con la cuenta de Google Ads del dueño, pegar cada bloque y pedir las cifras de las búsquedas.

- Español: ubicaciones España y México, una cada vez; idioma español.
- Inglés: ubicaciones Estados Unidos y Reino Unido, una cada vez; idioma inglés.
- Apuntar por búsqueda y país lo que muestre, tal cual (cifra o intervalo), con la fecha.

Español:

```text
qué es 1rm
rutina torso pierna
rutina torso pierna 4 días
rutina gym mujer
rutina de gimnasio
cuánto peso levantar
plantilla entrenamiento gym
rutina gym principiante
diario de entrenamiento gym
calculadora 1rm
registro de entrenamiento gym
cómo registrar entrenamientos
calculadora 1rm press banca
tabla porcentajes 1rm
app para apuntar pesos gym gratis
app gym gratis
app para registrar entrenamientos
app para registrar entrenamientos gym
app para apuntar pesos gym
app para anotar pesos gym
registro de entrenamiento excel
registro de entrenamiento pdf
calculadora 1rm peso muerto
calculadora 1rm sentadilla
calculadora 1rm dominadas
fórmula epley
fórmula brzycki
calculadora rm
calcular rm
calculadora de porcentajes rm
peso de la barra olímpica
calculadora de discos gym
calculadora de discos
qué es rir en el gym
rpe y rir
rir
qué es rpe en gym
escala rpe
calculadora rpe
rutina full body 3 días
push pull legs
rutina 5x5
rutina push pull legs
sobrecarga progresiva
cuándo subir peso en el gimnasio
app para apuntar series gimnasio
registro de entrenamiento online
app gimnasio sin descargar
app gym sin registro
alternativa a hevy
calculadora de discos barra
5x5
cuánto peso subir cada semana
cómo hacer sentadillas
cómo hacer press banca
cómo hacer peso muerto
```

Inglés:

```text
workout log template
workout log
printable workout log
brzycki formula
what is 1rm
rpe chart
reps in reserve
rpe to rir
5x5 workout
full body workout 3 days a week
progressive overload
when to increase weight
strong app alternative
squat 1rm calculator
deadlift 1rm calculator
1rm percentage chart
how much should i lift
one rep max calculator
1rm calculator
rpe calculator
upper lower split
ppl routine
beginner gym routine
gym routine for women
bench press max calculator
barbell plate calculator
how to track workouts
workout tracker app free
workout tracker google sheets
hevy alternative
hevy alternative free
strong app alternative free
app to track gym workouts
workout log app
workout log app free
gym log app
gym tracker
workout tracker no subscription
workout app no account
workout log online
gym log
epley formula
plate calculator
rir calculator
what is rir in gym
push pull legs
5x5
gym tracker without app
how much weight to increase each week
how to bench press
how to squat
how to deadlift
```

### Qué puede cambiar con esas cifras

| Si sale | Cambia |
| --- | --- |
| Volúmenes distintos entre páginas empatadas (puestos 1 a 2, 4 a 6 y 8 a 11) | Dentro de cada grupo manda el volumen |
| «plate calculator» y «calculadora de discos gym» a la altura de las de 1RM, y a mano se ve poca competencia | W4 sube desde el puesto 15 |
| Las de plantilla, Excel, PDF e imprimible con pocas búsquedas | N1 baja detrás de las rutinas; si apenas hay, se quita |
| «app para apuntar series gimnasio», «registro de entrenamiento online» o «gym tracker without app» con búsquedas | Pueden ir en el texto de la portada; si no, fuera de los títulos |
| «registrar entrenamientos», «apuntar pesos gym» o «workout log» sin búsquedas | La portada se titula con otra búsqueda concreta que sí las tenga, no con «app gym gratis» ni «gym tracker» |
| Las búsquedas de RIR y RPE bajas en español | W6 baja detrás de R4 y R1 |
| «tabla porcentajes 1rm» y «1rm percentage chart» casi sin búsquedas | W5 queda como apartado de W3 |
| «hevy alternative» y «strong app alternative» con pocas búsquedas | No se escribe N4; queda AlternativeTo (fase 6) |
| Un orden distinto entre «rutina 5x5», full body, torso-pierna y push pull legs | R1 a R4 se reordenan así |
| «app gimnasio sin descargar» con búsquedas | W2 sube y se titula con esa frase |
| México muy distinto de España en las mismas búsquedas | Se decide qué país manda en vocabulario y orden |
| Estados Unidos y Reino Unido muy por encima de España y México | Cada página se escribe primero en inglés |
| En el bloque de abajo, las de «gym» por encima de las de «gimnasio» | Se confirma el criterio 5 del nombre; si no, se descarta |

Además, solo para elegir la palabra (no están en las tablas):

```text
app gym
app gimnasio
rutina gym
rutina gimnasio
```
