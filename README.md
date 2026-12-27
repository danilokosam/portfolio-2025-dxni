# Portafolio de Daniel

Sitio estático hecho con Astro, TypeScript y CSS. La portada usa una imagen WebP generada a partir del modelo de Three.js. El navegador carga el modelo al pasar el puntero por el personaje. Si el usuario prefiere reducir el movimiento, conserva la imagen y desactiva las animaciones de desplazamiento.

## Desarrollo

Usa Node.js 26 y npm. Ejecuta `npm ci` y `npm run dev`. Para revisar la versión estática, ejecuta `npm run build` y luego `npm run preview`. Netlify sirve la carpeta `dist`.

El formulario utiliza los identificadores públicos de EmailJS de la versión anterior. Define `VITE_SERVICE_ID`, `VITE_TEMPLATE_ID` y `VITE_PUBLIC_KEY` en el archivo local `.env` y en el entorno de compilación. La plantilla recibe `name`, `email` y `message`. El cliente de EmailJS se descarga al enviar el formulario.

## Edición

- En `src/projects.ts` se editan los textos, tecnologías, categorías y enlaces. Cada proyecto requiere una captura de 960 × 540 en `public/projects/<id>.webp`. Los primeros seis aparecen al entrar en la galería.
- En `src/pages/index.astro` se editan la presentación, experiencia y formación. Los colores de los dos temas se definen en `src/index.css`.
- En `src/scripts/portrait.ts` se construyen el modelo y su iluminación. Tras modificarlos, ejecuta `npm run portrait` para regenerar `public/daniel.webp` con Chromium.
- El componente `src/components/Passage.astro` mantiene cada sección fija durante su entrada. El portátil, el robot y el cohete usan CSS y SVG. `src/scripts/scenes.ts` sincroniza cada ventana con el desplazamiento y la sección real que contiene.
- La luz del fondo se dibuja en `src/scripts/ambient.ts`, en un único lienzo fijo detrás de toda la página. `tints` define los colores de cada sección y `SPEED` la velocidad.
- `warmScenes`, en `src/scripts/scenes.ts`, pinta las escenas casi transparentes tras la carga para reducir los tirones del primer desplazamiento.
- Los textos en inglés y español están en `src/i18n.ts`, y los de cada proyecto en `src/projects.ts` (`es`). `src/components/Home.astro` genera con ellos dos páginas estáticas, `/` y `/es/`.
- El botón de idioma (`src/scripts/language.ts`) copia de la otra página los elementos marcados con `data-t`, sin recargar ni perder la posición. Cada `data-t` debe ser único; con `data-attrs` solo se copian los atributos.
- `src/scripts/transition.ts` anima los cambios de tema e idioma con la View Transitions API. Si el navegador no la admite o se pide menos movimiento, el cambio es inmediato.

## SEO y vista previa al compartir

La URL canónica, las imágenes sociales, `robots.txt` y `sitemap.xml` comparten la dirección configurada en `astro.config.mjs`. La compilación usa primero la variable de entorno `SITE_URL`, luego `URL` en Netlify y, como respaldo, `https://portfolio-2025-dxni.netlify.app/`. Si cambias de dominio, configura `SITE_URL` con la dirección pública completa antes de compilar.

Edita los metadatos en `src/components/Seo.astro`. Para actualizar la miniatura después de cambiar la portada, ejecuta `npm run share` con Chromium instalado. Incluye el archivo generado `public/daniel-portfolio.jpg` de 1200 × 630 en la siguiente compilación con `npm run build`.

## Verificación

Ejecuta `npm run lint` para comprobar tipos y plantillas. Para las pruebas de navegador y la generación del retrato, instala Chromium con `npx playwright install chromium`.

`npm test` compila en `.work/test-dist`, sirve la copia en el puerto 4333 y comprueba la navegación, el tema, la galería, el personaje y los estados del formulario en escritorio y móvil. Las pruebas interceptan las peticiones de EmailJS y utilizan datos ficticios.

La suite también comprueba el encuadre de las tres transiciones en once tamaños de pantalla, los cambios de orientación, los enlaces directos y los metadatos sin JavaScript. Para repetir estas comprobaciones en WebKit, instala el navegador con `npx playwright install webkit` y ejecuta `npm run test:webkit` cuando termine la suite de Chromium.
