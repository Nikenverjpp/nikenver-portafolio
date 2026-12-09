# Contenido, tecnologías y protagonismo de proyectos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Actualizar el portafolio bilingüe para destacar el stack reciente de Gonzaga, incorporar Codex y Kimi, priorizar Subladmin y Tienda Sublimax sobre Axsence y renovar capturas públicas viables.

**Architecture:** El contenido se mantiene en los archivos de datos y traducciones existentes. La portada seguirá consumiendo `ProjectService.list()`, ordenando por `sort_order` y filtrando `is_featured`; no se añadirán componentes ni lógica nueva. Las imágenes conservarán sus rutas públicas actuales.

**Tech Stack:** Angular, TypeScript, Vitest, JSON bilingüe, Chrome headless, Python/Pillow y WebP.

## Global Constraints

- Trabajar únicamente dentro de `C:\Users\Nikenver\Projects\nikenver-portfolio`.
- Mantener intactos los cambios previos de `cv-pdf.service.ts`, `cv-pdf.service.spec.ts`, `vitest.config.ts` y `package.json`.
- Presentar Next.js, React, NestJS y MongoDB como tecnologías, no como lenguajes indiscriminadamente.
- Actualizar español e inglés en cada texto modificado.
- No rediseñar tarjetas ni añadir secciones.
- No usar capturas generadas ni publicar datos privados.
- Conservar `subladmin.webp` si solo está disponible el login público.
- No hacer commits ni dejar servidores activos.

---

### Task 1: Regresión de la jerarquía de destacados

**Files:**
- Modify: `frontend/src/app/core/data/projects.data.spec.ts`
- Modify: `frontend/src/app/core/data/projects.data.json`

**Interfaces:**
- Consumes: `projectsData as Project[]`, con `slug`, `sort_order` e `is_featured`.
- Produces: destacados ordenados `subladmin-sistema-administrativo`, `sublimax-catalogo-publico`, `gonzaga-sistema-donaciones`.

- [ ] **Step 1: Escribir la prueba fallida**

Añadir dentro de `describe('projects.data.json', ...)`:

```ts
it('prioriza Subladmin, Tienda Sublimax y Donaciones Gonzaga en portada', () => {
  const featured = [...projects]
    .filter((project) => project.is_featured)
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 3)
    .map((project) => project.slug);

  expect(featured).toEqual([
    'subladmin-sistema-administrativo',
    'sublimax-catalogo-publico',
    'gonzaga-sistema-donaciones',
  ]);
  expect(projects.find((project) => project.slug === 'axsence-perfumeria-premium')?.is_featured).toBe(false);
});
```

- [ ] **Step 2: Confirmar el fallo**

Run: `cd frontend && npx vitest run src/app/core/data/projects.data.spec.ts`

Expected: FAIL porque Axsence todavía ocupa el tercer destacado y tiene `is_featured: true`.

- [ ] **Step 3: Cambiar el dato mínimo**

En el objeto `axsence-perfumeria-premium` de `projects.data.json`:

```json
"is_featured": false,
"sort_order": 3,
```

Conservar los demás campos y el orden actual de los demás proyectos. Donaciones Gonzaga ya tiene `is_featured: true` y `sort_order: 4`.

- [ ] **Step 4: Confirmar la prueba**

Run: `cd frontend && npx vitest run src/app/core/data/projects.data.spec.ts`

Expected: todas las pruebas del archivo PASS.

### Task 2: Contenido bilingüe de stack, Sublimax e IA

**Files:**
- Modify: `frontend/src/app/core/i18n/translations.ts`
- Modify: `frontend/src/app/features/home/home.component.ts`
- Modify: `frontend/src/app/core/data/skills.data.ts`
- Modify: `frontend/src/app/core/data/experiences.data.json`

**Interfaces:**
- Consumes: claves existentes `home.role`, `about.paragraph1`, `about.paragraph2`, `about.paragraph3` y `projects.faq3Answer`.
- Produces: textos ES/EN con Codex, Kimi y el stack reciente; no se añaden claves ni cambian firmas.

- [ ] **Step 1: Actualizar la portada**

En `translations.ts`:

```ts
'home.role': { es: 'Angular, Next.js y NestJS en producción', en: 'Angular, Next.js and NestJS in production' },
```

En el `article` de stack principal de `home.component.ts`:

```html
<p class="mt-2 font-display text-lg text-text-primary">Angular / Next.js / NestJS</p>
```

- [ ] **Step 2: Reescribir la biografía**

Usar estos textos, manteniendo el formato HTML existente:

