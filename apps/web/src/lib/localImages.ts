import { existsSync } from 'node:fs';
import path from 'node:path';

const SUPPORTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

function getPublicDirectory(): string {
  const localPublic = path.join(process.cwd(), 'public');
  if (existsSync(localPublic)) {
    return localPublic;
  }
  return path.join(process.cwd(), 'apps', 'web', 'public');
}

/**
 * Resolves a local image under `apps/web/public` (trying common extensions)
 * so Server Components never emit 404 `<img>` requests before assets are added.
 */
export function resolvePublicImage(relativeUrl: string): string | null {
  const publicDir = getPublicDirectory();
  const normalized = relativeUrl.replace(/^\/+/, '');
  const parsed = path.posix.parse(normalized);

  const candidates = [
    normalized,
    ...SUPPORTED_EXTENSIONS.map((ext) => path.posix.join(parsed.dir, `${parsed.name}${ext}`)),
  ];

  for (const candidate of new Set(candidates)) {
    const diskPath = path.join(publicDir, ...candidate.split('/'));
    if (existsSync(diskPath)) {
      return `/${candidate}`;
    }
  }

  return null;
}
