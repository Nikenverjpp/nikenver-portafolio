# CV Exportable Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseñar el CV PDF como un documento editorial formal, moderno y minimalista, con foto discreta, información profesional completa y enlaces intactos.

**Architecture:** Mantener la generación en `CvPdfService` y la carga diferida de pdfmake. Convertir la foto WebP a PNG en el navegador, pasar un data URL opcional al constructor del documento y conservar un fallback sin foto. No añadir componentes, rutas ni dependencias.

**Tech Stack:** Angular, TypeScript, pdfmake, Vitest, Canvas API, Chrome y pypdf.

## Global Constraints

- Mantener `CvPdfService.download(locale)` como interfaz pública.
- Conservar todas las experiencias, proyectos, URLs y fallbacks existentes.
- Incluir “Vehículo propio”; excluir edad, paternidad, fútbol y Real Madrid del PDF.
- No alterar los datos de proyectos, experiencias o traducciones web.
- No añadir dependencias ni forzar un número de páginas.
- No hacer commits ni dejar servidores o artefactos temporales.

---

### Task 1: Pruebas del nuevo contrato visual y de fotografía

**Files:**
- Modify: `frontend/src/app/core/pdf/cv-pdf.service.spec.ts`
- Modify: `frontend/src/app/core/pdf/cv-pdf.service.ts`

**Interfaces:**
- Consumes: `buildDocDefinition(locale, experiences, projects)` actual.
- Produces: `buildDocDefinition(locale, experiences, projects, portraitDataUrl?)` y `loadPortrait(): Promise<string | undefined>` privados.

- [x] **Step 1: Extender el helper de pruebas**

Añadir el cuarto parámetro opcional:

```ts
function buildDoc(projects: Project[] = [], portraitDataUrl?: string): Record<string, unknown> {
  const service = Object.create(CvPdfService.prototype) as CvPdfService;
  return (service as unknown as {
    buildDocDefinition: (
      locale: 'es',
      experiences: never[],
      projects: Project[],
      portraitDataUrl?: string,
    ) => Record<string, unknown>;
  }).buildDocDefinition('es', [], projects, portraitDataUrl);
}
```

Importar `afterEach` y `vi` de Vitest y ejecutar `vi.unstubAllGlobals()` después de cada prueba.

- [x] **Step 2: Escribir pruebas fallidas**

```ts
it('presenta un documento A4 editorial con metadatos, paginación e información profesional', () => {
  const doc = buildDoc(projectsData as Project[]);
  const text = textOf(doc.content);

  expect(doc.pageSize).toBe('A4');
  expect(doc.defaultStyle).toMatchObject({ font: 'Roboto', alignment: 'left' });
  expect(doc.info).toMatchObject({ title: 'Nikenver Pulgar - CV', author: 'Nikenver Pulgar' });
  expect(doc.footer).toBeTypeOf('function');
  expect(text).toContain('Perfil profesional');
  expect(text).toContain('Vehículo propio');
  expect(text).not.toContain('madridista');
  expect(text).not.toContain('Padre de familia');
});

it('incluye la foto proporcionada y conserva un fallback sin imagen', () => {
  const withPhoto = JSON.stringify(buildDoc([], 'data:image/png;base64,portrait').content);
  const withoutPhoto = JSON.stringify(buildDoc().content);

  expect(withPhoto).toContain('"image":"data:image/png;base64,portrait"');
  expect(withoutPhoto).not.toContain('"image":');
});

it('convierte la foto local a PNG y degrada a undefined si falla', async () => {
  const service = Object.create(CvPdfService.prototype) as CvPdfService;
  const loader = service as unknown as { loadPortrait(): Promise<string | undefined> };
  const drawImage = vi.fn();
  const close = vi.fn();

  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(['photo']) }));
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close }));
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toDataURL: () => 'data:image/png;base64,converted',
    }),
  });

  await expect(loader.loadPortrait()).resolves.toBe('data:image/png;base64,converted');
  expect(drawImage).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();

  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  await expect(loader.loadPortrait()).resolves.toBeUndefined();
});
```

- [x] **Step 3: Confirmar el fallo correcto**

