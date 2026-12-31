import type { ProductCategory } from '@my-water-rule/shared';

interface CategoryVisualProps {
  category: ProductCategory;
}

export function CategoryVisual({ category }: CategoryVisualProps) {
  switch (category) {
    case 'pipes':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pipe-cpvc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#faf4e8" />
              <stop offset="55%" stopColor="#e5d7be" />
              <stop offset="100%" stopColor="#c7b292" />
            </linearGradient>
            <linearGradient id="pipe-upvc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a8b6" />
              <stop offset="50%" stopColor="#5c7485" />
              <stop offset="100%" stopColor="#384d5c" />
            </linearGradient>
            <linearGradient id="pipe-copper" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ecc280" />
              <stop offset="55%" stopColor="#c28832" />
              <stop offset="100%" stopColor="#8c5c19" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="148" rx="88" ry="12" fill="#d9e1e7" opacity="0.7" />
          <g transform="rotate(-14 120 90)">
            <rect x="26" y="54" width="188" height="22" rx="11" fill="url(#pipe-upvc)" />
            <ellipse cx="210" cy="65" rx="6" ry="11" fill="#1e2f3b" />
            <rect x="34" y="82" width="182" height="22" rx="11" fill="url(#pipe-cpvc)" />
            <ellipse cx="212" cy="93" rx="6" ry="11" fill="#9c896c" />
            <rect x="22" y="110" width="194" height="18" rx="9" fill="url(#pipe-copper)" />
            <ellipse cx="212" cy="119" rx="5" ry="9" fill="#68410e" />
          </g>
        </svg>
      );
    case 'fittings':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="brass-fit" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f2d49c" />
              <stop offset="50%" stopColor="#c28832" />
              <stop offset="100%" stopColor="#875817" />
            </linearGradient>
            <linearGradient id="teal-fit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#41adc6" />
              <stop offset="100%" stopColor="#0f4c5c" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="146" rx="84" ry="11" fill="#d9e1e7" opacity="0.7" />
          <path d="M66 130 V82 A28 28 0 0 1 94 54 H134 V82 H94 V130 Z" fill="url(#brass-fit)" />
          <rect x="60" y="122" width="40" height="10" rx="3" fill="#9c6a21" />
          <rect x="128" y="48" width="10" height="40" rx="3" fill="#9c6a21" />
          <rect x="136" y="96" width="54" height="24" rx="5" fill="url(#teal-fit)" />
          <rect x="154" y="76" width="18" height="30" rx="4" fill="url(#teal-fit)" />
          <rect x="132" y="93" width="8" height="30" rx="2" fill="#0b2230" />
          <rect x="186" y="93" width="8" height="30" rx="2" fill="#0b2230" />
        </svg>
      );
    case 'faucets':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d7e1e8" />
              <stop offset="35%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#94a8b6" />
              <stop offset="100%" stopColor="#4f6473" />
            </linearGradient>
            <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dccdd" />
              <stop offset="100%" stopColor="#1b8fa9" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="148" rx="76" ry="10" fill="#d9e1e7" opacity="0.7" />
          <rect x="78" y="138" width="84" height="10" rx="5" fill="#0b2230" />
          <rect x="92" y="80" width="22" height="58" rx="4" fill="url(#chrome)" />
          <path
            d="M103 82 V56 A26 26 0 0 1 155 56 V76"
            fill="none"
            stroke="url(#chrome)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <rect x="72" y="68" width="52" height="8" rx="4" fill="#0b2230" />
          <rect x="150" y="76" width="10" height="6" rx="2" fill="#c28832" />
          <path d="M153 84 H157 L160 138 H150 Z" fill="url(#water)" />
        </svg>
      );
    case 'valves':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="valve-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1d49c" />
              <stop offset="50%" stopColor="#c28832" />
              <stop offset="100%" stopColor="#805315" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="146" rx="78" ry="10" fill="#d9e1e7" opacity="0.7" />
          <rect x="52" y="92" width="136" height="32" rx="6" fill="url(#valve-body)" />
          <rect x="46" y="88" width="16" height="40" rx="3" fill="#9c6a21" />
          <rect x="178" y="88" width="16" height="40" rx="3" fill="#9c6a21" />
          <circle
            cx="120"
            cy="108"
            r="24"
            fill="url(#valve-body)"
            stroke="#8c5c19"
            strokeWidth="2"
          />
          <rect x="112" y="58" width="16" height="28" rx="3" fill="#4f6473" />
          <rect x="114" y="50" width="76" height="12" rx="6" fill="#0e7490" />
          <circle cx="120" cy="56" r="7" fill="#0b2230" />
        </svg>
      );
    case 'waterHeaters':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="tank" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e2e8ed" />
              <stop offset="45%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#c5d0d8" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="152" rx="64" ry="9" fill="#d9e1e7" opacity="0.7" />
          <rect
            x="78"
            y="28"
            width="84"
            height="108"
            rx="22"
            fill="url(#tank)"
            stroke="#b6c4ce"
            strokeWidth="1.5"
          />
          <rect x="94" y="88" width="52" height="26" rx="8" fill="#0b2230" />
          <circle cx="120" cy="101" r="6" fill="#0e7490" />
          <rect x="100" y="136" width="8" height="16" rx="3" fill="#0e7490" />
          <rect x="132" y="136" width="8" height="16" rx="3" fill="#c28832" />
          <path
            d="M119 46 C119 46 110 58 110 64 A9 9 0 0 0 128 64 C128 58 119 46 119 46 Z"
            fill="#dca349"
          />
        </svg>
      );
    case 'drainage':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#dce5eb" />
              <stop offset="50%" stopColor="#9ab0bf" />
              <stop offset="100%" stopColor="#586f7e" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="146" rx="86" ry="11" fill="#d9e1e7" opacity="0.7" />
          <rect x="44" y="54" width="152" height="72" rx="10" fill="url(#steel)" />
          <rect x="56" y="66" width="128" height="48" rx="6" fill="#0b2230" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={66 + i * 19} y="74" width="10" height="32" rx="5" fill="#9ab0bf" />
          ))}
        </svg>
      );
    case 'pumps':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pump-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b8fa9" />
              <stop offset="100%" stopColor="#0b2230" />
            </linearGradient>
          </defs>
          <ellipse cx="120" cy="148" rx="84" ry="10" fill="#d9e1e7" opacity="0.7" />
          <rect x="64" y="132" width="112" height="10" rx="4" fill="#384d5c" />
          <rect x="94" y="68" width="90" height="60" rx="12" fill="url(#pump-body)" />
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              x1={112 + i * 14}
              y1="76"
              x2={112 + i * 14}
              y2="120"
              stroke="#7dccdd"
              strokeWidth="2.5"
              strokeOpacity="0.45"
            />
          ))}
          <circle cx="84" cy="100" r="28" fill="#0b2230" />
          <circle cx="84" cy="100" r="14" fill="#c28832" />
          <rect x="76" y="48" width="16" height="24" rx="3" fill="#c28832" />
          <rect x="38" y="92" width="22" height="16" rx="3" fill="#c28832" />
        </svg>
      );
    case 'tools':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden="true">
          <ellipse cx="120" cy="148" rx="78" ry="10" fill="#d9e1e7" opacity="0.7" />
          <g transform="rotate(-32 120 92)">
            <rect x="46" y="84" width="128" height="18" rx="9" fill="#0e7490" />
            <rect x="148" y="68" width="38" height="50" rx="10" fill="#6b8190" />
            <rect x="166" y="82" width="24" height="22" rx="4" fill="#f3f5f7" />
            <rect x="142" y="76" width="14" height="34" rx="4" fill="#c28832" />
          </g>
          <circle cx="176" cy="124" r="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
          <circle cx="176" cy="124" r="9" fill="#0e7490" />
        </svg>
      );
  }
}
