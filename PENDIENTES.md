# Pendientes de reps

El plan para convertir reps en una web pública seria, en español e inglés, que con el tiempo salga arriba en Google.

**Cómo se usa este archivo**

- Las fases van en orden; dentro de cada fase, las tareas también.
- Cada tarea dice qué hay que hacer, por qué y cuándo está hecha.
- Al terminar una tarea se marca `[x]` en la misma PR que la hace. Al cerrar una fase, se borra su sección y se apunta en el historial.
- «Reps» es el nombre provisional: se cambia en la fase 1.

---

## El objetivo

Una web que cualquiera abre desde el móvil o el ordenador para apuntar sus series. La próxima vez que entrena, ve lo que levantó y sabe cuánto subir.

- **Gratis, sin anuncios y sin cuenta obligatoria**, como hoy.
- **Entrar con Google es opcional**, y sirve para no perder tus marcas y tenerlas en todos tus dispositivos.
- **En español y en inglés.**
- **Que la encuentren en Google:** no compitiendo de frente con Hevy o Strong por «app de gimnasio», sino ganando búsquedas concretas donde una web sencilla y útil es mejor respuesta que una app que hay que instalar.

## Cómo está hoy (29/11/2026)

- React 19 y Astro, en TypeScript. Es una app instalable (PWA) que funciona sin conexión.
- Una portada en `giansegura.github.io/reps/` y la app en `/reps/app/`, publicadas en GitHub Pages.
- Interfaz solo en español.
- **Funciones:**
  - planes de entreno, con sus días y ejercicios;
  - cada entreno se rellena con lo de la última vez;
  - notas por ejercicio y superseries;
  - progreso con gráficas e historial;
  - compartir e importar planes;
  - copia de seguridad en un archivo.
- Los datos están solo en el navegador (`localStorage`), con migraciones entre versiones de los datos.
- Calidad: tests unitarios (Vitest), tests de extremo a extremo (Playwright), lint, CI y PRs con títulos tipo Conventional Commits.

**Lo que hoy frena el SEO:**
- La dirección es una subcarpeta de una página personal.
- «Reps» es una palabra genérica con la que nunca se sale primero.
- Hay una sola página pública.
- La app se pinta en el navegador, así que Google apenas ve contenido.

## Decisiones tomadas

### Lo que no se toca: instalarla en el móvil en dos toques

- Hoy reps se instala en el móvil desde el navegador (Safari: «Compartir», «Añadir a pantalla de inicio»; Chrome: «Instalar app»), sin tiendas, y funciona sin conexión.
- Es de lo que más gusta y se mantiene en todas las fases. La fase 2 lo mejora y la fase 5 lo usa para posicionar (ver abajo).


### Sin servidor, también con cuentas

- **Qué:**
  - Se entra con Google desde el navegador (Google Identity Services).
  - Cada usuario guarda sus datos en su propio Google Drive, en un archivo al que, de entre todas las apps, solo puede acceder esta (permiso `drive.file`). El usuario sí lo ve en su Drive y puede borrarlo o compartirlo; con la carpeta oculta de la app (`appDataFolder`) quedaría fuera de su vista.
  - Los datos siguen guardándose primero en el dispositivo: la app funciona sin conexión y sin cuenta, y cuando hay cuenta se sincroniza.
- **Por qué:** cero coste para siempre, nada que mantener ni que se caiga, y tus datos son tuyos. Es lo mismo que hace doji, así que se aprovecha lo aprendido.
- **Por qué `drive.file`:** Google lo considera un permiso no sensible, así que no hay que pasar la revisión de permisos sensibles, que es larga. Sí hace falta la verificación básica de la marca: nombre, dominio verificado en Search Console, portada y privacidad. Es gratis y se hace en la fase 4. El de «datos ocultos de la app» (`drive.appdata`) sería más limpio, pero hay que confirmar en la consola cómo lo clasifica Google. Si también es no sensible, se puede usar ese.

### Astro para la web, con la app dentro

