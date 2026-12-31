import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { PlumberShell } from '@/components/plumber/PlumberShell';

export const metadata: Metadata = {
  title: {
    default: 'Plumber Workspace',
    template: '%s | Plumber · my_waterRule',
  },
};

interface PlumberLayoutProps {
  children: ReactNode;
}

export default function PlumberLayout({ children }: PlumberLayoutProps) {
  return <PlumberShell>{children}</PlumberShell>;
}
