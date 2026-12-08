# Pendientes de gymdiary

El plan para convertir gymdiary en una web pública seria, en español e inglés, que con el tiempo salga arriba en Google.

**Cómo se usa este archivo**

- Cada tarea pendiente es una incidencia de GitHub en `giansegura/gymdiary`, con qué hay que hacer, por qué y «Hecha cuando». Aquí solo se enlaza.
- Las fases van en orden, y dentro de cada fase las incidencias van en el orden de su lista. Los títulos no llevan número.
- Etiquetas: una por fase (`fase-0` a `fase-7`); `decide-el-dueño` si necesita al dueño (aprobar, comprar, probar en su móvil); `bloqueada` si espera a otra incidencia, con el motivo en la descripción; `en-curso` si alguien la está haciendo, con la rama en la descripción. Cada fase tiene su hito.
- La PR que hace una tarea cierra su incidencia («Closes #N») y no quita ni marca nada en las listas de este archivo; solo cambia el plan cuando su «Hecha cuando» lo pide. Al cerrarse una incidencia, se quita `bloqueada` a las que solo esperaban por ella.
- Las incidencias cerradas se quedan en su lista hasta que se cierra su fase.
- Una tarea nueva: se abre su incidencia, con su etiqueta y su hito, y se añade aquí en su sitio.
- Cuando se cierra una fase entera, se borra su sección y se apunta en el historial de abajo.
- El nombre es **gymdiary**, elegido el 30/11/2026. El repo se llama `giansegura/gymdiary` desde el 3/12/2026 ([#92](https://github.com/giansegura/gymdiary/issues/92)); los enlaces a `giansegura/reps` los redirige GitHub.

---

## El objetivo

Una web que cualquiera abre desde el móvil o el ordenador para apuntar sus series. La próxima vez que entrena, ve lo que levantó y sabe cuánto subir.

- **Gratis, sin anuncios y sin cuenta obligatoria**, como hoy.
- **Entrar con Google es opcional**, y sirve para no perder tus marcas y tenerlas en todos tus dispositivos.
- **En español y en inglés.**
- **Que la encuentren en Google:** no compitiendo de frente con Hevy o Strong por «app de gimnasio», sino ganando búsquedas concretas donde una web sencilla y útil es mejor respuesta que una app que hay que instalar.

## Cómo está hoy (8/12/2026)

- **gymdiary**, en `https://gymdiary.pages.dev` (Cloudflare Pages, con una vista previa por PR).
- React 19 y Astro, en TypeScript. Es una app instalable (PWA) que funciona sin conexión.
- En español y en inglés: la app, la portada de cada idioma, la política de privacidad y las páginas para Google.
- **Funciones:**
  - pantalla de primera vez con tres rutinas listas;
  - planes de entreno, con sus días y ejercicios;
  - cada entreno se rellena con lo de la última vez, y apuntar una serie cuesta menos teclas;
  - descanso con vibración, que sobrevive a recargar;
  - etiqueta «Récord», kg y lb, y Progreso abre en el peso máximo y el último ejercicio mirado;
  - notas por ejercicio y superseries;
  - compartir e importar planes, y copia de seguridad en un archivo;
  - ofrece la instalación tras guardar un entreno en Android y Chrome de escritorio;
  - enlace «¿Echas algo en falta?» a las incidencias de GitHub.
- **Páginas para Google:** calculadoras (1RM, porcentajes, RPE y RIR, discos), rutinas (cada una con un botón que la añade a la app), guías (peso y cuándo subirlo, sobrecarga progresiva, cómo apuntar los entrenos, plantilla de registro), guías de press de banca, sentadilla y peso muerto, y la alternativa a Hevy y Strong en inglés. Cada página tiene su título, imagen para compartir y datos para buscadores. Las rutinas y las guías se enlazan entre sí, y los ejercicios de las rutinas que tienen guía, con ella (el resto, como el remo o el press militar, sale sin enlace).
- Los datos están solo en el navegador (`localStorage`), con migraciones entre versiones de los datos. Una sola ventana de la app a la vez, para que ninguna pise a otra.
- Calidad: tests unitarios (Vitest), de extremo a extremo (Playwright), lint, Lighthouse en el CI, CodeQL y PRs con títulos tipo Conventional Commits.

**Lo que aún frena el SEO:**
- La web no está dada de alta en Search Console ni en Bing ([#91](https://github.com/giansegura/reps/issues/91)).
- Aún no hay enlaces desde otros sitios ([#94](https://github.com/giansegura/reps/issues/94)).

## Decisiones tomadas

### Lo que no se toca: instalarla en el móvil en dos toques

- Hoy gymdiary se instala en el móvil desde el navegador (Safari: «Compartir», «Añadir a pantalla de inicio»; Chrome: «Instalar app»), sin tiendas, y funciona sin conexión.
- Es de lo que más gusta y se mantiene en todas las fases. La fase 2 lo mejora y la fase 5 lo usa para posicionar (ver abajo).


### Sin servidor, también con cuentas

- **Qué:**
  - Se entra con Google desde el navegador (Google Identity Services).
  - Cada usuario guarda sus datos en su propio Google Drive, en un archivo al que, de entre todas las apps, solo puede acceder esta (permiso `drive.file`). El usuario sí lo ve en su Drive y puede borrarlo o compartirlo; con la carpeta oculta de la app (`appDataFolder`) quedaría fuera de su vista.
  - Los datos siguen guardándose primero en el dispositivo: la app funciona sin conexión y sin cuenta, y cuando hay cuenta se sincroniza.
- **Por qué:** cero coste para siempre, nada que mantener ni que se caiga, y tus datos son tuyos. Es lo mismo que hace doji, así que se aprovecha lo aprendido.
- **Por qué `drive.file`:** Google lo considera un permiso no sensible, así que no hay que pasar la revisión de permisos sensibles, que es larga. Sí hace falta la verificación básica de la marca: nombre, dirección verificada en Search Console (`gymdiary.pages.dev`, ver «Sin dominio propio»), portada y privacidad. Es gratis y se hace en la fase 4. El de «datos ocultos de la app» (`drive.appdata`) sería más limpio, pero hay que confirmar en la consola cómo lo clasifica Google. Si también es no sensible, se puede usar ese.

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

- **Qué:** la web está en [Cloudflare Pages](https://developers.cloudflare.com/pages/), plan gratis, en `https://gymdiary.pages.dev`: portada en `/` (según el idioma del navegador), `/es/` y `/en/`, y app en `/app/es/` y `/app/en/`. Decidido el 30/11/2026; cambia lo decidido el 29/11/2026 (Vercel).
- **Cómo se publica:** el proyecto `gymdiary` es de Direct Upload, lo crea el dueño para reservar el nombre y [no se puede conectar a Git después](https://developers.cloudflare.com/pages/get-started/direct-upload/). Publica GitHub Actions [con Wrangler](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) (`wrangler pages deploy`): `main` solo si pasa el CI, y cada PR como despliegue de rama ([#52](https://github.com/giansegura/reps/issues/52)). Usa un token de Cloudflare que solo tiene «Cloudflare Pages: Edit» y el identificador de la cuenta, como secretos del repositorio ([#106](https://github.com/giansegura/reps/issues/106)).
- **Por qué:**
  - En Vercel y Netlify los nombres claros estaban cogidos; en Cloudflare Pages están libres. La reserva de `gymdiary.pages.dev` se confirma al crear el proyecto ([#106](https://github.com/giansegura/reps/issues/106)).
  - La cuenta ya existe ([#51](https://github.com/giansegura/reps/issues/51)).
  - Cada proyecto en una plataforma gratuita distinta: doji en GitHub Pages, gymdiary en Cloudflare Pages; Vercel y Netlify quedan para futuros proyectos.
  - Redirecciones de verdad (301), en [`_redirects`](https://developers.cloudflare.com/pages/configuration/redirects/), y cabeceras propias, en [`_headers`](https://developers.cloudflare.com/pages/configuration/headers/), necesarias para cambiar direcciones sin perder lo ganado y para la seguridad.
  - [Vista previa](https://developers.cloudflare.com/pages/configuration/preview-deployments/) de cada PR, con `noindex`.
  - Sirve desde [348 ciudades](https://www.cloudflare.com/network/).
  - GitHub Pages no da redirecciones ni cabeceras propias ni vistas previas.
- **Límites del plan gratis** (leídos en la documentación de Cloudflare el 30/11/2026):
  - Peticiones a archivos estáticos [gratis y sin límite](https://developers.cloudflare.com/pages/functions/pricing/#static-asset-requests), y tráfico [sin límite](https://www.cloudflare.com/products/pages/); aun así, Cloudflare puede [limitar las peticiones un tiempo](https://www.cloudflare.com/service-specific-terms-developer-platform/) si cargan su red.
  - [20.000 archivos por web, 25 MiB por archivo, 100 proyectos por cuenta](https://developers.cloudflare.com/pages/platform/limits/), 2.100 redirecciones (100 de ellas dinámicas) y 100 reglas de cabeceras. Las 500 compilaciones al mes de esa página son las que hace Pages desde Git, y aquí compila GitHub Actions; la [portada de su documentación](https://developers.cloudflare.com/pages/) habla de 500 despliegues al mes y no aclara si cuentan las subidas con Wrangler.
  - Los despliegues se guardan [30 días, además de los 100 últimos y el de producción](https://developers.cloudflare.com/pages/platform/limits/#deployments); se puede [volver](https://developers.cloudflare.com/pages/configuration/rollbacks/) a cualquiera de producción que siga guardado.
  - Las vistas previas [son públicas](https://developers.cloudflare.com/pages/configuration/preview-deployments/) si no se pone una regla de Access. Los PRs de un fork y los de Dependabot no tienen: GitHub [no les da los secretos](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
  - Sin un `404.html`, una dirección que no existe responde [200 con la portada](https://developers.cloudflare.com/pages/configuration/serving-pages/).
  - La dirección `*.pages.dev` [no se puede cambiar](https://developers.cloudflare.com/pages/platform/known-issues/) sin borrar el proyecto, y algunos clientes automáticos reciben un 403, por una comprobación que no se puede apagar.
  - Cloudflare puede [cambiar el nombre de un `pages.dev`](https://www.cloudflare.com/service-specific-terms-developer-platform/) por cualquier motivo, e intentará avisar una semana antes, salvo que sea por incumplir sus condiciones. Estas prohíben una dirección con el nombre de otra empresa, organización o persona, o con palabras engañosas u ofensivas, y entonces puede suspender o cerrar el proyecto o la cuenta al momento. Además, puede [cerrar el servicio gratuito o la cuenta](https://www.cloudflare.com/terms/) (puntos 2.6 y 8).
  - Para webs estáticas nuevas, Cloudflare [recomienda Workers](https://developers.cloudflare.com/pages/); esa página no da fecha de fin de Pages. La web sigue siendo HTML estático, sin nada de Cloudflare salvo `_redirects` y `_headers`, para poder mudarla.

### Sin dominio propio

- **Qué:** no se compra ningún dominio. La dirección es `gymdiary.pages.dev`, con el nombre elegido en la fase 1, y el proyecto se queda sin gastos. Decidido el 29/11/2026; cambia lo decidido el 28/11/2026 (un `.com` o `.app`, de unos 10–15 € al año). La plataforma y el nombre son del 30/11/2026.
- **Por qué:** lo mismo que el alojamiento: probar las plataformas gratuitas tal cual son.
- **Qué pierde el SEO y qué se hace:**
  - **La dirección es prestada.** Crear el proyecto reserva `gymdiary.pages.dev`, pero Cloudflare puede [cambiarle el nombre](https://www.cloudflare.com/service-specific-terms-developer-platform/) y [cerrar el servicio gratuito o la cuenta](https://www.cloudflare.com/terms/). Si se pierde la dirección, se pierden sus posiciones y sus enlaces, sin poder redirigir.
    - Qué se hace: el proyecto se crea en cuanto está elegido el nombre ([#106](https://github.com/giansegura/reps/issues/106)); la web sigue siendo HTML estático, sin nada de Cloudflare salvo `_redirects` y `_headers`, para poder mudarla; y los datos tienen la copia en archivo y, en la fase 4, Drive.
  - **El alojamiento gratuito se comparte con desconocidos.** Google avisa de que, si buena parte de las páginas de un alojamiento son spam, [puede actuar contra todo el servicio](https://support.google.com/webmasters/answer/9044175).
    - Qué se hace: mirar «Acciones manuales» en Search Console ([#96](https://github.com/giansegura/reps/issues/96)) y tener la web lista para mudarse.
  - **Menos marca y confianza en los resultados.** Se ve `gymdiary.pages.dev`, no un dominio propio. Cuánto cuesta no está medido. Google dice que [las palabras del dominio apenas influyen y que la terminación casi no importa](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): por ese lado se pierde marca, no relevancia.
    - Qué se hace: un nombre propio que se recuerde, en los títulos y como [nombre del sitio](https://developers.google.com/search/docs/appearance/site-names) con datos estructurados ([#71](https://github.com/giansegura/reps/issues/71)); Google lo admite en un subdominio, pero no en una carpeta. Y enlaces de sitios reales ([#94](https://github.com/giansegura/reps/issues/94)).
  - **Si algún día se compra un dominio, hay que mudar la web.** Según Google, [con redirecciones permanentes no se pierde PageRank, pero las posiciones pueden oscilar un tiempo](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes), y enseñar las direcciones nuevas puede llevar unas semanas. Y los datos guardados en el navegador se quedan en la dirección vieja.
    - Qué se hace: si la dirección sigue siendo nuestra, Cloudflare explica cómo [redirigirla al dominio](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/) con Bulk Redirects y una redirección permanente (301), y Search Console tiene el [cambio de dirección](https://support.google.com/webmasters/answer/9370220) (para dominios y subdominios, no para carpetas). Los datos guardados en el navegador no pasan solos: habría que llevarlos con la copia en archivo.
  - **Search Console solo por prefijo de URL.** La propiedad de dominio [pide un registro DNS](https://support.google.com/webmasters/answer/34592), que en `.pages.dev` es de Cloudflare.
    - Qué se hace: verificar con un [archivo HTML o una etiqueta meta](https://support.google.com/webmasters/answer/9008080) ([#91](https://github.com/giansegura/reps/issues/91)).
  - **La marca en «Entrar con Google» está por confirmar.** Google pide verificar el dominio que queda [justo debajo de un sufijo público](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification); `pages.dev` está en la [lista de sufijos públicos](https://publicsuffix.org/list/public_suffix_list.dat), así que sería `gymdiary.pages.dev`.
    - Qué se hace: confirmarlo en la consola ([#66](https://github.com/giansegura/reps/issues/66)). Si Google admite la dirección pero no verifica la marca, con permisos no sensibles la verificación [no es obligatoria](https://support.google.com/cloud/answer/13463073): solo faltarían el nombre y el logo en su pantalla. Si no la admite como [dominio autorizado](https://support.google.com/cloud/answer/15549049), no se podría entrar con Google desde esa dirección y habría que decidir otra cosa.

### Medir sin rastrear

- Google Search Console (gratis) dice con qué búsquedas apareces y cuántos clics recibes, sin poner nada en la web.
- Al principio, solo Search Console, sin analítica de visitas. Decidido el 29/11/2026. Si más adelante interesa saber cuánta gente usa la app, Cloudflare Web Analytics es gratis y no usa cookies.
- La promesa de «sin rastreo» se mantiene.

### Sin organización de GitHub

- **Qué:** el repo es `giansegura/gymdiary`, renombrado el 3/12/2026 ([#92](https://github.com/giansegura/gymdiary/issues/92)), sin organización. Lo decidió el dueño el 3/12/2026 ([#44](https://github.com/giansegura/gymdiary/issues/44)).
- **Por qué:** una organización solo haría falta para publicar en `<org>.github.io`, y gymdiary se publica en Cloudflare Pages. Si algún día se quiere, se mueve el repo y GitHub redirige.

## Decisiones pendientes

Ninguna por ahora.

## Lo que espera al dueño

Las incidencias con `decide-el-dueño` que siguen abiertas, en el orden de las fases:

- [#37](https://github.com/giansegura/reps/issues/37) Pegar las búsquedas en el Planificador de palabras clave (fase 0; de ella espera [#40](https://github.com/giansegura/reps/issues/40)).
- [#45](https://github.com/giansegura/reps/issues/45) Identidad: logo, icono, colores y tipografía (fase 1).
- [#46](https://github.com/giansegura/reps/issues/46) Probar en un iPhone si la app instalada conserva lo guardado en Safari (fase 2; de ella espera [#47](https://github.com/giansegura/reps/issues/47)).
- [#47](https://github.com/giansegura/reps/issues/47) Dibujar el aviso de instalar en iPhone tras el primer entreno (fase 2; de ella espera [#63](https://github.com/giansegura/reps/issues/63)).
- [#49](https://github.com/giansegura/reps/issues/49) Probar en un móvil real la app instalada tras pasar a Astro (fase 3).
- [#63](https://github.com/giansegura/reps/issues/63) Construir el aviso de instalar en iPhone (fase 3; de ella espera [#89](https://github.com/giansegura/reps/issues/89)).
- [#66](https://github.com/giansegura/reps/issues/66) Proyecto de Google Cloud propio de la app (fase 4; de ella esperan [#67](https://github.com/giansegura/reps/issues/67) a [#70](https://github.com/giansegura/reps/issues/70)).
- [#91](https://github.com/giansegura/reps/issues/91) Search Console y Bing Webmaster Tools con la dirección nueva (fase 6; de ella espera [#96](https://github.com/giansegura/reps/issues/96)).
- [#94](https://github.com/giansegura/reps/issues/94) Conseguir enlaces desde otros sitios (fase 6).
- [#95](https://github.com/giansegura/reps/issues/95) Proponer la app a los artículos de «mejores apps» (fase 6).

El resto de lo abierto espera a una de estas, salvo [#50](https://github.com/giansegura/reps/issues/50), que espera a que typescript-eslint y @astrojs/check admitan TypeScript 7.

---

## Fase 0: estudiar qué busca la gente

Objetivo: saber qué escribe en Google, en español y en inglés, la persona que debería acabar en la web. Todo lo demás (nombre, páginas, textos) sale de aquí.

1. [#37](https://github.com/giansegura/reps/issues/37) Pegar las búsquedas en el Planificador de palabras clave
2. [#40](https://github.com/giansegura/reps/issues/40) Pasar al estudio las cifras del Planificador

Hechas el 4/12/2026: la dificultad de las búsquedas que no la tenían, en `docs/seo/dificultad.md` ([#39](https://github.com/giansegura/gymdiary/issues/39)), y Google Trends y las preguntas, en `docs/seo/tendencias-y-preguntas.md` ([#38](https://github.com/giansegura/gymdiary/issues/38)): enero sube en los dos idiomas y septiembre no, y 233 búsquedas candidatas esperan al Planificador ([#37](https://github.com/giansegura/reps/issues/37)).

**Hecha cuando:** está la tabla, y de ella sale la lista de páginas de la fase 5 y los criterios para el nombre.

## Fase 1: nombre y marca

1. [#45](https://github.com/giansegura/reps/issues/45) Identidad: logo, icono, colores y tipografía

Elegido el 30/11/2026: **gymdiary**, en `gymdiary.pages.dev` ([#43](https://github.com/giansegura/reps/issues/43)). Decidido el 3/12/2026: sin organización de GitHub ([#44](https://github.com/giansegura/gymdiary/issues/44)), y el repo ya es `giansegura/gymdiary` ([#92](https://github.com/giansegura/gymdiary/issues/92)). Queda de la marca la identidad y cómo se escribe el nombre ([#45](https://github.com/giansegura/reps/issues/45)).

**Hecha cuando:** hay nombre (gymdiary) con su dirección reservada, y están decididas la identidad y la organización de GitHub.

## Fase 2: revisar a fondo la experiencia de uso

Objetivo: que apuntar una serie sea lo más rápido posible y que alguien que llega desde Google entienda la app en segundos.

1. [#46](https://github.com/giansegura/reps/issues/46) Probar en un iPhone si la app instalada conserva lo guardado en Safari
2. [#47](https://github.com/giansegura/reps/issues/47) Dibujar el aviso de instalar en iPhone tras el primer entreno

**Hecha cuando:** los cambios están decididos y dibujados.

## Fase 3: la nueva base

1. [#49](https://github.com/giansegura/reps/issues/49) Probar en un móvil real la app instalada tras pasar a Astro
2. [#50](https://github.com/giansegura/reps/issues/50) Pasar a TypeScript 7 cuando lo admitan typescript-eslint y @astrojs/check
3. [#63](https://github.com/giansegura/reps/issues/63) Construir el aviso de instalar en iPhone (el último cambio de la fase 2 que queda por construir; las decisiones están al final de `docs/ux/revision.md`)

**Hecha cuando:** la app está en `gymdiary.pages.dev`, en dos idiomas.

## Fase 4: entrar con Google y sincronizar

1. [#66](https://github.com/giansegura/reps/issues/66) Proyecto de Google Cloud propio de la app
2. [#67](https://github.com/giansegura/reps/issues/67) «Entrar con Google» opcional
3. [#68](https://github.com/giansegura/reps/issues/68) Sincronizar con el Drive del usuario
4. [#69](https://github.com/giansegura/reps/issues/69) Sin conexión o si Google falla, todo sigue funcionando
5. [#70](https://github.com/giansegura/reps/issues/70) Cerrar sesión deja los datos en el dispositivo

**Hecha cuando:** apuntas en el móvil, abres en el ordenador con la misma cuenta y ahí está.

## Fase 5: páginas para Google

Las páginas salen de la tabla de la fase 0, en el orden de «Páginas de la fase 5, en orden» de `docs/seo/palabras-clave.md`.

1. [#89](https://github.com/giansegura/reps/issues/89) Página: instalar en el móvil

**Hecha cuando:** las páginas prioritarias de la tabla están publicadas en los dos idiomas y pasan Lighthouse. Excepción: la página de la alternativa a Hevy y Strong ([#85](https://github.com/giansegura/reps/issues/85)) va solo en inglés, porque el estudio no tiene búsquedas en español para ella («sin señal»).

## Fase 6: lanzamiento y que la gente llegue

1. [#91](https://github.com/giansegura/reps/issues/91) Search Console y Bing Webmaster Tools con la dirección nueva
2. [#94](https://github.com/giansegura/reps/issues/94) Conseguir enlaces desde otros sitios
3. [#95](https://github.com/giansegura/reps/issues/95) Proponer la app a los artículos de «mejores apps»

**Hecha cuando:** la web está en Google en los dos idiomas y hay al menos 10 enlaces de sitios reales.

## Fase 7: medir y crecer

1. [#96](https://github.com/giansegura/reps/issues/96) Revisión mensual en Search Console

Hecho el 5/12/2026: las rutinas y guías, revisadas antes de enero ([#97](https://github.com/giansegura/gymdiary/issues/97)).

---

## Historial

- **28/11/2026:** decidido el objetivo (web pública en español e inglés, entrar con Google opcional, SEO a largo plazo) y la base: sin servidor, Drive del usuario, Astro y Cloudflare Pages. Se compra un dominio propio.
- **29/11/2026:** aprobadas las decisiones de la revisión de uso, menos la 6 (añadir series y cambiar ejercicios durante el entreno) y la 19 (ofrecer la instalación en iPhone nada más llegar).
- **29/11/2026, fase 2 casi entera (PRs #32 y #33):** recorrida la app como usuario nuevo y como habitual; medidos los toques por serie (repetir una serie rellena ya cuesta 1 toque y el primer entreno de 15 series bajaría de 45 toques y 45 teclas a 25 y 15); decididas la primera vez con rutinas listas, qué entra y qué no (descanso, récords, kg y lb; la calculadora de discos y el 1RM, fuera de la app) y la accesibilidad, con bocetos, en `docs/ux/revision.md`; decidida la instalación en Android y Chrome de escritorio (decisión 18).
- **29/11/2026, fase 0 en parte (PR #34):** la lista semilla, comprobada (sus búsquedas llevan «Semilla» en las tablas de `docs/seo/palabras-clave.md`); ampliada con el autocompletado de Google; la competencia, estudiada sin datos de visitas (lo confirmado, en «Hipótesis»; el hueco queda en duda en inglés por RackMath); las dos tablas por idioma, con el volumen en niveles estimados, y de ellas el orden de las páginas de la fase 5 y los criterios para el nombre.
- **29/11/2026, fase 3, la base nueva (PR #36):** la portada es HTML estático hecho con Astro y la app una isla de React en TypeScript estricto, con las mismas direcciones (`/reps/` y `/reps/app/`); se comprobó en Chromium que se conservan los datos guardados y la app instalada, con y sin conexión, también publicada en GitHub Pages; Node 26 y dependencias al día salvo TypeScript 7, que sigue en 6.0.3 hasta que lo admitan typescript-eslint y @astrojs/check; Dependabot ya revisaba npm cada semana (GitHub Actions, cada mes).
- **29/11/2026:** decidido el método: este archivo es el plan y cada tarea pendiente es una incidencia de GitHub, con una etiqueta y un hito por fase.
- **29/11/2026:** cambiadas dos decisiones del 28/11/2026. La web va en el plan gratis de Vercel (Hobby), en `<nombre>.vercel.app`, y no en Cloudflare Pages; y no se compra dominio. El motivo: ganar experiencia con las plataformas gratuitas (doji sigue en GitHub Pages). El mismo día quedó creada la cuenta gratuita de Vercel, entrando con GitHub como `giansegura`; conectar el repo sigue pendiente.
- **30/11/2026:** cambiada la decisión del alojamiento del 29/11/2026: Cloudflare Pages (plan gratis, Direct Upload, publicado desde GitHub Actions) en vez de Vercel, porque en Vercel y Netlify los nombres claros estaban cogidos y para usar una plataforma gratuita distinta por proyecto. Elegido el nombre: gymdiary, en `gymdiary.pages.dev`. Sigue sin dominio propio.
- **30/11/2026, fase 3, los cambios de la revisión de uso (PRs #108, #110–#112, #115, #116 y #118):** etiqueta «Récord», descanso que sobrevive a recargar y vibra, ofrecer la instalación tras guardar un entreno, accesibilidad (48 px, contraste, 14 px, rem y lector de pantalla), ver y corregir cualquier entreno guardado y una sola ventana de la app a la vez.
- **1–2/12/2026, fase 3 cerrada y fase 4 empezada (PRs #117, #120, #122, #123, #125, #127 y #128):** renombrada a gymdiary; publicada en Cloudflare Pages en `gymdiary.pages.dev`, con la PWA comprobada sin conexión; la app nueva se trae los datos de la dirección vieja; pantalla de primera vez con tres rutinas; Progreso abre en el peso máximo; política de privacidad en los dos idiomas. Decidido el 1/12/2026 que la app nueva vacía no ofrece traer datos de la web vieja.
- **2–3/12/2026, fase 5 casi entera (PRs #124, #126, #129–#135):** Lighthouse en el CI; título, imagen y datos para buscadores en cada página; portadas por idioma y la alternativa a Hevy y Strong; calculadoras de 1RM, porcentajes, RPE y RIR y discos; una página por rutina con botón para añadirla a la app; guías de peso, sobrecarga, registro y plantilla; guías de press de banca, sentadilla y peso muerto; y el enlace «¿Echas algo en falta?» (fase 7). Queda la página de instalar en el móvil ([#89](https://github.com/giansegura/reps/issues/89)). El check de títulos de PR pasó a `pull_request`, porque GitHub dejó de arrancar `pull_request_target` en repos públicos.
- **3/12/2026:** el dueño decide que gymdiary empieza de cero: la web anterior, `giansegura.github.io/reps/`, se cierra sin aviso de mudanza ni redirecciones, y se deja el nombre «reps». Se quitan su build y su publicación en GitHub Pages, el aviso de mudanza y la recepción de datos por enlace; las copias de la app anterior (`"app": "reps"`, versiones 1 a 3) se siguen importando, y los archivos que exporta la app pasan a llamarse `gymdiary-…`. [#93](https://github.com/giansegura/reps/issues/93) se cierra como no planeada y [#92](https://github.com/giansegura/reps/issues/92) queda solo en renombrar el repo a gymdiary.
- **3–8/12/2026, fase 0 casi entera y fase 7 en parte (PRs #138–#140):** el dueño decide que no hay organización de GitHub ([#44](https://github.com/giansegura/gymdiary/issues/44)) y el repo pasa a llamarse `giansegura/gymdiary` ([#92](https://github.com/giansegura/gymdiary/issues/92)), el 3/12. Medida la dificultad de las 52 búsquedas que no la tenían, en `docs/seo/dificultad.md`: 9 con nivel, 3 inestables y el resto «Sin dato» con su motivo; en el orden de las páginas solo cambia R1 (rutina full body de 3 días), del 10.º al 2.º. Google Trends y las preguntas, en `docs/seo/tendencias-y-preguntas.md`: enero sube en los dos idiomas (con poca base en español) y septiembre queda descartado; las 233 búsquedas candidatas sacadas del autocompletado esperan al Planificador ([#37](https://github.com/giansegura/reps/issues/37)). Las rutinas y guías, revisadas para quien empieza en enero: se enlazan entre sí y con la guía de los ejercicios que la tienen, con una línea que explica «3 × 8» y otra para elegir rutina según los días; y corregidas la explicación del peso de la sentadilla en el 5x5 y las series del peso muerto ([#97](https://github.com/giansegura/gymdiary/issues/97)). No se cierra ninguna fase: lo que queda espera al dueño o a otra incidencia (ver «Lo que espera al dueño»).