Run: `cd frontend && npx vitest run src/app/core/pdf/cv-pdf.service.spec.ts`

Expected: FAIL porque no existen los nuevos estilos, metadatos, foto ni `loadPortrait`.

### Task 2: Plantilla editorial y carga tolerante de la foto

**Files:**
- Modify: `frontend/src/app/core/pdf/cv-pdf.service.ts`
- Test: `frontend/src/app/core/pdf/cv-pdf.service.spec.ts`

**Interfaces:**
- Consumes: los datos y helpers existentes `t`, `boldRuns`, `yearRange`, `SKILL_GROUPS` y `COURSE_GROUPS`.
- Produces: documento A4 con encabezado, secciones, pie y foto opcional; descarga funcional sin foto.

- [x] **Step 1: Cargar y convertir la fotografía**

Añadir al servicio:

```ts
private async loadPortrait(): Promise<string | undefined> {
  let bitmap: ImageBitmap | undefined;
  try {
    const response = await fetch('/img/nikenver-pulgar.webp');
    if (!response.ok) return undefined;
    bitmap = await createImageBitmap(await response.blob());
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 320;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    context.drawImage(bitmap, 0, 0, 320, 320);
    return canvas.toDataURL('image/png');
  } catch {
    return undefined;
  } finally {
    bitmap?.close();
  }
}
```

En `download`, obtener `portraitDataUrl` en el mismo `Promise.all` de experiencias y proyectos, y pasarlo como cuarto argumento a `buildDocDefinition`.

- [x] **Step 2: Aplicar estilos y estructura**

Añadir el parámetro opcional:

```ts
private buildDocDefinition(
  locale: Locale,
  experiences: Experience[],
  projects: Project[],
  portraitDataUrl?: string,
): Record<string, unknown> {
```

Declarar `colors` al inicio del método, antes de construir `professionalLinksLine`, para poder reutilizar `colors.accent` en los enlaces. Usar estas constantes visuales dentro del método:

```ts
const colors = {
  ink: '#172B3A',
  accent: '#0F766E',
  body: '#334E5C',
  muted: '#627D98',
  rule: '#D9E2EC',
};
const labels = locale === 'es'
  ? { profile: 'Perfil profesional', location: 'Maracaibo, Venezuela', additional: 'Información adicional', details: 'Trabajo remoto · Inglés básico · Vehículo propio' }
  : { profile: 'Professional profile', location: 'Maracaibo, Venezuela', additional: 'Additional information', details: 'Remote work · Basic English · Own vehicle' };
const sectionHeader = (title: string) => ({
  margin: [0, 13, 0, 6] as [number, number, number, number],
  stack: [
    { text: title, fontSize: 11.5, bold: true, color: colors.ink, margin: [0, 0, 0, 3] as [number, number, number, number] },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 511, y2: 0, lineWidth: 0.6, lineColor: colors.rule }] },
  ],
});
```

El encabezado será una fila de dos columnas; si no hay foto, usar solo el bloque de identidad:

```ts
const identity = {
  width: '*',
  stack: [
    { text: contact.name, fontSize: 24, bold: true, color: colors.ink },
    { text: t('home.role', locale), fontSize: 11, bold: true, color: colors.accent, margin: [0, 3, 0, 8] as [number, number, number, number] },
    { text: labels.location, fontSize: 9, color: colors.muted },
    { text: contactLine, fontSize: 9, color: colors.body, margin: [0, 4, 0, 2] as [number, number, number, number] },
    { text: professionalLinksLine, fontSize: 8.5, color: colors.body, margin: [0, 0, 0, 2] as [number, number, number, number] },
  ],
};
const header = portraitDataUrl
  ? { columnGap: 16, columns: [identity, { width: 74, image: portraitDataUrl, height: 74 }] }
  : identity;
```

Conservar los enlaces completos y cambiar su color a `colors.accent`. Mantener `boldRuns`, `projectBlock`, `contributionLine` y `publicLinkText`; aplicar cuerpo 9–9.5, metadatos 8.5–9 y alineación izquierda. Marcar experiencias y proyectos como `unbreakable: true`.

Después del encabezado, incluir el perfil y la línea adicional:

