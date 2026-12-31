'use client';

import type { AboutContentDto } from '@my-water-rule/shared';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckBadgeIcon,
  MapPinIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { ApiRequestError } from '@/lib/api/client';
import { getAboutContent, updateAboutContent } from '@/lib/api/content.api';
import { ACHIEVEMENT_ITEMS, COMPLETED_PROJECTS, WORK_PRINCIPLES } from '@/lib/company';

const FALLBACK_ABOUT_CONTENT: AboutContentDto = {
  heroBadge: 'About my_waterRule',
  heroTitle: 'Strong hardware.',
  heroHighlight: 'Dependable workmanship.',
  heroSubtitle:
    'my_waterRule brings together precision-grade plumbing hardware and verified local specialists so every installation, renovation, and repair is built to stand the test of daily water pressure.',
  heroImageUrl: '',
  achievements: ACHIEVEMENT_ITEMS.map((item) => ({ ...item })),
  projects: COMPLETED_PROJECTS.map((project) => ({
    ...project,
    imageUrl: project.imageUrl ?? '',
    highlights: [...project.highlights],
  })),
  principles: WORK_PRINCIPLES.map((item) => ({ ...item })),
};

export function AboutPageClient() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [content, setContent] = useState<AboutContentDto>(FALLBACK_ABOUT_CONTENT);
  const [draft, setDraft] = useState<AboutContentDto>(FALLBACK_ABOUT_CONTENT);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadContent = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAboutContent();
      setContent(data);
      setDraft(data);
    } catch {
      // Keep clean default content if API is temporarily unreachable.
      setContent(FALLBACK_ABOUT_CONTENT);
      setDraft(FALLBACK_ABOUT_CONTENT);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  function startEditing() {
    setDraft(JSON.parse(JSON.stringify(content)) as AboutContentDto);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const saved = await updateAboutContent(draft);
      setContent(saved);
      setDraft(saved);
      setIsEditing(false);
      setStatusMessage('About page saved and published live!');
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to save About page changes.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isEditing && isAdmin) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <form onSubmit={(event) => void handleSave(event)} className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <Badge tone="warning">Admin Edit Mode</Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Edit About Page
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Write, update, add, or delete headings, images, achievements, projects, and
                principles. Changes save to MongoDB for all visitors.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save & Publish'}
              </Button>
            </div>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {/* Hero Editor */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Hero Section &amp; Cover Image</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Badge text *</label>
                <input
                  required
                  value={draft.heroBadge}
                  onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Headline (part 1) *
                </label>
                <input
                  required
                  value={draft.heroTitle}
                  onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Headline highlight (colored part)
                </label>
                <input
                  value={draft.heroHighlight}
                  onChange={(e) => setDraft({ ...draft, heroHighlight: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">Subtitle *</label>
                <textarea
                  required
                  rows={3}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Hero Image URL (optional — leave empty to remove image)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    placeholder="https://example.com/about-banner.jpg"
                    value={draft.heroImageUrl ?? ''}
                    onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
                    className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
                  />
                  {draft.heroImageUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDraft({ ...draft, heroImageUrl: '' })}
                    >
                      Delete Image
                    </Button>
                  ) : null}
                </div>
                {draft.heroImageUrl ? (
                  <div className="mt-3 max-h-56 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <img
                      src={draft.heroImageUrl}
                      alt="Hero preview"
                      className="h-56 w-full object-cover"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          {/* Achievements Editor */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Achievements / Stats Cards</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft({
                    ...draft,
                    achievements: [
                      ...draft.achievements,
                      { value: '100+', label: 'New Achievement', detail: 'Describe this highlight' },
                    ],
                  })
                }
              >
                + Add Card
              </Button>
            </div>

            <div className="space-y-3">
              {draft.achievements.map((item, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
                >
                  <input
                    required
                    value={item.value}
                    placeholder="Value (e.g. 500+)"
                    onChange={(e) => {
                      const next = [...draft.achievements];
                      next[idx] = { ...item, value: e.target.value };
                      setDraft({ ...draft, achievements: next });
                    }}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-2"
                  />
                  <input
                    required
                    value={item.label}
                    placeholder="Label"
                    onChange={(e) => {
                      const next = [...draft.achievements];
                      next[idx] = { ...item, label: e.target.value };
                      setDraft({ ...draft, achievements: next });
                    }}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-3"
                  />
                  <input
                    required
                    value={item.detail}
                    placeholder="Short detail"
                    onChange={(e) => {
                      const next = [...draft.achievements];
                      next[idx] = { ...item, detail: e.target.value };
                      setDraft({ ...draft, achievements: next });
                    }}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-5"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        achievements: draft.achievements.filter((_, i) => i !== idx),
                      })
                    }
                    className="h-9 rounded-lg border border-rose-200 bg-white px-3 text-xs font-medium text-rose-600 hover:bg-rose-50 sm:col-span-2"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Projects Editor */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Completed Projects &amp; Images</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft({
                    ...draft,
                    projects: [
                      ...draft.projects,
                      {
                        id: `project-${Date.now()}`,
                        title: 'New Completed Project',
                        category: 'Residential',
                        location: 'Mumbai',
                        year: String(new Date().getFullYear()),
                        imageUrl: '',
                        summary: 'Describe what was completed.',
                        highlights: ['Quality check completed'],
                      },
                    ],
                  })
                }
              >
                + Add Project
              </Button>
            </div>

            <div className="space-y-5">
              {draft.projects.map((project, idx) => (
                <div
                  key={project.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Project #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          projects: draft.projects.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Delete Project
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={project.title}
                      placeholder="Project title"
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...project, title: e.target.value };
                        setDraft({ ...draft, projects: next });
                      }}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-2"
                    />
                    <input
                      required
                      value={project.category}
                      placeholder="Category (e.g. Residential)"
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...project, category: e.target.value };
                        setDraft({ ...draft, projects: next });
                      }}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={project.location}
                        placeholder="Location"
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...project, location: e.target.value };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                      <input
                        required
                        value={project.year}
                        placeholder="Year"
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...project, year: e.target.value };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div className="flex gap-2 sm:col-span-2">
                      <input
                        type="text"
                        value={project.imageUrl ?? ''}
                        placeholder="Project image URL (https://...)"
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = { ...project, imageUrl: e.target.value };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                      {project.imageUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...draft.projects];
                            next[idx] = { ...project, imageUrl: '' };
                            setDraft({ ...draft, projects: next });
                          }}
                          className="h-9 rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Remove Image
                        </button>
                      ) : null}
                    </div>
                    {project.imageUrl ? (
                      <div className="overflow-hidden rounded-lg border border-slate-200 sm:col-span-2">
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          className="h-40 w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <textarea
                      required
                      rows={2}
                      value={project.summary}
                      placeholder="Project summary"
                      onChange={(e) => {
                        const next = [...draft.projects];
                        next[idx] = { ...project, summary: e.target.value };
                        setDraft({ ...draft, projects: next });
                      }}
                      className="rounded-lg border border-slate-300 bg-white p-2.5 text-sm sm:col-span-2"
                    />
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Highlights (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={project.highlights.join('\n')}
                        onChange={(e) => {
                          const next = [...draft.projects];
                          next[idx] = {
                            ...project,
                            highlights: e.target.value
                              .split('\n')
                              .map((line) => line.trim())
                              .filter(Boolean),
                          };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Principles Editor */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Work Principles</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft({
                    ...draft,
                    principles: [
                      ...draft.principles,
                      { title: 'New Principle', description: 'Describe your work standard.' },
                    ],
                  })
                }
              >
                + Add Principle
              </Button>
            </div>

            <div className="space-y-3">
              {draft.principles.map((item, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
                >
                  <input
                    required
                    value={item.title}
                    placeholder="Title"
                    onChange={(e) => {
                      const next = [...draft.principles];
                      next[idx] = { ...item, title: e.target.value };
                      setDraft({ ...draft, principles: next });
                    }}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-4"
                  />
                  <input
                    required
                    value={item.description}
                    placeholder="Description"
                    onChange={(e) => {
                      const next = [...draft.principles];
                      next[idx] = { ...item, description: e.target.value };
                      setDraft({ ...draft, principles: next });
                    }}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:col-span-6"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        principles: draft.principles.filter((_, i) => i !== idx),
                      })
                    }
                    className="h-9 rounded-lg border border-rose-200 bg-white px-3 text-xs font-medium text-rose-600 hover:bg-rose-50 sm:col-span-2"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end gap-2.5 pb-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save & Publish About Page'}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <>
      {statusMessage ? (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            {statusMessage}
          </div>
        </div>
      ) : null}

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-blue-50/70 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className={`animate-fade-in-up ${content.heroImageUrl ? 'lg:col-span-7' : 'lg:col-span-9'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="blue" className="px-3 py-1">
                  <CheckBadgeIcon className="h-3.5 w-3.5" />
                  {content.heroBadge}
                </Badge>
                {isAdmin ? (
                  <Button type="button" variant="primary" size="sm" onClick={startEditing}>
                    Edit About Page
                  </Button>
                ) : null}
              </div>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                {content.heroTitle}{' '}
                {content.heroHighlight ? (
                  <span className="text-blue-600">{content.heroHighlight}</span>
                ) : null}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                {content.heroSubtitle}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/products" variant="primary" size="md">
                  Explore hardware
                  <ArrowRightIcon className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/plumbers" variant="outline" size="md">
                  {isAdmin ? 'View plumbers' : 'Book a specialist'}
                </ButtonLink>
              </div>
            </div>

            {content.heroImageUrl ? (
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-lg">
                  <img
                    src={content.heroImageUrl}
                    alt={content.heroTitle}
                    className="h-72 w-full object-cover sm:h-80"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Achievements / Standards */}
      {content.achievements.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Achievements &amp; Benchmarks
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Quality standards behind every job
            </h2>
          </div>

          <div
            className={`mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 ${isLoading ? 'opacity-70' : ''}`}
          >
            {content.achievements.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-sm"
              >
                <p className="text-3xl font-bold tracking-tight text-blue-600">{item.value}</p>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">{item.label}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Completed Projects Portfolio */}
      {content.projects.length > 0 ? (
        <section className="border-y border-slate-200/80 bg-slate-50/70">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Our Work
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Featured completed projects
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  Examples of residential, commercial, and renovation scopes showing the durability
                  and structure of our plumbing work.
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {content.projects.map((project) => (
                <article
                  key={project.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  {project.imageUrl ? (
                    <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="blue">{project.category}</Badge>
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPinIcon className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {project.location} &middot; {project.year}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 text-lg font-semibold text-slate-900">{project.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.summary}</p>

                    {project.highlights.length > 0 ? (
                      <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                        {project.highlights.map((highlight, hIdx) => (
                          <li key={`${highlight}-${hIdx}`} className="flex items-start gap-2">
                            <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{highlight}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Work Principles */}
      {content.principles.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              How We Work
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built on reliability from part to pipe
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {content.principles.map((principle, idx) => (
              <div
                key={`${principle.title}-${idx}`}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <WrenchIcon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{principle.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Ready to start your next project?</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Source durable plumbing hardware or schedule a verified local specialist today.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {isAdmin ? (
              <Button type="button" variant="primary" size="md" onClick={startEditing}>
                Edit About Page
              </Button>
            ) : (
              <>
                <ButtonLink href="/products" variant="primary" size="md">
                  Browse products
                </ButtonLink>
                <ButtonLink
                  href="/bookings"
                  variant="outline"
                  size="md"
                  className="border-slate-700 bg-transparent text-white hover:border-slate-500 hover:bg-slate-800 hover:text-white"
                >
                  Book a plumber
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
