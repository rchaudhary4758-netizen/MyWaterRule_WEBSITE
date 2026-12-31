export interface AchievementItem {
  value: string;
  label: string;
  detail: string;
}

export interface CompletedProjectItem {
  id: string;
  title: string;
  category: string;
  location: string;
  year: string;
  imageUrl?: string;
  summary: string;
  highlights: string[];
}

export interface WorkPrincipleItem {
  title: string;
  description: string;
}

// Replace these showcase items with your real company milestones and completed project details.
export const ACHIEVEMENT_ITEMS: readonly AchievementItem[] = [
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
];

export const COMPLETED_PROJECTS: readonly CompletedProjectItem[] = [
  {
    id: 'residential-bath-fitout',
    title: 'Multi-Floor Residential Bathroom Fit-Out',
    category: 'Residential',
    location: 'Mumbai',
    year: '2026',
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
    summary:
      'Replaced corroded galvanized risers with high-pressure piping, non-return check valves, and a balanced twin-pump booster header.',
    highlights: [
      'Restored steady pressure to upper floors',
      'Serviceable bypass loop to avoid downtime',
      'Labeled shut-off valves for facility teams',
    ],
  },
  {
    id: 'water-heater-loop',
    title: 'Hot Water Circulation & Geyser Integration',
    category: 'Renovation',
    location: 'Bengaluru',
    year: '2025',
    summary:
      'Upgraded aging electric geyser points with safety PRV valves, insulated hot-water returns, and corrosion-resistant flexible connectors.',
    highlights: [
      'Reduced hot-water wait times across bathrooms',
      'Pressure relief & thermal cutoff valves installed',
      'Clean wall-mounted finishing and leak checks',
    ],
  },
  {
    id: 'drainage-restoration',
    title: 'Drainage Channel & Floor Trap Restoration',
    category: 'Maintenance',
    location: 'Thane',
    year: '2025',
    summary:
      'Resolved recurring waterlogging and odor issues by re-sloping waste lines and installing stainless anti-odor floor traps and cleanout points.',
    highlights: [
      'Proper gradient alignment for rapid drainage',
      'Anti-cockroach stainless steel trap housings',
      'Accessible cleanout ports for future servicing',
    ],
  },
];

export const WORK_PRINCIPLES: readonly WorkPrincipleItem[] = [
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
];
