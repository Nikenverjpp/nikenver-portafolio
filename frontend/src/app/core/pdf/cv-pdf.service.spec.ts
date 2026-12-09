import { afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '@env/environment';
import projectsData from '@core/data/projects.data.json';
import { Project } from '@core/models/project.model';
import { CvPdfService } from './cv-pdf.service';

const PUBLIC_PORTFOLIO_URL = 'https://nikenver-portafolio.vercel.app/';

function textOf(node: unknown): string {
  if (typeof node === 'string') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join('');
  }
  if (node && typeof node === 'object') {
    return Object.values(node).map(textOf).join('');
  }
  return '';
}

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

function projectBlockDefinition(doc: Record<string, unknown>, title: string): Record<string, unknown> {
  const block = (doc.content as unknown[]).find((item) => textOf(item).includes(title));
  expect(block, `No se encontró el bloque de ${title}`).toBeDefined();
  return block as Record<string, unknown>;
}

function projectBlock(doc: Record<string, unknown>, title: string): string {
  return textOf(projectBlockDefinition(doc, title));
}

describe('CvPdfService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('presenta un documento A4 editorial con metadatos, paginación e información profesional', () => {
    const doc = buildDoc(projectsData as Project[]);
    const text = textOf(doc.content);

    expect(doc.pageSize).toBe('A4');
    expect(doc.defaultStyle).toMatchObject({ font: 'Roboto', alignment: 'left' });
    expect(doc.info).toMatchObject({ title: 'Nikenver Pulgar - CV', author: 'Nikenver Pulgar' });
    expect(doc.footer).toBeTypeOf('function');
    expect(textOf((doc.footer as (currentPage: number, pageCount: number) => unknown)(2, 3))).toContain('2 / 3');
    expect(text).toContain('Perfil profesional');
    expect(text).toContain('Vehículo propio');
    expect(text).not.toContain('madridista');
    expect(text).not.toContain('Padre de familia');
  });

  it('mantiene el título de proyectos unido al primer proyecto', () => {
    const projects = projectsData as Project[];
    const content = buildDoc(projects).content as Record<string, unknown>[];
    const section = content.find((item) => textOf(item).startsWith('Proyectos'));

    expect(section).toBeDefined();
    expect(section!.unbreakable).toBe(true);
    expect(textOf(section)).toContain(projects[0].title.es);
  });

  it('permite que los grupos de cursos posteriores continúen en la página disponible', () => {
    const content = buildDoc().content as Record<string, unknown>[];
    const backendCourses = content.find((item) => textOf(item).startsWith('BackendAprende'));

    expect(backendCourses).toBeDefined();
    expect(backendCourses!.unbreakable).not.toBe(true);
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

  it('rotula el portafolio con su URL completa y conserva el destino clicable', () => {
    const doc = buildDoc();
    const content = doc.content;

    expect(textOf(content)).toContain(`Portafolio: ${PUBLIC_PORTFOLIO_URL}`);
    expect(textOf(content)).toContain(`LinkedIn: ${environment.contact.linkedin}`);
    expect(content).toSatisfy((value: unknown) => {
      const serialized = JSON.stringify(value);
      return serialized.includes(`"text":"${PUBLIC_PORTFOLIO_URL}"`) &&
        serialized.includes(`"link":"${PUBLIC_PORTFOLIO_URL}"`);
    });
  });

  it('imprime empresa, descripción, stack y enlace también en un proyecto no destacado', () => {
    const project: Project = {
      id: 'prueba',
      slug: 'proyecto-secundario',
      title: { es: 'Proyecto secundario', en: 'Secondary project' },
      seo_description: { es: 'Descripción SEO', en: 'SEO description' },
      description: { es: 'Descripción visible del proyecto', en: 'Visible project description' },
      company: 'Cliente independiente',
      stack: ['Angular', 'Laravel'],
      demo_url: 'https://proyecto.example.com/',
      categories: ['website'],
      status: 'production',
      updated_at: '2026-12-09',
      is_featured: false,
      sort_order: 1,
      year: 2026,
    };

    const doc = buildDoc([project]);
    const text = projectBlock(doc, project.title.es);

    expect(projectBlockDefinition(doc, project.title.es).unbreakable).toBe(true);
    expect(text).toContain(project.company!);
    expect(text).toContain(project.description!.es);
    expect(text).toContain('Angular  ·  Laravel');
    expect(text).toContain('proyecto.example.com/');
    expect(text).toContain('2026');
  });

  it('conserva una URL alternativa y explica los proyectos sin enlace público', () => {
    const projects = projectsData as Project[];
    const doc = buildDoc(projects);

    for (const project of projects) {
      const text = projectBlock(doc, project.title.es);
      const publicUrl = project.demo_url ?? project.links?.[0]?.url;

      expect(text).toContain(project.description!.es.replace(/<[^>]+>/g, ''));
      if (publicUrl) {
        expect(text, project.title.es).toContain(publicUrl.replace(/^https?:\/\//, ''));
      } else {
        expect(text, project.title.es).toContain('Sin enlace público');
      }
    }
  });
});
