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
    const [experiences, projects] = await Promise.all([
      firstValueFrom(this.experienceApi.list()),
      firstValueFrom(this.projectApi.list()),
    ]);

    const [{ default: pdfMake }, { default: fontContainer }] = await Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/fonts/Roboto'),
    ]);
    pdfMake.addVirtualFileSystem(fontContainer.vfs);
    pdfMake.addFonts(fontContainer.fonts);

    const docDefinition = this.buildDocDefinition(locale, experiences, projects);
    await pdfMake.createPdf(docDefinition).download(`nikenver-pulgar-cv-${locale}.pdf`);
  }

  private buildDocDefinition(
    locale: Locale,
    experiences: Experience[],
    projects: Project[],
  ): Record<string, unknown> {
    const contact = environment.contact;
    const portfolioHost = environment.siteUrl.replace(/^https?:\/\//, '');
    const contactLine = [
      { text: contact.email, link: `mailto:${contact.email}` },
      { text: '  ·  ' },
      { text: contact.phoneDisplay },
      { text: '  ·  ' },
      { text: portfolioHost, link: environment.siteUrl, color: '#0e7fbf', decoration: 'underline' },
      { text: '  ·  ' },
      { text: contact.linkedin.replace(/^https?:\/\//, ''), link: contact.linkedin, color: '#0e7fbf', decoration: 'underline' },
    ];

    const summary = (['about.paragraph1', 'about.paragraph2', 'about.paragraph3'] as const).map((key) => ({
      text: boldRuns(t(key, locale)),
      fontSize: 9.5,
      margin: [0, 0, 0, 6] as [number, number, number, number],
    }));

    const experienceBlocks = experiences.map((exp) => {
      const summaryText = exp.detail ?? exp.description;
      return {
        margin: [0, 0, 0, 10] as [number, number, number, number],
        stack: [
          {
            columnGap: 8,
            columns: [
              { text: exp.role[locale] ?? exp.role.es, bold: true, fontSize: 11, width: '*', alignment: 'left' },
              { text: yearRange(exp, locale), alignment: 'right', color: '#666666', fontSize: 9, width: 'auto' },
            ],
          },
          { text: exp.company, italics: true, fontSize: 10, color: '#666666', alignment: 'left' },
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
                  color: '#0e7fbf',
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

    const compactProjectBlock = (project: Project) => ({
      unbreakable: true,
      margin: [0, 0, 0, 6] as [number, number, number, number],
      stack: [
        {
          columnGap: 8,
          columns: [
            {
              width: '*',
              alignment: 'left',
              text: [
                { text: project.title[locale] ?? project.title.es, bold: true, fontSize: 10 },
                ...(project.tagline
                  ? [{ text: `. ${project.tagline[locale] ?? project.tagline.es}`, fontSize: 9, color: '#666666' }]
                  : []),
              ],
            },
            {
              text: project.year ? String(project.year) : '',
              alignment: 'right',
              color: '#666666',
              fontSize: 9,
              width: 'auto',
            },
          ],
        },
        ...contributionLine(project),
      ],
    });

    const detailedProjectBlock = (project: Project) => {
      const title = project.title[locale] ?? project.title.es;
      const showCompany =
        Boolean(project.company) && !title.toLowerCase().includes(project.company!.toLowerCase());
      const hasDescription = Boolean(project.description);

      return {
        margin: [0, 0, 0, 10] as [number, number, number, number],
        stack: [
          {
            columnGap: 8,
            columns: [
              { text: title, bold: true, fontSize: 11, width: '*', alignment: 'left' },
              {
                text: project.year ? String(project.year) : '',
                alignment: 'right',
                color: '#666666',
                fontSize: 9,
                width: 'auto',
              },
            ],
          },
          ...(showCompany
            ? [{ text: project.company, italics: true, fontSize: 10, color: '#666666', alignment: 'left' }]
            : []),
          ...(!hasDescription && project.tagline
            ? [
                {
                  text: project.tagline[locale] ?? project.tagline.es,
                  italics: true,
                  fontSize: 9,
                  color: '#666666',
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
                  color: '#0e7fbf',
                  alignment: 'left',
                  margin: [0, 3, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...(project.demo_url
            ? [
                {
                  text: project.demo_url.replace(/^https?:\/\//, ''),
                  link: project.demo_url,
                  fontSize: 8.5,
                  color: '#0e7fbf',
                  decoration: 'underline',
                  alignment: 'left',
                  margin: [0, 2, 0, 0] as [number, number, number, number],
                },
              ]
            : []),
          ...contributionLine(project),
        ],
      };
    };

    const uniqueProjects = Array.from(new Map(projects.map((p) => [p.id, p])).values());
    const projectBlocks = [
      ...uniqueProjects.filter((project) => project.is_featured).map(detailedProjectBlock),
      ...uniqueProjects.filter((project) => !project.is_featured).map(compactProjectBlock),
    ];

    const skillLines = SKILL_GROUPS.map((group) => ({
      text: `${t(group.titleKey, locale)}: ${group.items.map((item) => skillName(item, locale)).join(', ')}`,
      fontSize: 9.5,
      margin: [0, 2, 0, 0] as [number, number, number, number],
    }));

    const courseBlocks = COURSE_GROUPS.flatMap((group) => [
      { text: t(group.titleKey, locale), bold: true, fontSize: 10, margin: [0, 6, 0, 2] as [number, number, number, number] },
      { ul: group.items.map((item) => item[locale] ?? item.es), fontSize: 9 },
    ]);

    return {
      pageMargins: [40, 40, 40, 40] as [number, number, number, number],
      defaultStyle: { font: 'Roboto', fontSize: 10, alignment: 'justify' },
      styles: {
        name: { fontSize: 20, bold: true, alignment: 'left' },
        eyebrow: { fontSize: 11, color: '#0e7fbf', margin: [0, 2, 0, 0], alignment: 'left' },
        sectionTitle: { fontSize: 13, bold: true, margin: [0, 14, 0, 6], alignment: 'left' },
      },
      content: [
        { text: contact.name, style: 'name' },
        { text: t('about.eyebrow', locale), style: 'eyebrow' },
        { text: contactLine, fontSize: 9.5, color: '#444444', alignment: 'left', margin: [0, 4, 0, 2] },
        { text: t('about.workMeta', locale), fontSize: 9.5, color: '#444444', alignment: 'left', margin: [0, 0, 0, 12] },
        ...summary,
        { text: t('shared.experienceTitle', locale), style: 'sectionTitle' },
        ...experienceBlocks,
        { text: t('projects.title', locale), style: 'sectionTitle' },
        ...projectBlocks,
        { text: t('about.stackTitle', locale), style: 'sectionTitle' },
        ...skillLines,
        { text: t('about.coursesTitle', locale), style: 'sectionTitle' },
        ...courseBlocks,
      ],
    };
  }
}
