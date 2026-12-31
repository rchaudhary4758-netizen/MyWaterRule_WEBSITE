import type { Metadata } from 'next';

import { AboutPageClient } from '@/components/about/AboutPageClient';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Explore my_waterRule achievements, quality standards, and completed plumbing hardware and installation projects.',
};

export default function AboutPage() {
  return <AboutPageClient />;
}
