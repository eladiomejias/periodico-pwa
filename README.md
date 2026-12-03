# El Periódico

Aplicación web progresiva (PWA) para consultar titulares de noticias desde una sola aplicación.

[![Estado del despliegue en Netlify](https://api.netlify.com/api/v1/badges/49d662af-b88f-4a2a-a261-0bab51a5ef82/deploy-status)](https://app.netlify.com/sites/periodico/deploys)

## Funcionalidades

- Fuentes de noticias organizadas por país: Estados Unidos, España y Venezuela.
- Noticias obtenidas de feeds RSS y páginas públicas mediante funciones serverless, además de Currents API para fuentes aún no migradas.
- Catálogo de fuentes, funciones y excepciones de Currents centralizado en `sources.json`.
- Aplicación instalable en dispositivos compatibles con PWA.
- Preferencia de fuente favorita almacenada localmente.
- Caché de la aplicación y de hasta 100 respuestas de noticias consultadas; primero hay que cargar las fuentes en línea. Las imágenes externas y Google Translate requieren internet.
- Estados de contenido vacío y sin conexión representados con iconos centrados.
- Tema claro u oscuro según la configuración del dispositivo.
- Traducción de titulares y descripciones con Google Translate, selector adaptado al tema claro u oscuro y barra superior de traducción oculta.

## Requisitos

- Node.js y npm.
- Una clave de Currents API para cargar las fuentes que usan ese servicio.
- Netlify CLI para ejecutar localmente las funciones de noticias alojadas en Netlify.

## Instalación y ejecución local

Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/eladiomejias/periodico-pwa.git
cd periodico-pwa
npm install
```

Para usar las fuentes que aún consultan Currents API, crea `.env` en la raíz del proyecto:

```dotenv
CURRENTS_API_KEY=TU_CLAVE_DE_CURRENTS
```

Inicia la aplicación con Netlify CLI para que también funcionen las funciones serverless:

```bash
npx netlify-cli dev
```

Abre `http://localhost:8888`. Puedes comprobar los endpoints directamente:

- `http://localhost:8888/.netlify/functions/marca`
- `http://localhost:8888/.netlify/functions/mundo-deportivo`
- `http://localhost:8888/.netlify/functions/diario-as`

La función proxy de Currents se puede probar con `http://localhost:8888/.netlify/functions/currents?source=sport.es&country=es`.

> `npm start` sirve únicamente los archivos estáticos con Python; no ejecuta las funciones serverless.

Las funciones extraen titulares, descripciones e imágenes de feeds RSS y Atom, y de páginas públicas de Diario AS, WIRED IA, EFE y UEFA. Algunos feeds (por ejemplo, Google News, ESPN y ScienceDaily) no incluyen imágenes para todos los artículos, por lo que esas noticias pueden aparecer sin imagen. Si el proxy de imágenes no puede cargar una imagen, la aplicación intenta mostrar la URL original.

Ejecuta las pruebas con:

```bash
npm test
```

### Mantener el catálogo de fuentes

`sources.json` contiene los IDs y nombres que aparecen en los selectores por país, el mapeo de fuentes a funciones Netlify y las consultas especiales de Currents. Para añadir una fuente, agrégala a `countries`; asígnale una función en `serverlessFunctions` si tiene endpoint propio, o una entrada en `currentsOverrides` si necesita una consulta distinta a la predeterminada. El catálogo se carga desde la raíz y el service worker lo actualiza en línea y lo conserva para el modo sin conexión.

## Despliegue en Netlify

Netlify es la opción recomendada: el proyecto ya incluye [`netlify.toml`](./netlify.toml), que configura la carpeta publicada y la ubicación de las funciones.

1. Sube el repositorio a GitHub.
2. En Netlify, selecciona **Add new site → Import an existing project** y conecta el repositorio.
3. Agrega `CURRENTS_API_KEY` en **Site configuration → Environment variables**. Limita su disponibilidad a Functions si Netlify ofrece esa opción.
4. Usa la raíz del repositorio como directorio publicado (`.`), deja vacío el comando de build y despliega. Netlify detectará `netlify.toml` y publicará las funciones serverless.
5. Comprueba, por ejemplo, `https://TU-SITIO/.netlify/functions/marca` y `https://TU-SITIO/.netlify/functions/currents?source=sport.es&country=es`; luego abre la URL principal del sitio.

La clave se usa únicamente en la función Netlify y ya no se envía al navegador. No la guardes en `sources.json`, en el código ni en GitHub. Las fuentes migradas a RSS/Atom no necesitan clave de Currents. Siguen en Currents las fuentes sin feed utilizable o verificado, como CNN, Goal USA, TechCrunch, Gizmodo, Reuters, Medium, Notitarde, Diario Sport, Engadget y PCMag, además de los agregados Latest News y Sports International. En las comprobaciones realizadas, varias respondieron con error o sin contenido (por ejemplo, Notitarde agotó el tiempo de espera, Sport respondió HTTP 406, Engadget HTTP 202 sin contenido y PCMag HTTP 403); no se intentan eludir restricciones de acceso.


## Despliegue en Vercel u otro proveedor

El sitio estático puede alojarse en otros proveedores, pero las funciones serverless están escritas para Netlify. En Vercel, `netlify.toml` y los archivos de `netlify/functions/` no se ejecutan automáticamente. Antes de desplegar allí hay que:

1. Convertir las funciones en Vercel Functions, por ejemplo `api/marca.js` y `api/efe.js`.
2. Adaptar la ruta usada por `getServerArticles` en `script.js` y conservar el mapeo de fuentes a endpoints; por ejemplo, `as.com` debe llamar a `/api/diario-as`.
3. Importar el repositorio en Vercel usando la configuración de proyecto estático adecuada para publicar la raíz, además de la nueva función.

En cualquier otro proveedor, se necesita una función serverless equivalente y actualizar la ruta del cliente. El alojamiento solo estático no puede reemplazar esa función.

## Estructura principal

- `index.html`, `script.js` y `css/`: aplicación web.
- `static/` y `manifest.json`: recursos e instalación como PWA.
- `worker.js`: service worker.
- `sources.json`: fuentes por país y configuración de enrutamiento.
- `netlify/functions/`: endpoints RSS y de scraping HTML de las fuentes migradas.
- `netlify/shared/rss.js`: parser compartido para feeds RSS y Atom.
- `netlify.toml`: configuración de publicación y funciones de Netlify.
