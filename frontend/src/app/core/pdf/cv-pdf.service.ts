import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@env/environment';
import { ExperienceService } from '@core/api/experience.service';
import { Experience } from '@core/models/experience.model';
import { ProjectService } from '@core/api/project.service';
import { Project } from '@core/models/project.model';
import { SKILL_GROUPS, COURSE_GROUPS, skillName } from '@core/data/skills.data';
import { Locale } from '@core/i18n/locale.service';
import { UI_STRINGS } from '@core/i18n/translations';

const PUBLIC_PORTFOLIO_URL = 'https://nikenver-portafolio.vercel.app/';

function t(key: string, locale: Locale): string {
  const entry = UI_STRINGS[key];
  return entry ? (entry[locale] ?? entry.es) : key;
}

interface TextRun {
  text: string;
  bold?: boolean;
}

function boldRuns(html: string): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /<b>(.*?)<\/b>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ text: html.slice(lastIndex, match.index) });
    }
    runs.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < html.length) {
    runs.push({ text: html.slice(lastIndex) });
  }
  return runs;
}

function yearRange(exp: Experience, locale: Locale): string {
  const present = locale === 'es' ? 'Presente' : 'Present';
  const end = exp.end_year == null ? present : String(exp.end_year);
  return exp.start_year ? `${exp.start_year} - ${end}` : end;
}

@Injectable({ providedIn: 'root' })
export class CvPdfService {
  private readonly experienceApi = inject(ExperienceService);
  private readonly projectApi = inject(ProjectService);