- **Qué:**
  - [Astro](https://astro.build) genera páginas HTML estáticas: portada, calculadoras, rutinas y guías, en `/es/` y `/en/`.
  - La app y las calculadoras son componentes de React metidos en esas páginas («islas»), así que se reaprovecha casi todo el código actual.
  - El paso a TypeScript se hace a la vez.
- **Por qué:**
  - Google lee mejor el HTML ya hecho que una página que se monta en el navegador.
  - Astro trae de serie las rutas por idioma, el sitemap y páginas muy rápidas, y la velocidad también cuenta para posicionar.
  - Seguir solo con Vite obligaría a montar todo eso a mano.

### Alojamiento en Cloudflare Pages

- **Qué:** la web pasa de GitHub Pages a Cloudflare Pages, que también es gratis.
- **Por qué:**
  - Permite redirecciones de verdad (301) y cabeceras propias, necesarias para migrar sin perder lo ganado y para la seguridad.
  - Da una vista previa de cada PR.
  - Sirve desde servidores repartidos por todo el mundo.
  - GitHub Pages no hace nada de eso.
- Hace falta crear una cuenta de Cloudflare gratuita; la creas tú.

### Dominio propio

- **Qué:** reps tendrá su propio dominio (`.com` o `.app`), de unos 10–15 € al año, que se compra en la fase 1 junto con el nombre.
- **Por qué:**
  - para posicionar en Google es casi imprescindible: da autoridad, confianza en los resultados y una marca que se recuerda;
  - cambiar de dirección cuando ya hay posiciones hace perder buena parte de lo ganado, así que se decide desde el principio.
- Es el único gasto del proyecto. Decidido el 28/11/2026.

### Medir sin rastrear

- Google Search Console (gratis) dice con qué búsquedas apareces y cuántos clics recibes, sin poner nada en la web.
- Al principio, solo Search Console, sin analítica de visitas. Decidido el 29/11/2026. Si más adelante interesa saber cuánta gente usa la app, Cloudflare Web Analytics es gratis y no usa cookies.
- La promesa de «sin rastreo» se mantiene.

## Decisiones pendientes

1. **¿Organización de GitHub con el nuevo nombre? (en la fase 1).**
   - No hace falta: la marca la da el dominio propio, y la web no depende de GitHub (va en Cloudflare Pages).
   - A favor de crearla: es gratis y el repo quedaría con el nombre del producto (`<nombre>/<nombre>`), como `dojicharts/doji`.
   - Recomendación: crearla cuando esté elegido el nombre, por coherencia, pero mover el repo en la fase 6 (ver fase 1).

---

## Fase 0: estudiar qué busca la gente

Objetivo: saber qué escribe en Google, en español y en inglés, la persona que debería acabar en la web. Todo lo demás (nombre, páginas, textos) sale de aquí.

- [x] **Lista semilla** de búsquedas posibles. Hipótesis a comprobar, no conclusiones:
  - **La herramienta:** «app para apuntar series gimnasio», «registro de entrenamiento online», «workout log online», «gym tracker without app».
  - **Calculadoras:** «calculadora 1RM», «one rep max calculator», «calculadora de discos barra», «plate calculator», «calculadora RPE», «RIR».
  - **Rutinas:** «rutina full body 3 días», «rutina torso pierna», «push pull legs», «5x5».
  - **Progresión:** «sobrecarga progresiva», «cuánto peso subir cada semana».
  - **Ejercicios:** «cómo hacer press banca». Tiene muchísima competencia, así que va al final.
- [ ] **Ampliar la lista con herramientas gratuitas:**
  - el autocompletado de Google y las «Otras preguntas de los usuarios»;
  - Google Trends, para comparar y ver la estacionalidad (enero y septiembre suben);
  - el Planificador de palabras clave de Google Ads, que es gratis con una cuenta de Ads sin gastar nada y da volúmenes aproximados.
  - Hecho en parte (29/11/2026): el autocompletado de Google. Falta: las «Otras preguntas» (Google pide un captcha), Google Trends (responde 429; sin estacionalidad) y el Planificador (necesita la cuenta de Ads del dueño). Las búsquedas para pegar están al final de `docs/seo/palabras-clave.md`.
- [x] **Estudiar a la competencia:** qué páginas les traen visitas y qué no cubren.
  - StrengthLog: buen ejemplo de calculadoras y guías que traen tráfico;
  - Hevy, Strong y FitNotes;
  - las webs de calculadoras de 1RM y de discos;
  - en español, los artículos tipo «mejores apps para registrar el gimnasio».
  - Lo que ya se ve: casi todas son apps que hay que instalar, piden cuenta y esconden la calculadora de discos o el 1RM detrás de pago. Ahí está nuestro hueco: web, gratis, sin cuenta y con todo incluido.
  - Hecho (29/11/2026) sin datos de visitas, que no hay en fuentes gratuitas: se ha mirado qué páginas responden cada búsqueda. Lo que se confirma de la frase anterior está en «Hipótesis» de `docs/seo/palabras-clave.md`. El hueco queda en duda: en inglés, RackMath ya junta calculadoras y un registro web que se puede usar sin cuenta, aunque pide crear una (probado con una serie).
- [ ] **Resultado:** `docs/seo/palabras-clave.md`, una tabla por idioma con cada búsqueda, su volumen aproximado, lo difícil que es, qué busca la persona (aprender, calcular, una herramienta) y qué página nuestra la responde. Agrupada en temas, con prioridad: primero mucho volumen y poca competencia.
  - Hecho en parte (29/11/2026): están las dos tablas, con el volumen en niveles relativos estimados, a confirmar con el Planificador. Falta la dificultad de las filas «Sin dato» y «No mirada»; en español, 18 de las 29 búsquedas de volumen Alta o Media. Además, las fuentes usadas solo muestran poca competencia en una búsqueda, de volumen Baja, así que la prioridad sale del volumen y de apartar las claramente difíciles.

**Hecha cuando:** está la tabla, y de ella sale la lista de páginas de la fase 5 y los criterios para el nombre.

## Fase 1: nombre, dominio y marca

- [ ] **Criterios del nombre:**
  - funciona en español y en inglés;
  - es corto y fácil de escribir y de decir;
  - tiene el dominio libre;
  - no choca con otra app de fitness;
  - si encaja de forma natural, recuerda a lo que hace (series, levantar, progresar).
- [ ] **Proponer 10 nombres** con su dominio comprobado. Ya se miró uno de ejemplo: `liftnote.app` estaba libre el 28/11/2026, y casi todos los evidentes (`liftlog`, `repbook`, `gymnote`…) están cogidos.
- [ ] **Elegir el nombre y comprar el dominio**, con renovación automática para que no caduque y lo coja otro.
- [ ] **No renombrar ni mover el repo todavía.** GitHub redirige el código, pero no las direcciones de GitHub Pages: `giansegura.github.io/reps/app/` dejaría de abrir y la gente no llegaría a sus datos. El repo se renombra en la fase 6, cuando la mudanza de la fase 3 esté funcionando.
- [ ] **Identidad:** logo e icono, colores y tipografía. Ojo: hoy la app carga cuatro tipografías (Barlow, Barlow Condensed, Barlow Semi Condensed y Big Shoulders Display), y quizá sobran.

**Hecha cuando:** hay nombre, dominio comprado y repo renombrado.

## Fase 2: revisar a fondo la experiencia de uso

Objetivo: que apuntar una serie sea lo más rápido posible y que alguien que llega desde Google entienda la app en segundos.

- [x] **Recorrer la app como un usuario nuevo y como uno habitual**, con tareas reales, y anotar cada fricción:
  - primera vez: llegar, entender, crear o elegir un plan y apuntar el primer entreno;
  - un entreno normal: abrir, ver lo de la última vez, apuntar las series y terminar;
  - cambiar un plan a mitad de semana;
  - mirar el progreso de un ejercicio.
- [x] **Medir los toques por serie** apuntada: el número clave. Que repetir la serie de la última vez cueste un toque.
- [x] **Primera vez:** hoy la app arranca con un único plan por defecto (`src/data/plan.js`). Que la persona elija entre varias rutinas listas (full body, torso-pierna, push-pull-legs…), según los días que entrena, y que la use con un toque. Esto se conecta con las páginas de rutinas de la fase 5.
- [x] **Decidir qué entra y qué no:** temporizador de descanso, calculadora de discos y 1RM dentro de la app, unidades kg/lb (imprescindible para el inglés), récords personales. Cada función tiene que ganarse su sitio: la sencillez es el valor de la app.
- [ ] **Instalar en el móvil, aún más fácil:**
  - en Android y en Chrome de escritorio, un botón propio «Instalar la app» que lanza la instalación del navegador directamente;
  - en iPhone, donde no se puede lanzar, un aviso con los dos pasos dibujados («Compartir» y «Añadir a pantalla de inicio»);
  - ofrecerlo en el momento justo (tras el primer entreno, no nada más llegar);
  - icono, nombre y pantalla de arranque cuidados, para que parezca una app de tienda.
  - Decidido para Android y Chrome de escritorio (decisión 18 de `docs/ux/revision.md`). Falta iPhone: la decisión 19 no se aprobó, así que hay que dibujar el aviso tras el primer entreno y probar en un iPhone si la app instalada conserva lo guardado en Safari.
- [x] **Accesibilidad y móvil:** botones grandes para usar con una mano y sudando, buen contraste en un gimnasio con luz fuerte, y lector de pantalla.
- [x] **Resultado:** `docs/ux/revision.md`, con lo encontrado, lo que se cambia y bocetos de las pantallas nuevas, aprobados antes de construir.

**Hecha cuando:** los cambios están decididos y dibujados.

## Fase 3: la nueva base

- [x] **Pasar a Astro + TypeScript**, con la app como isla de React. La app debe hacer lo mismo que hoy, y los tests unitarios y de Playwright deben seguir pasando.
  - Hecho (29/11/2026): la portada es HTML estático y la app una isla de React, con las mismas direcciones (`/reps/` y `/reps/app/`). Se comprobó que se conservan los datos guardados y la app instalada, con y sin conexión.
- [ ] **Dos idiomas:**
  - rutas `/es/` y `/en/`;
  - textos sacados a archivos de traducción;
  - el idioma se elige por el navegador la primera vez y luego se puede cambiar;
  - fechas, números y unidades según el idioma (kg en español, kg o lb a elegir en inglés).
- [ ] **PWA:** sigue instalándose y funcionando sin conexión.
  - Hecho en parte (29/11/2026): sigue instalándose y funcionando sin conexión con la nueva base en GitHub Pages; falta comprobarlo en Cloudflare Pages.
- [x] **Todo al día:** Node LTS más reciente (26), últimas dependencias y Dependabot semanal.
  - Hecho (29/11/2026): Node 26 y dependencias al día salvo TypeScript 7, que aún no admiten typescript-eslint ni @astrojs/check; Dependabot ya era semanal.
- [ ] **Publicar en Cloudflare Pages** con el dominio nuevo, con vista previa de cada PR y despliegue al mergear en `main`, solo si el CI pasa.
- [ ] **Construir los cambios de la fase 2.** Las decisiones aprobadas están al final de `docs/ux/revision.md`: todas menos la 6 y la 19.
- [ ] **Llevarse los datos desde la web vieja.** Esto es importante: los datos de cada usuario están en el navegador asociados a `giansegura.github.io`, y la web nueva no puede leerlos.
  - En la app vieja, un aviso «Nos mudamos» con un botón que abre la nueva y le pasa los datos en la propia dirección (tras `#`, que no viaja a ningún servidor). La nueva los importa.
  - La copia por archivo sigue sirviendo como plan B.
  - Mantener la app vieja con ese aviso unos meses.

**Hecha cuando:** la app nueva está en el dominio nuevo, en dos idiomas, y un usuario de la vieja se pasa con un toque sin perder nada.

## Fase 4: entrar con Google y sincronizar

- [ ] **Proyecto de Google Cloud propio de la app**, con la pantalla de consentimiento publicada, la portada y la privacidad en el dominio nuevo, y un cliente de tipo «Aplicación web» con el dominio autorizado. Son los mismos pasos que en doji.
- [ ] **«Entrar con Google» opcional**, en Ajustes y tras el primer entreno: «Guarda tus marcas para no perderlas».
- [ ] **Sincronización:**
  - los datos se guardan primero en el dispositivo y se suben al poco de cada cambio;
  - al abrir la app, trae lo nuevo.
  - Mezclar es más fácil que en doji, porque los entrenos casi solo se añaden: se juntan por identificador, sin pisar nada. Los planes, que sí se editan, se resuelven por fecha de cambio.
- [ ] **Sin conexión o si Google falla:** todo sigue funcionando y se sincroniza al volver. La app lo dice sin alarmar.
- [ ] **Cerrar sesión** deja los datos en el dispositivo; el archivo de Drive es del usuario.
- [ ] **Política de privacidad** en los dos idiomas, explicando exactamente qué se guarda y dónde.

**Hecha cuando:** apuntas en el móvil, abres en el ordenador con la misma cuenta y ahí está.

## Fase 5: páginas para Google

Las páginas concretas salen de la tabla de la fase 0. Esta es la estructura esperada.

- [ ] **Portada** por idioma, centrada en la búsqueda principal de la herramienta: qué es, captura, «Empezar sin cuenta».
- [ ] **Página «Instalar en el móvil»** por idioma (iPhone y Android, con capturas). Responde a búsquedas como «app gimnasio sin descargar de la tienda» y sirve de enlace para compartir.
- [ ] **Calculadoras**, una página cada una y en los dos idiomas: 1RM (varias fórmulas), discos de la barra, porcentajes del 1RM y RPE/RIR. Cada una explica cómo funciona y enlaza a la app («Apunta tus series y la app lo calcula sola»).
- [ ] **Rutinas listas para usar:** una página por rutina, con qué es, para quién y la tabla de días y ejercicios. Un botón «Usar esta rutina» la carga en la app, conectado con la fase 2.
- [ ] **Guías cortas** que respondan preguntas reales de la fase 0 (sobrecarga progresiva, cuánto subir, cómo apuntar el entreno). Pocas y muy buenas, mejor que muchas flojas.
- [ ] **SEO técnico, en todas las páginas:**
  - título y descripción únicos;
  - `hreflang` entre `/es/` y `/en/`, y `canonical`;
  - `sitemap.xml` y `robots.txt`;
  - datos estructurados (`SoftwareApplication` en la portada, `BreadcrumbList`);
  - imagen para compartir propia de cada página;
  - enlaces internos entre calculadoras, rutinas y app;
  - una página 404 útil.
- [ ] **Velocidad:** cumplir de sobra las Core Web Vitals (LCP < 2,5 s, INP < 200 ms, CLS < 0,1) en el móvil, y comprobarlo con Lighthouse en el CI.

**Hecha cuando:** las páginas prioritarias de la tabla están publicadas en los dos idiomas y pasan Lighthouse.

## Fase 6: lanzamiento y que la gente llegue

- [ ] **Search Console y Bing Webmaster Tools** con el dominio nuevo y el sitemap enviado.
- [ ] **Renombrar el repo** (o moverlo a la organización con el nombre nuevo) y crear otro pequeño llamado `reps` que siga publicando en `giansegura.github.io/reps/` el aviso de mudanza y el botón que lleva los datos a la web nueva.
- [ ] **Redirigir la web vieja:** `giansegura.github.io/reps` apunta a la nueva con `canonical` y redirección. GitHub Pages no permite 301, así que se hace con meta refresh y el aviso de la fase 3.
- [ ] **Enlaces desde otros sitios**, que es lo que más pesa en Google después del contenido:
  - AlternativeTo, como alternativa gratuita a Strong y Hevy;
  - Product Hunt;
  - listas de apps libres y gratuitas;
  - el README del repo;
  - comunidades de Reddit y foros de gimnasio en español e inglés, respetando sus normas sobre autopromoción y aportando algo útil, no solo el enlace;
  - un artículo contando cómo está hecha, en dev.to o Medium.
- [ ] **Prensa de apps:** los artículos tipo «mejores apps para registrar el gimnasio» aceptan sugerencias. Escribirles cuando la app esté pulida.

**Hecha cuando:** la web está en Google en los dos idiomas y hay al menos 10 enlaces de sitios reales.

## Fase 7: medir y crecer

- [ ] **Revisión mensual en Search Console:**
  - búsquedas por las que se aparece en la página 2 y se podría subir (mejorar esa página);
  - búsquedas nuevas que se podrían responder (una página nueva);
  - páginas que pierden clics.
- [ ] **Calendario:** preparar o mejorar contenido antes de enero y septiembre, cuando más gente empieza a entrenar.
- [ ] **Escuchar a los usuarios:** un enlace «¿Echas algo en falta?» que lleve a las incidencias de GitHub.

---

## Historial

- **28/11/2026:** decidido el objetivo (web pública en español e inglés, entrar con Google opcional, SEO a largo plazo) y la base: sin servidor, Drive del usuario, Astro y Cloudflare Pages. Se compra un dominio propio.
- **29/11/2026:** aprobadas las decisiones de la revisión de uso, menos la 6 (añadir series y cambiar ejercicios durante el entreno) y la 19 (ofrecer la instalación en iPhone nada más llegar).
