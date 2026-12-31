import Link from 'next/link';

import { HomeHeroSwitcher } from '@/components/home/HomeHeroSwitcher';
import { PlumberCtaActions } from '@/components/home/PlumberCtaActions';
import { CategoryVisual } from '@/components/products/CategoryVisual';
import { FeaturedProductsSection } from '@/components/products/FeaturedProductsSection';
import { ButtonLink } from '@/components/ui/Button';
import {
  ArrowRightIcon,
  CheckBadgeIcon,
  ClockIcon,
  SearchIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { PRODUCT_CATEGORY_LIST } from '@/lib/categories';
import { resolvePublicImage } from '@/lib/localImages';

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Genuine-grade hardware',
    description:
      'Every pipe, valve, and fixture listing is structured around brand specifications, real stock levels, and transparent pricing.',
    icon: ShieldCheckIcon,
  },
  {
    title: 'Verified plumbing pros',
    description:
      'Compare experience, specializations, service areas, and customer ratings before booking any specialist.',
    icon: CheckBadgeIcon,
  },
  {
    title: 'Fast order fulfillment',
    description:
      'Track product orders alongside scheduled plumbing visits from one unified customer account.',
    icon: TruckIcon,
  },
  {
    title: 'Built for uptime',
    description:
      'Whether fixing an emergency leak or fitting a full bathroom, get parts and service aligned on one schedule.',
    icon: ClockIcon,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Finding exact brass ball valves and matching them with a qualified plumber in the same afternoon saved us two days on our kitchen remodel.',
    author: 'Rohan Kulkarni',
    role: 'Homeowner · Pune',
  },
  {
    quote:
      'Clear stock availability and straightforward specs mean zero guesswork when ordering replacement fittings for client properties.',
    author: 'Meera Nair',
    role: 'Facility Manager · Bengaluru',
  },
  {
    quote:
      'The layout is clean, categories are easy to navigate, and booking availability is upfront before you commit to a call.',
    author: 'Vikram Desai',
    role: 'Architect · Mumbai',
  },
];