```ts
'about.paragraph1': {
  es: 'Soy Nikenver Pulgar, Ingeniero de Sistemas egresado de la Universidad Dr. José Gregorio Hernández en Maracaibo, Venezuela. Llevo más de 10 años desarrollando aplicaciones web <b>full stack</b> para empresas como Grupo Cobeca, C.A. Diario Panorama, Metro IT Service e Iconos Consultores. Hoy trabajo en el Colegio Gonzaga, donde me encargo de sus sistemas, su sitio web y el soporte técnico. En sus proyectos más recientes utilizo <b>Next.js</b>, <b>React</b>, <b>NestJS</b> y <b>MongoDB</b>, además de <b>Laravel</b> y <b>Angular</b>, para construir la pasarela de donaciones, modernizar la tesorería y reescribir el registro de exalumnos y voluntarios.',
  en: "I'm Nikenver Pulgar, a Systems Engineer from Universidad Dr. José Gregorio Hernández in Maracaibo, Venezuela. I've spent over 10 years building <b>full stack</b> web applications for companies like Grupo Cobeca, C.A. Diario Panorama, Metro IT Service and Iconos Consultores. Today I work at Colegio Gonzaga, where I run its systems, its website and technical support. On its most recent projects I use <b>Next.js</b>, <b>React</b>, <b>NestJS</b> and <b>MongoDB</b>, alongside <b>Laravel</b> and <b>Angular</b>, to build the donations gateway, modernize the treasury system and rewrite alumni and volunteer registration.",
},
'about.paragraph2': {
  es: 'También soy el fundador de Sublimax. Mi principal trabajo de producto es el ecosistema que sostiene el negocio: <b>Subladmin</b>, el ERP a medida para inventario, CRM, crédito y cobranza, y <b>Tienda Sublimax</b>, su tienda online con renderizado en servidor, cuentas opcionales y pedidos directos por WhatsApp. Ambos comparten una operación real y una plataforma construida con <b>Angular</b>, <b>Laravel</b> y <b>PostgreSQL</b>. Desarrollé además <b>Axsence</b>, una tienda de perfumería de autor con diagnóstico olfativo y simulador de layering, un proyecto en el que apliqué mi conocimiento como <b>Asesor Olfativo (Fragrance Consultant)</b>.',
  en: "I'm also the founder of Sublimax. My main product work is the ecosystem that runs the business: <b>Subladmin</b>, its custom ERP for inventory, CRM, credit and collections, and <b>Tienda Sublimax</b>, its server-rendered online store with optional accounts and direct WhatsApp orders. Both support a real operation and share a platform built with <b>Angular</b>, <b>Laravel</b> and <b>PostgreSQL</b>. I also built <b>Axsence</b>, a designer-perfumery store with an olfactory diagnosis and layering simulator, where I applied my own knowledge as a <b>Fragrance Consultant (Asesor Olfativo)</b>.",
},
'about.paragraph3': {
  es: 'Hoy trabajo como desarrollador senior apoyado en <b>IA</b>: dirijo la arquitectura y las decisiones técnicas del proyecto, y uso agentes de código como <b>Claude Code</b>, <b>Codex</b>, <b>Kimi</b>, <b>Antigravity</b>, <b>GitHub Copilot</b> y <b>Cursor</b> para acelerar la implementación, revisando y corrigiendo cada línea antes de que llegue a producción. Este mismo portfolio es evidencia de esa forma de trabajar: está construido con <b>Claude Code</b>, <b>Codex</b> y <b>Kimi</b>. La experiencia y el criterio siguen siendo míos; la <b>IA</b> acelera la ejecución, no la reemplaza.',
  en: "Today I work as a senior developer supported by <b>AI</b>: I drive the architecture and technical decisions on a project, and use coding agents like <b>Claude Code</b>, <b>Codex</b>, <b>Kimi</b>, <b>Antigravity</b>, <b>GitHub Copilot</b> and <b>Cursor</b> to speed up implementation, reviewing and correcting every line before it ships. This portfolio itself is evidence of that workflow: it's built with <b>Claude Code</b>, <b>Codex</b> and <b>Kimi</b>. The judgment is still mine; <b>AI</b> speeds up execution, it doesn't replace it.",
},
```

- [ ] **Step 3: Actualizar FAQ y herramientas visibles**

En `projects.faq3Answer`, usar:

```ts
es: 'Como un desarrollador senior asistido por IA: Nikenver define la arquitectura, diseña las estructuras de datos y dirige a los agentes de código (Claude Code, Codex, Kimi, Antigravity, Copilot y Cursor) para acelerar la implementación, auditando y verificando cada línea antes de producción.',
en: 'As an AI-assisted senior developer: Nikenver drives the architecture, models data structures and guides coding agents (Claude Code, Codex, Kimi, Antigravity, Copilot and Cursor) to speed up implementation, thoroughly auditing and verifying each line before production.',
```

En `skills.data.ts`, mantener el grupo `about.skillOther` con:

```ts
items: [
  'WordPress',
  'Elementor',
  'WooCommerce',
  'Prompt Engineering',
  'Claude Code',
  'Codex',
  'Kimi',
  'Antigravity',
  'GitHub Copilot',
  'Cursor',
],
```

- [ ] **Step 4: Reforzar la experiencia de Gonzaga**

En el primer objeto de `experiences.data.json`, sustituir `detail` por:

