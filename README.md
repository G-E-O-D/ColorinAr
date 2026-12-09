# Colorín Cobra Vida — POC 01

Experiencia WebAR para los cuentos de Colorín Colorete.
Permite reconocer una ilustración impresa y superponer una animación interactiva usando la cámara del celular.

**Cuento de demo:** Benja y la magia de la laguna · Página 5 — ¡Tirón en el agua!

---

## Requisitos

| Herramienta | Versión mínima |
|-------------|---------------|
| Node.js     | 18             |
| npm         | 9              |
| Navegador   | Chrome 100+ · Safari iOS 15+ |

---

## Instalación

```bash
cd D:\Sistemas\ColorinAr
npm install
```

---

## Paso obligatorio: compilar el marcador

La experiencia AR requiere un archivo `.mind` con los datos de reconocimiento de imagen.
Este archivo se genera **una sola vez** desde el navegador.

### Pasos

1. **Iniciá el servidor de desarrollo:**
   ```bash
   npm run dev
   ```

2. **Abrí la herramienta de compilación** en tu navegador:
   ```
   http://localhost:5173/tools/compile-marker.html
   ```

   > También podés abrirla directamente como archivo local:
   > `tools/compile-marker.html` (doble clic en el explorador).
   > Asegurate de tener conexión a internet (carga MindAR desde CDN).

3. **Seleccioná la imagen de marcador:**
   - Hacé clic en el área punteada
   - Navegá a `ColorinAr/public/assets/markers/`
   - Seleccioná `maquetado-pagina-05.png`

4. **Presioná "Compilar marcador"** y esperá (10–60 segundos según tu dispositivo).

5. **Descargá el archivo** `pagina-05.mind` generado.

6. **Copiá el archivo** a:
   ```
   ColorinAr/public/assets/markers/pagina-05.mind
   ```

---

## Ejecución local

```bash
npm run dev
```

Accedé desde el navegador:
- **Escritorio:** http://localhost:5173
- **Celular (misma red WiFi):** http://[IP-de-tu-PC]:5173

> La cámara funciona en `localhost` sin necesidad de HTTPS.
> Para acceder desde otro dispositivo en la red local, Chrome Android
> requiere HTTPS. Usá `npm run preview` con certificado o publicá en
> Cloudflare Pages para pruebas en dispositivos móviles.

### Modo de previsualización (sin cámara)

En la pantalla inicial, presioná **"Ver demo sin cámara"**.
Muestra la animación sobre la ilustración sin necesitar acceso a la cámara.
Útil para verificar que la animación funciona correctamente en escritorio.

---

## Build de producción

```bash
npm run build
```

Los archivos estáticos se generan en `dist/`.

---

## Publicación en Cloudflare Pages

### Primera vez