```ts
sectionHeader(labels.profile),
...summary,
{
  text: [
    { text: `${labels.additional}: `, bold: true, color: colors.ink },
    { text: labels.details, color: colors.body },
  ],
  fontSize: 9,
  margin: [0, 2, 0, 0] as [number, number, number, number],
},
```

Usar `sectionHeader` para experiencia, proyectos, stack y cursos. En habilidades, convertir cada grupo en dos runs: nombre del grupo en negrita y elementos en texto normal. No incluir `about.personalMeta` ni `about.workMeta` por separado.

Cerrar el documento con:

```ts
pageSize: 'A4',
pageMargins: [42, 36, 42, 40],
defaultStyle: { font: 'Roboto', fontSize: 9.5, alignment: 'left', lineHeight: 1.15, color: colors.body },
info: {
  title: 'Nikenver Pulgar - CV',
  author: 'Nikenver Pulgar',
  subject: locale === 'es' ? 'Currículum profesional Full Stack' : 'Full Stack professional resume',
  keywords: 'Angular, Next.js, NestJS, Laravel, Full Stack',
},
footer: (currentPage: number, pageCount: number) => ({
  margin: [42, 0, 42, 0] as [number, number, number, number],
  columns: [
    { text: 'Nikenver Pulgar · CV', fontSize: 8, color: colors.muted },
    { text: `${currentPage} / ${pageCount}`, alignment: 'right', fontSize: 8, color: colors.muted },
  ],
}),
```

- [x] **Step 3: Ejecutar las pruebas**

Run: `cd frontend && npx vitest run src/app/core/pdf/cv-pdf.service.spec.ts`

Expected: todas las pruebas del servicio PASS, incluidas las tres anteriores de URLs y proyectos.

- [x] **Step 4: Ejecutar suite y build**

Run: `cd frontend && npm test && npm run build`

Expected: todos los tests PASS y build exitoso. Restaurar CRLF en los archivos públicos generados si el build los cambia sin modificar su contenido.

### Task 3: Descarga y revisión visual de los PDF reales

**Files:**
- Verify: `frontend/src/app/core/pdf/cv-pdf.service.ts`
- Temporary: `frontend/.tmp/cv-review/`

**Interfaces:**
- Consumes: botón Descargar CV en `/sobre-mi` y selector de idioma.
- Produces: `nikenver-pulgar-cv-es.pdf` y `nikenver-pulgar-cv-en.pdf` revisados; ningún archivo temporal en la entrega.

- [x] **Step 1: Descargar ambos idiomas**

Run: `cd frontend && npm run dev -- --host 127.0.0.1 --port 4200`

Configurar el directorio de descargas del navegador a `frontend/.tmp/cv-review/`. Descargar el PDF español, cambiar a English y descargar el inglés. Comprobar que ambos existen y tienen tamaño mayor a cero.

- [x] **Step 2: Validar estructura y enlaces**

Usar un script Python con `pypdf`:

```python
from pathlib import Path
from pypdf import PdfReader

for path in Path('.tmp/cv-review').glob('*.pdf'):
    reader = PdfReader(path)
    text = '\n'.join(page.extract_text() or '' for page in reader.pages)
    links = [a for page in reader.pages for a in (page.get('/Annots') or [])]
    assert len(reader.pages) > 0
    assert 'Nikenver Pulgar' in text
    assert 'Portafolio:' in text or 'Portfolio:' in text
    assert ('Vehículo propio' in text) or ('Own vehicle' in text)
    assert len(links) >= 2
    print(path.name, len(reader.pages), len(links))
```

- [x] **Step 3: Revisar todas las páginas**

Abrir cada PDF en Chrome y revisar página por página. Verificar foto, márgenes, jerarquía, cortes de bloques, URLs ajustadas, pie de página, ausencia de texto superpuesto y legibilidad. Si hay un defecto, corregir la plantilla y repetir Task 2 Step 4 y toda esta validación.

- [x] **Step 4: Limpiar y comprobar estado**

Detener el servidor y sus descendientes, eliminar `frontend/.tmp/` y ejecutar:

Run: `git status --short && git diff --check`

Expected: solo cambios solicitados y los ya existentes; sin PDFs, capturas ni scripts temporales.