export default function LandingPage() {
  const heroImageUrl = resolvePublicImage('/images/hero-banner.png');

  return (
    <>
      {/* Hero section (Admin sees dedicated Command Hero; customers/guests see storefront hero) */}
      <HomeHeroSwitcher
        customerHero={
          <section className="relative overflow-hidden bg-brand-950 text-white">
        {heroImageUrl ? (
          <img
            src={heroImageUrl}
            alt="Modern luxury bathroom hardware with brushed brass and matte-black faucet"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(27,143,169,0.34),transparent_46%),radial-gradient(circle_at_15%_85%,rgba(194,136,50,0.2),transparent_42%),linear-gradient(125deg,#061620_0%,#0b2230_52%,#0f4c5c_100%)]"
          >
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px]" />
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-900/75 to-brand-950/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-transparent to-brand-950/30"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="animate-fade-in-up max-w-2xl lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-brand-100 ring-1 ring-inset ring-white/20 backdrop-blur-sm">
                <WrenchIcon className="h-3.5 w-3.5 text-brass-400" />
                Hardware &amp; certified plumbing services
              </span>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Precision plumbing hardware,{' '}
                <span className="text-brand-300">paired with pros</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                Browse pipes, valves, faucets, heaters, and repair kits with real-time stock status
                — then connect with verified plumbers covering your neighborhood.
              </p>

              {/* Product search form */}
              <form
                action="/products"
                method="GET"
                className="mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-white/20 bg-white/95 p-2 shadow-xl backdrop-blur-md transition-shadow focus-within:border-brand-300 focus-within:ring-2 focus-within:ring-brand-400/40 sm:flex-row"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Search plumbing products
                </label>
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    id="hero-search"
                    name="search"
                    type="search"
                    placeholder="Search faucets, CPVC pipes, ball valves..."
                    className="h-10 w-full bg-transparent text-sm text-brand-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  Search
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ButtonLink href="/products" variant="primary" size="md">
                  Browse products
                </ButtonLink>
                <ButtonLink
                  href="/plumbers"
                  variant="outline"
                  size="md"
                  className="border-white/30 bg-white/10 text-white backdrop-blur-sm hover:border-brass-400/70 hover:bg-white/20 hover:text-white"
                >
                  Find a plumber
                </ButtonLink>
              </div>
            </div>

            {!heroImageUrl ? (
              <div className="hidden lg:col-span-5 lg:block">
                <div className="grid grid-cols-2 gap-4 rounded-3xl border border-white/15 bg-white/5 p-5 shadow-2xl backdrop-blur-md">
                  {PRODUCT_CATEGORY_LIST.slice(0, 4).map((item) => (
                    <Link
                      key={item.value}
                      href={`/products?category=${encodeURIComponent(item.value)}`}
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-studio/95 p-3 transition-transform duration-200 hover:-translate-y-1"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-studio">
                        <CategoryVisual category={item.value} />
                      </div>
                      <p className="mt-2.5 text-center text-xs font-semibold text-brand-900 group-hover:text-brand-700">
                        {item.label}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
        }
      />

      {/* Product categories with crisp studio photography / architectural hardware visuals */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Categories
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">
              Shop by hardware category
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 transition-colors hover:text-brand-700"
          >
            View all products
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCT_CATEGORY_LIST.map((category) => {
            const categoryImageUrl = resolvePublicImage(category.imageUrl);
            return (
              <Link
                key={category.value}
                href={`/products?category=${encodeURIComponent(category.value)}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-studio">
                  {categoryImageUrl ? (
                    <img
                      src={categoryImageUrl}
                      alt={category.imageAlt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full p-4 transition-transform duration-300 group-hover:scale-105">
                      <CategoryVisual category={category.value} />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-base font-semibold text-brand-900 transition-colors group-hover:text-brand-700">
                      {category.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {category.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition-transform group-hover:translate-x-0.5">
                    Shop {category.label}
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured products */}
      <section className="border-y border-slate-200/80 bg-brand-50/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">
                Featured products
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 transition-colors hover:text-brand-700"
            >
              Explore full catalog
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          <FeaturedProductsSection />
        </div>
      </section>

      {/* Why choose my_waterRule */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Why my_waterRule
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">
            Engineered for homeowners, builders, and pros
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            One platform combining transparent plumbing hardware specs with reliable local service
            coordination.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-brand-200 hover:shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-900 text-brass-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-brand-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Professional plumber CTA section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-900 to-brand-800 px-6 py-12 text-white shadow-lg sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl"
          />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-inset ring-brand-400/30">
                <CheckBadgeIcon className="h-3.5 w-3.5 text-brass-400" />
                Verified service network
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-4xl">
                Need a skilled plumber for installation or repair?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Browse specialist profiles with years of experience, service areas, hourly rates,
                and real-time availability before scheduling your visit.
              </p>
              <PlumberCtaActions />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Leak Repair', detail: 'Pipes, joints & concealed lines' },
                { label: 'Bathroom Fitting', detail: 'Mixers, showers & sanitaryware' },
                { label: 'Water Heaters', detail: 'Geyser mounting & valves' },
                { label: 'Drain Cleaning', detail: 'Traps, blockages & pressure lines' },
              ].map((service) => (
                <div
                  key={service.label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                >
                  <h3 className="text-sm font-semibold text-white">{service.label}</h3>
                  <p className="mt-1 text-xs text-brand-100/75">{service.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About & Proven Work CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-brass-200/80 bg-gradient-to-r from-brass-50 via-white to-brand-50/70 p-6 shadow-xs sm:p-10 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brass-600">
              About Us &amp; Our Work
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">
              See our achievements and completed plumbing projects
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Learn how my_waterRule approaches durable fittings, pressure-tested piping, and clean
              installations across residential and commercial spaces.
            </p>
          </div>
          <ButtonLink href="/about" variant="secondary" size="lg" className="shrink-0">
            About Us
            <ArrowRightIcon className="h-4 w-4" />
          </ButtonLink>
        </div>
      </section>

      {/* Customer testimonials */}
      <section className="border-t border-slate-200/80 bg-brand-50/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Testimonials
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-brand-900 sm:text-3xl">
              Trusted for smooth installs and repairs
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center gap-0.5 text-brass-500">
                  {[1, 2, 3, 4, 5].map((index) => (
                    <StarIcon key={index} filled className="h-4 w-4" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <footer className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-sm font-semibold text-brand-900">{item.author}</p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
