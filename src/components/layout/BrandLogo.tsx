import Image from "next/image";

export interface BrandLogoProps {
  /** Pixel size preset for the A² architectural crest */
  size?: "sm" | "md" | "lg";
  /** Force dark obsidian/champagne palette (for always-dark jewel surfaces) */
  forceDark?: boolean;
  className?: string;
}

export interface BrandArtworkSealProps {
  /** Large display preset so the full A² · AHMED AMIR artwork is crisp and clearly readable */
  size?: "md" | "lg";
  /** Force the obsidian/gold Dark artwork (for always-dark jewel banners) */
  forceDark?: boolean;
  className?: string;
}

const ARTWORK_SIZE_MAP = {
  md: { box: "w-16 h-16 sm:w-[74px] sm:h-[74px]", px: "74px" },
  lg: { box: "w-20 h-20 sm:w-24 sm:h-24", px: "96px" },
} as const;

/**
 * Prominent high-resolution showcase of the official A² Dark & Light crest artworks
 * (logo-dark.jpg / logo-light.jpg) sized generously so every detail shines clearly.
 */
export function BrandArtworkSeal({
  size = "md",
  forceDark = false,
  className = "",
}: BrandArtworkSealProps) {
  const { box, px } = ARTWORK_SIZE_MAP[size];

  return (
    <span
      className={`relative inline-flex ${box} rounded-2xl overflow-hidden shrink-0 select-none ${
        forceDark
          ? "ring-1 ring-[#e0b87a]/45 shadow-[0_14px_34px_rgba(0,0,0,0.48),0_0_24px_rgba(216,176,122,0.16)] bg-[#0b1019]"
          : "ring-1 ring-[#17305a]/18 shadow-[0_12px_28px_-6px_rgba(18,38,72,0.18),0_4px_12px_-4px_rgba(200,92,45,0.14)] bg-[#f7f2e8] dark:ring-[#e0b87a]/40 dark:shadow-[0_14px_34px_rgba(0,0,0,0.5),0_0_22px_rgba(216,176,122,0.14)] dark:bg-[#0b1019]"
      } ${className}`}
    >
      {forceDark ? (
        <Image
          src="/images/logo-dark.jpg"
          alt="A² — Ahmed Amir"
          fill
          sizes={px}
          className="object-cover"
        />
      ) : (
        <>
          <Image
            src="/images/logo-light.jpg"
            alt="A² — Ahmed Amir"
            fill
            sizes={px}
            className="object-cover dark:hidden"
          />
          <Image
            src="/images/logo-dark.jpg"
            alt="A² — Ahmed Amir"
            fill
            sizes={px}
            className="hidden object-cover dark:block"
          />
        </>
      )}
    </span>
  );
}

const SIZE_MAP = {
  sm: "w-9 h-9 md:w-10 md:h-10",
  md: "w-10 h-10 md:w-11 md:h-11",
  lg: "w-11 h-11 md:w-12 md:h-12",
} as const;

/**
 * Frameless Vector A² Architectural Crest — razor-sharp at every DPI.
 * Faithfully echoes the sculpted editorial serif "A", superscript "2",
 * emerald code-node emblem, and Swiss orbital bezel with zero box clipping.
 */
export function BrandLogo({
  size = "md",
  forceDark = false,
  className = "",
}: BrandLogoProps) {
  const sizeClass = SIZE_MAP[size];

  const primaryLetterClass = forceDark
    ? "fill-[#f6f1e6]"
    : "fill-[#14294d] dark:fill-[#f6f1e6]";

  const exponentClass = forceDark
    ? "fill-[#e0b87a]"
    : "fill-[#c85c2d] dark:fill-[#e0b87a]";

  const emeraldClass = forceDark
    ? "fill-[#6ec4a3]"
    : "fill-[#157858] dark:fill-[#6ec4a3]";

  const orbitStrokeClass = forceDark
    ? "stroke-[#e0b87a]/45"
    : "stroke-[#14294d]/30 dark:stroke-[#e0b87a]/45";

  const orbitAccentClass = forceDark
    ? "stroke-[#6ec4a3]/65"
    : "stroke-[#c85c2d]/55 dark:stroke-[#6ec4a3]/65";

  const bgDiskClass = forceDark
    ? "fill-[#121722]"
    : "fill-[#faf6ee] dark:fill-[#121722]";

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none transition-transform duration-200 group-hover:scale-105 ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {/* Subtle luminous studio disk behind crest */}
        <circle cx="32" cy="32" r="29" className={bgDiskClass} />

        {/* Swiss Watchmaker Broken Orbital Ring */}
        <path
          d="M 11.5 14.5 A 28.5 28.5 0 0 1 51.5 13.5"
          className={orbitStrokeClass}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 57.2 21.5 A 28.5 28.5 0 0 1 13.5 53.5"
          className={orbitStrokeClass}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 8.5 47.5 A 28.5 28.5 0 0 1 8.2 21.5"
          className={orbitAccentClass}
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Orbital Precision Dot */}
        <circle cx="10.2" cy="18.2" r="2.3" className={emeraldClass} />

        {/* Sculpted Editorial Serif "A²" Crest with Generous Orbital Breathing Room */}
        <g transform="translate(32 32) scale(0.88) translate(-32 -31)">
          {/* Sculpted Editorial Serif "A" */}
          <path
            d="M 27.6 15.5 L 31.4 15.5 L 44.2 48.2 L 47.6 48.8 L 47.6 50.8 L 34.4 50.8 L 34.4 48.8 L 37.9 48.2 L 34.6 39.2 L 22.1 39.2 L 18.8 48.2 L 22.4 48.8 L 22.4 50.8 L 12.6 50.8 L 12.6 48.8 L 15.8 48.2 L 27.6 15.5 Z M 28.3 22.6 L 23.4 36.1 L 33.4 36.1 L 28.3 22.6 Z"
            className={primaryLetterClass}
          />

          {/* Emerald Code / Node Jewel Nestled in the Curve of "2" */}
          <circle cx="40.4" cy="17.2" r="4.8" className={emeraldClass} />
          <path
            d="M 38.7 15.6 L 37.1 17.2 L 38.7 18.8 M 42.1 15.6 L 43.7 17.2 L 42.1 18.8"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Sculpted Superscript "2" */}
          <path
            d="M 41.2 12.8 C 43.2 10.6 46.6 9.8 49.8 10.6 C 53.6 11.6 55.6 14.3 55.2 17.8 C 54.8 21.2 52.1 23.3 47.3 25.4 L 44.3 26.8 L 53.3 26.8 L 54.2 24.4 L 56.1 24.4 L 55.4 30.8 L 38.4 30.8 L 38.4 28.4 C 41.6 25.4 45.4 23.1 47.6 21.2 C 49.5 19.6 50.2 18.1 50.2 16.5 C 50.2 14.4 48.6 13.1 46.4 13.1 C 45.1 13.1 44 13.5 43.1 14.3 L 41.2 12.8 Z"
            className={exponentClass}
          />
        </g>
      </svg>
    </span>
  );
}