```json
"detail": {
  "es": "Me encargo de los sistemas del colegio y del soporte técnico. En los desarrollos más recientes trabajo con <b>Next.js</b>, <b>React</b>, <b>NestJS</b> y <b>MongoDB</b> en la pasarela de donaciones, y con <b>Next.js</b> y <b>Laravel</b> en la reescritura del registro de exalumnos y voluntarios. También incluyen la migración de tesorería a <b>Laravel</b> y <b>Angular</b>, el cierre diario de facturación en <b>PHP</b>, el mapa de red, el saneamiento del sitio en <b>WordPress</b> y el kit de los televisores. En algunos sistemas trabajo junto a otro desarrollador, y cada caso de estudio indica qué parte hice yo.",
  "en": "I run the school's systems and its technical support. On the newest developments I work with <b>Next.js</b>, <b>React</b>, <b>NestJS</b> and <b>MongoDB</b> on the donations gateway, and with <b>Next.js</b> and <b>Laravel</b> on the alumni and volunteer registration rewrite. They also include the treasury migration to <b>Laravel</b> and <b>Angular</b>, the daily billing close in <b>PHP</b>, the network map, the <b>WordPress</b> site clean-up and the TV kit. On some systems I work alongside another developer, and each case study states which part I did."
},
```

- [ ] **Step 5: Ejecutar pruebas de contenido**

Run: `cd frontend && npx vitest run src/app/core/data src/app/core/i18n`

Expected: PASS; si una ruta no contiene pruebas, ejecutar `npm test` y exigir que toda la suite pase.

### Task 3: Capturas reales de Tienda Sublimax y Axsence

**Files:**
- Replace: `frontend/public/img/previews/sublimax-catalogo.webp`
- Replace: `frontend/public/img/previews/axsence.webp`
- Temporary: `frontend/.tmp/captures/`

**Interfaces:**
- Consumes: `https://tiendasublimax.com/` y `https://axsence.web.app/`.
- Produces: WebP con las rutas ya referenciadas por `preview_image_url`.

- [ ] **Step 1: Preservar originales y capturar páginas públicas**

Crear `frontend/.tmp/captures/` y copiar allí los dos WebP originales. Para cada sitio, usar Chrome real o emulación CDP con viewport de escritorio de 1440 × 900, esperar a que carguen fuentes e imágenes y guardar un PNG temporal. Ejemplo de captura inicial:

```bash
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --hide-scrollbars --window-size=1440,900 --virtual-time-budget=10000 --screenshot=.tmp/captures/sublimax.png https://tiendasublimax.com/
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --hide-scrollbars --window-size=1440,900 --virtual-time-budget=10000 --screenshot=.tmp/captures/axsence.png https://axsence.web.app/
```

Si el resultado no representa la página actual o contiene información sensible, conservar el WebP original.

- [ ] **Step 2: Revisar y optimizar**

Comprobar tamaño y revisar visualmente los PNG. Recortar únicamente bordes vacíos o elementos efímeros del navegador; no alterar el contenido del sitio. Convertir a WebP de calidad 85 manteniendo una relación cercana a 2:1:

```python
from PIL import Image
from pathlib import Path

root = Path('.tmp/captures')
for name, target in [('sublimax', 'sublimax-catalogo.webp'), ('axsence', 'axsence.webp')]:
    source = root / f'{name}.png'
    if not source.exists():
        continue
    image = Image.open(source).convert('RGB')
    image = image.crop((0, 0, image.width, min(image.height, image.width // 2)))
    image.save(Path('public/img/previews') / target, 'WEBP', quality=85, method=6)
```

- [ ] **Step 3: Validar referencias**

Run: `cd frontend && npx vitest run src/app/core/data/projects.data.spec.ts`

Expected: PASS, incluida la existencia de todas las imágenes referenciadas. Eliminar `frontend/.tmp/` al terminar la revisión.

### Task 4: Verificación integral y entrega

**Files:**
- Verify only: todos los archivos anteriores.

**Interfaces:**
- Consumes: contenido e imágenes de Tasks 1–3.
- Produces: suite y build verificados, vista previa lista para Kimi Work y ningún servidor residual.

- [ ] **Step 1: Ejecutar suite y build**

Run: `cd frontend && npm test && npm run build`

Expected: todos los tests PASS y build exitoso. Los avisos ya conocidos de presupuesto inicial y CommonJS de pdfmake no son fallos; cualquier error nuevo sí bloquea la entrega. Restaurar finales de línea de archivos generados si el build introduce cambios ajenos.

- [ ] **Step 2: Validar escritorio, móvil e idiomas**

Run: `cd frontend && npm run dev -- --host 127.0.0.1 --port 4200`

Comprobar en navegador:

```text
/              portada: Subladmin, Tienda Sublimax, Donaciones Gonzaga
/sobre-mi      stack reciente, Sublimax reforzado, Codex y Kimi
/en            mismos contenidos traducidos, sin claves visibles
/proyectos     Axsence accesible y capturas bien recortadas
```

Repetir portada y Sobre mí a 375 px y verificar ausencia de overflow horizontal. Detener el servidor y sus procesos descendientes al terminar.

- [ ] **Step 3: Revisar diff final**

Run: `git status --short && git diff --check && git diff --stat`

Expected: solo los cambios de esta tarea y los cuatro archivos previos del CV; sin capturas temporales, artefactos de build ni modificaciones ajenas.
