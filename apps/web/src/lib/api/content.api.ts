import type { AboutContentDto } from '@my-water-rule/shared';

import { apiRequest } from './client';

export async function getAboutContent(): Promise<AboutContentDto> {
  return apiRequest<AboutContentDto>('/content/about', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function updateAboutContent(payload: AboutContentDto): Promise<AboutContentDto> {
  return apiRequest<AboutContentDto>('/content/about', {
    method: 'PUT',
    body: JSON.stringify({
      heroBadge: payload.heroBadge,
      heroTitle: payload.heroTitle,
      heroHighlight: payload.heroHighlight,
      heroSubtitle: payload.heroSubtitle,
      heroImageUrl: payload.heroImageUrl ?? '',
      achievements: payload.achievements,
      projects: payload.projects.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        location: p.location,
        year: p.year,
        imageUrl: p.imageUrl ?? '',
        summary: p.summary,
        highlights: p.highlights,
      })),
      principles: payload.principles,
    }),
  });
}