  async download(locale: Locale): Promise<void> {
    const [experiences, projects, portraitDataUrl] = await Promise.all([
      firstValueFrom(this.experienceApi.list()),
      firstValueFrom(this.projectApi.list()),
      this.loadPortrait(),
    ]);

    const [{ default: pdfMake }, { default: fontContainer }] = await Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/fonts/Roboto'),
    ]);
    pdfMake.addVirtualFileSystem(fontContainer.vfs);
    pdfMake.addFonts(fontContainer.fonts);

    const docDefinition = this.buildDocDefinition(locale, experiences, projects, portraitDataUrl);
    await pdfMake.createPdf(docDefinition).download(`nikenver-pulgar-cv-${locale}.pdf`);
  }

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

  private buildDocDefinition(
    locale: Locale,
    experiences: Experience[],
    projects: Project[],
    portraitDataUrl?: string,
  ): Record<string, unknown> {
    const colors = {
      ink: '#172B3A',
      accent: '#0F766E',
      body: '#334E5C',
      muted: '#627D98',
      rule: '#D9E2EC',
    };
    const labels = locale === 'es'
      ? {
          profile: 'Perfil profesional',
          location: 'Maracaibo, Venezuela',
          additional: 'Información adicional',
          details: 'Trabajo remoto · Inglés básico · Vehículo propio',
        }
      : {
          profile: 'Professional profile',
          location: 'Maracaibo, Venezuela',
          additional: 'Additional information',
          details: 'Remote work · Basic English · Own vehicle',
        };
    const sectionHeader = (title: string) => ({
      margin: [0, 11, 0, 6] as [number, number, number, number],
      stack: [
        {
          text: title,
          fontSize: 11.5,
          bold: true,
          color: colors.ink,
          margin: [0, 0, 0, 3] as [number, number, number, number],
        },
        {
          canvas: [
            { type: 'line', x1: 0, y1: 0, x2: 511, y2: 0, lineWidth: 0.6, lineColor: colors.rule },
          ],
        },
      ],
    });
    const contact = environment.contact;
    const contactLine = [
      { text: contact.email, link: `mailto:${contact.email}` },
      { text: '  ·  ' },
      { text: contact.phoneDisplay },
    ];
    const professionalLinksLine = [
      { text: locale === 'es' ? 'Portafolio: ' : 'Portfolio: ', bold: true },
      { text: PUBLIC_PORTFOLIO_URL, link: PUBLIC_PORTFOLIO_URL, color: colors.accent, decoration: 'underline' },
      { text: '  ·  ' },
      { text: 'LinkedIn: ', bold: true },
      { text: contact.linkedin, link: contact.linkedin, color: colors.accent, decoration: 'underline' },
    ];
    const identity = {
      width: '*',
      stack: [
        { text: contact.name, fontSize: 24, bold: true, color: colors.ink },
        {
          text: t('home.role', locale),
          fontSize: 11,
          bold: true,
          color: colors.accent,
          margin: [0, 3, 0, 8] as [number, number, number, number],
        },
        { text: labels.location, fontSize: 9, color: colors.muted },
        {
          text: contactLine,
          fontSize: 9,
          color: colors.body,
          margin: [0, 4, 0, 2] as [number, number, number, number],
        },
        {
          text: professionalLinksLine,
          fontSize: 8.5,
          color: colors.body,
          margin: [0, 0, 0, 2] as [number, number, number, number],
        },
      ],
    };
    const header = portraitDataUrl
      ? {
          columnGap: 16,
          columns: [identity, { width: 74, image: portraitDataUrl, height: 74 }],
        }
      : identity;

    const summary = (['about.paragraph1', 'about.paragraph2', 'about.paragraph3'] as const).map((key) => ({
      text: boldRuns(t(key, locale)),
      fontSize: 9.5,
      margin: [0, 0, 0, 5] as [number, number, number, number],
    }));

    const experienceBlocks = experiences.map((exp) => {
      const summaryText = exp.detail ?? exp.description;
      return {
        unbreakable: true,
        margin: [0, 0, 0, 8] as [number, number, number, number],
        stack: [
          {
            columnGap: 8,
            columns: [
              { text: exp.role[locale] ?? exp.role.es, bold: true, fontSize: 11, width: '*', alignment: 'left' },
              { text: yearRange(exp, locale), alignment: 'right', color: colors.muted, fontSize: 9, width: 'auto' },
            ],
          },
          { text: exp.company, italics: true, fontSize: 10, color: colors.muted, alignment: 'left' },
          ...(summaryText
            ? [
                {
                  text: boldRuns(summaryText[locale] ?? summaryText.es),
                  fontSize: 9.5,
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...(exp.stack?.length
            ? [
                {
                  text: exp.stack.join('  ·  '),
                  fontSize: 8.5,
                  color: colors.accent,
                  alignment: 'left',
                  margin: [0, 3, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
        ],
      };
    });

    const contributionLine = (project: Project) =>
      project.contribution
        ? [
            {
              text: project.contribution[locale] ?? project.contribution.es,
              fontSize: 9,
              margin: [0, 2, 0, 0] as [number, number, number, number],
            },
          ]
        : [];

    const projectBlock = (project: Project) => {
      const title = project.title[locale] ?? project.title.es;
      const showCompany =
        Boolean(project.company) && !title.toLowerCase().includes(project.company!.toLowerCase());
      const hasDescription = Boolean(project.description);
      const publicUrl = project.demo_url ?? project.links?.[0]?.url;
      const publicLinkLabel = project.links?.[0]?.label[locale] ?? project.links?.[0]?.label.es;
      const publicLinkText = publicUrl
        ? `${!project.demo_url && publicLinkLabel ? `${publicLinkLabel}: ` : ''}${publicUrl.replace(/^https?:\/\//, '')}`
        : '';

      return {
        unbreakable: true,
        margin: [0, 0, 0, 8] as [number, number, number, number],
        stack: [
          {
            columnGap: 8,
            columns: [
              { text: title, bold: true, fontSize: 11, width: '*', alignment: 'left' },
              {
                text: project.year ? String(project.year) : '',
                alignment: 'right',
                color: colors.muted,
                fontSize: 9,
                width: 'auto',
              },
            ],
          },
          ...(showCompany
            ? [{ text: project.company, italics: true, fontSize: 10, color: colors.muted, alignment: 'left' }]
            : []),
          ...(!hasDescription && project.tagline
            ? [
                {
                  text: project.tagline[locale] ?? project.tagline.es,
                  italics: true,
                  fontSize: 9,
                  color: colors.muted,
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...(hasDescription
            ? [
                {
                  text: boldRuns(project.description![locale] ?? project.description!.es),
                  fontSize: 9.5,
                  margin: [0, 3, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...(project.stack?.length
            ? [
                {
                  text: project.stack.join('  ·  '),
                  fontSize: 8.5,
                  color: colors.accent,
                  alignment: 'left',
                  margin: [0, 3, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...(publicUrl
            ? [
                {
                  text: publicLinkText,
                  link: publicUrl,
                  fontSize: 8.5,
                  color: colors.accent,
                  decoration: 'underline',
                  alignment: 'left',
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]
            : [
                {
                  text: locale === 'es' ? 'Sin enlace público' : 'No public link',
                  italics: true,
                  fontSize: 8.5,
                  color: colors.muted,
                  alignment: 'left',
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]),
          ...contributionLine(project),
        ],
      };
    };

    const uniqueProjects = Array.from(new Map(projects.map((p) => [p.id, p])).values());
    const projectBlocks = uniqueProjects.map(projectBlock);

    const skillLines = SKILL_GROUPS.map((group) => ({
      text: [
        { text: `${t(group.titleKey, locale)}: `, bold: true, color: colors.ink },
        { text: group.items.map((item) => skillName(item, locale)).join(', ') },
      ],
      fontSize: 9,
      margin: [0, 2, 0, 0] as [number, number, number, number],
    }));

    const courseBlocks = COURSE_GROUPS.map((group) => ({
      stack: [
        {
          text: t(group.titleKey, locale),
          bold: true,
          fontSize: 10,
          margin: [0, 2, 0, 2] as [number, number, number, number],
        },
        { ul: group.items.map((item) => item[locale] ?? item.es), fontSize: 9 },
      ],
    }));

    const sectionWithFirst = <T>(title: string, blocks: T[]) =>
      blocks.length
        ? [{ unbreakable: true, stack: [sectionHeader(title), blocks[0]] }, ...blocks.slice(1)]
        : [sectionHeader(title)];

    return {
      pageSize: 'A4',
      pageMargins: [42, 36, 42, 40] as [number, number, number, number],
      defaultStyle: {
        font: 'Roboto',
        fontSize: 9.5,
        alignment: 'left',
        lineHeight: 1.15,
        color: colors.body,
      },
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
      content: [
        header,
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
        ...sectionWithFirst(t('shared.experienceTitle', locale), experienceBlocks),
        ...sectionWithFirst(t('projects.title', locale), projectBlocks),
        ...sectionWithFirst(t('about.stackTitle', locale), skillLines),
        ...sectionWithFirst(t('about.coursesTitle', locale), courseBlocks),
      ],
    };
  }
}
