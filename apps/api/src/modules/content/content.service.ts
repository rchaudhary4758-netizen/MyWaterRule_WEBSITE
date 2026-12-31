import type { AboutContentDto } from '@my-water-rule/shared';

import { SiteContentModel } from '../../models/siteContent.model.js';
import type { UpdateAboutContentInput } from './content.validation.js';

export const DEFAULT_ABOUT_CONTENT: AboutContentDto = {
  heroBadge: 'About my_waterRule',
  heroTitle: 'Strong hardware.',
  heroHighlight: 'Dependable workmanship.',
  heroSubtitle:
    'my_waterRule brings together precision-grade plumbing hardware and verified local specialists so every installation, renovation, and repair is built to stand the test of daily water pressure.',
  heroImageUrl: '',
  achievements: [
    {
      value: '100%',
      label: 'Pressure-tested lines',
      detail: 'Every major installation undergoes leak and flow verification before handover.',
    },
    {
      value: 'IS-Grade',
      label: 'Certified hardware',
      detail: 'Durable brass valves, CPVC/UPVC piping, and tested fittings across every build.',
    },
    {
      value: '24/7',
      label: 'Support readiness',
      detail: 'Structured scheduling for both planned renovations and urgent leak repairs.',
    },
    {
      value: '1-Stop',
      label: 'Parts + installation',
      detail: 'Hardware supply and verified specialist assignment tracked in one workflow.',
    },
  ],
  projects: [
    {
      id: 'residential-bath-fitout',
      title: 'Multi-Floor Residential Bathroom Fit-Out',
      category: 'Residential',
      location: 'Mumbai',
      year: '2026',
      imageUrl: '',
      summary:
        'Complete concealed CPVC hot/cold line layout, wall-hung mixer assemblies, and pressure-balanced shower installation across a multi-floor residence.',
      highlights: [
        'Concealed manifold routing for easy maintenance',
        'Full-port brass isolation valves at every zone',
        '48-hour hydrostatic pressure test passed with zero drops',
      ],
    },
    {
      id: 'booster-pump-upgrade',
      title: 'Commercial Booster Pump & Header Line Upgrade',
      category: 'Commercial',
      location: 'Pune',
      year: '2026',
      imageUrl: '',
      summary:
        'Replaced corroded galvanized risers with high-pressure piping, non-return check valves, and a balanced twin-pump booster header.',
      highlights: [
        'Restored steady pressure to upper floors',
        'Serviceable bypass loop to avoid downtime',
        'Labeled shut-off valves for facility teams',
      ],
    },
  ],
  principles: [
    {
      title: 'Built to last, not patched',
      description:
        'We prioritize solid brass valves, thick-wall pipes, and clean jointing techniques so fixes stay sealed for years.',
    },
    {
      title: 'Transparent scope & pricing',
      description:
        'Hardware specifications, stock availability, and plumber rates are always clear before work begins.',
    },
    {
      title: 'Clean handover every time',
      description:
        'Every project closes with flow checks, valve labeling, and a neat workspace ready for daily use.',
    },
  ],
};

function toAboutContentDto(doc: {
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImageUrl?: string;
  achievements: AboutContentDto['achievements'];
  projects: AboutContentDto['projects'];
  principles: AboutContentDto['principles'];
  updatedAt?: Date;
}): AboutContentDto {
  return {
    heroBadge: doc.heroBadge,
    heroTitle: doc.heroTitle,
    heroHighlight: doc.heroHighlight,
    heroSubtitle: doc.heroSubtitle,
    heroImageUrl: doc.heroImageUrl ?? '',
    achievements: doc.achievements.map((item) => ({
      value: item.value,
      label: item.label,
      detail: item.detail,
    })),
    projects: doc.projects.map((project) => ({
      id: project.id,
      title: project.title,
      category: project.category,
      location: project.location,
      year: project.year,
      imageUrl: project.imageUrl ?? '',
      summary: project.summary,
      highlights: [...project.highlights],
    })),
    principles: doc.principles.map((item) => ({
      title: item.title,
      description: item.description,
    })),
    ...(doc.updatedAt ? { updatedAt: doc.updatedAt.toISOString() } : {}),
  };
}

export class ContentService {
  async getAboutContent(): Promise<AboutContentDto> {
    const existing = await SiteContentModel.findOne({ key: 'about' }).lean();
    if (!existing) {
      return DEFAULT_ABOUT_CONTENT;
    }
    return toAboutContentDto(existing);
  }

  async updateAboutContent(payload: UpdateAboutContentInput): Promise<AboutContentDto> {
    const updated = await SiteContentModel.findOneAndUpdate(
      { key: 'about' },
      { $set: { key: 'about', ...payload } },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    return toAboutContentDto(updated);
  }
}

export const contentService = new ContentService();