1. Creá una cuenta en [Cloudflare Pages](https://pages.cloudflare.com)
2. Conectá tu repositorio Git **o** usá la carga directa (Direct Upload)

### Con Direct Upload (sin Git)

```bash
# Instalar Wrangler si no está instalado
npm install -g wrangler

# Autenticarse
wrangler login

# Publicar (primera vez, crea el proyecto)
wrangler pages deploy dist --project-name colorin-ar

# Republication (versiones siguientes)
wrangler pages deploy dist --project-name colorin-ar
```

### Con repositorio Git

Configuración en Cloudflare Pages:
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node.js version:** `18`

> El archivo `public/_headers` configura automáticamente las cabeceras
> de seguridad y el tipo MIME del archivo `.mind`.

---

## Pruebas en celular

### Recomendaciones

1. Imprimí la página 5 del cuento en papel (tamaño carta o A4, a color).
2. Colocá la hoja en una superficie plana con buena iluminación.
3. Abrí la URL de la experiencia en tu celular.
4. Presioná **"Activar cámara"** y aceptá el permiso.
5. Apuntá la cámara hacia la página impresa a ~30–50 cm de distancia.
6. Cuando se reconozca la página, la animación comenzará automáticamente.

### Criterio de éxito

- La animación se superpone sobre la página impresa ✓
- La animación se mantiene alineada al mover el celular ✓
- La animación se pausa al quitar la cámara de la página ✓
- La animación se reanuda al volver a enfocar la página ✓

---

## Estructura del proyecto

```
ColorinAr/
├── public/
│   ├── assets/
│   │   └── markers/
│   │       ├── maquetado-pagina-05.png   ← imagen fuente del marcador
│   │       ├── pagina-05.jpg             ← ilustración para modo simulación
│   │       └── pagina-05.mind            ← [GENERAR] archivo de tracking
│   ├── _headers                          ← cabeceras HTTP para Cloudflare
│   └── _redirects                        ← SPA routing para Cloudflare
├── src/
│   ├── global.d.ts                       ← tipos para CDN globals (THREE, MINDAR)
│   ├── main.ts                           ← máquina de estados de la app
│   ├── style.css                         ← estilos mobile-first
│   ├── ar/
│   │   ├── ARExperience.ts               ← integración MindAR + Three.js
│   │   └── BenjaAnimation.ts             ← animación página 5
│   └── simulation/
│       └── SimulationMode.ts             ← modo demo sin cámara
├── tools/
│   └── compile-marker.html               ← compilador de marcadores en el navegador
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Stack tecnológico

| Componente | Tecnología | Versión |
|-----------|-----------|---------|
| Tracking AR | MindAR Image Tracking | 1.2.5 (CDN) |
| 3D/WebGL | Three.js | r140+ (dentro de MindAR) |
| Lenguaje | TypeScript | 5.3 |
| Bundler | Vite | 5.0 |
| Hosting | Cloudflare Pages | — |

---

## Informe de compatibilidad

| Navegador | Estado | Notas |
|-----------|--------|-------|
| Chrome Android 100+ | ✅ Esperado | Principal objetivo |
| Safari iOS 15+ | ✅ Esperado | Requiere HTTPS en producción |
| Chrome Desktop | ✅ Funcional | Útil para desarrollo |
| Firefox Android | ⚠️ No verificado | WebGL y WASM dependen de versión |
| Samsung Internet | ⚠️ No verificado | Basado en Chromium, probable funcionamiento |

> Las pruebas físicas con dispositivos móviles reales están pendientes.
> Ver criterio de éxito en la sección de Pruebas.

---

## Limitaciones conocidas

1. **Compilación manual:** el archivo `.mind` debe compilarse en el navegador.
   No existe compilación automática en el pipeline de CI/CD todavía.

2. **HTTPS para cámara:** en producción (Cloudflare Pages) la cámara funciona
   correctamente. En red local WiFi puede requerir configuración adicional.

3. **Iluminación:** MindAR requiere buena iluminación para reconocer la imagen.
   Evitar reflejos directos en el papel.

4. **Tamaño de impresión:** la página impresa debe ser suficientemente grande
   (~A4 o carta). Impresiones muy pequeñas reducen la precisión.

5. **Video/audio:** esta versión usa una animación Three.js como placeholder.
   El soporte de video generado por IA y audio se agregará en versiones futuras.

6. **Una página:** actualmente soporta sólo la página 5. La arquitectura está
   preparada para múltiples páginas y cuentos.

---

## Alcance futuro (no implementado)

- Múltiples cuentos y páginas con marcadores individuales
- Videos personalizados (MP4/WebM) como overlay
- Modelos 3D GLB
- Audio y narración
- Juegos interactivos
- Integración con Colorín Studio
- Almacenamiento en Cloudflare R2
- Control de acceso con Cloudflare Workers + D1

---

## Notas de desarrollo

- Los archivos originales de ColorinPoC **no fueron modificados**.
- Las imágenes copiadas en `public/assets/markers/` son copias de solo lectura.
- El proyecto ColorinAr es independiente de Colorin Web y ColorinPoC.


## POC 02 — Personaje 3D experimental

Abrir `/?modo=3d` o Probar personaje 3D. La ruta normal conserva el video.
Modelo geométrico provisional, no modelo personalizado de calidad comercial.
Voz del navegador (puede variar y requerir tocar 👋); boca aproximada, sin visemas.
Primero probar sin cámara. Para AR real, generar el marcador pagina-05.mind con la herramienta existente y usar HTTPS.
Verificar aparición, saludo, repetición, sonido, seguimiento, salida y conservación del modo video.
Pendiente: build y pruebas físicas, GLB fiel al personaje, voz grabada, lip sync por fonemas.
