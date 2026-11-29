"use client";

export interface BrandNameProps {
  className?: string;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
  /** Kept for backward compatibility; BrandName now always renders the clean A² serif wordmark */
  compact?: boolean;
}

/**
 * Bespoke vector-drawn A² editorial serif wordmark.
 * Renders identically on every OS & DPI with zero webfont download or FOUT.
 */
function A2WordmarkSvg({
  heightClass,
  inverted,
}: {
  heightClass: string;
  inverted: boolean;
}) {
  const letterFill = inverted
    ? "fill-[#ffffff]"
    : "fill-[#14294d] dark:fill-[#f6f1e6]";
  const expFill = inverted
    ? "fill-[#eed2a4]"
    : "fill-[#c85c2d] dark:fill-[#e0b87a]";

  return (
    <svg
      viewBox="0 0 58 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${heightClass} w-auto shrink-0 overflow-visible`}
      aria-label="A²"
    >
      {/* Sculpted high-contrast editorial serif "A" */}
      <path
        d="M 15.2 4.2 L 19.1 4.2 L 31.3 30.8 L 34.4 31.3 L 34.4 33 L 22.1 33 L 22.1 31.3 L 25.3 30.8 L 22.2 23.6 L 10.7 23.6 L 7.6 30.8 L 10.9 31.3 L 10.9 33 L 1.8 33 L 1.8 31.3 L 4.8 30.8 L 15.2 4.2 Z M 15.9 10.2 L 11.7 20.9 L 21.1 20.9 L 15.9 10.2 Z"
        className={letterFill}
      />

      {/* Sculpted calligraphic serif superscript "2" */}
      <path
        d="M 35.4 6.2 C 37.3 3.4 40.9 2 44.8 2.4 C 49.4 2.9 52.3 5.7 51.9 9.5 C 51.6 13.1 48.7 15.3 43.3 17.6 L 39.8 19.1 L 49.6 19.1 L 50.6 16.5 L 52.7 16.5 L 51.9 22.6 L 34.1 22.6 L 34.1 20.3 C 37.5 17.2 41.4 14.9 43.8 13 C 45.8 11.4 46.7 9.9 46.7 8.3 C 46.7 6.1 45 4.8 42.5 4.8 C 40.4 4.8 38.6 5.9 37.6 7.5 L 35.4 6.2 Z"
        className={expFill}
      />
    </svg>
  );
}

export function BrandName({
  className = "",
  inverted = false,
  size = "md",
}: BrandNameProps) {
  const svgHeightClass =
    size === "sm"
      ? "h-[19px] sm:h-[21px]"
      : size === "lg"
        ? "h-[26px] sm:h-[30px]"
        : "h-[21px] sm:h-[23px]";

  return (
    <span
      dir="ltr"
      className={`select-none whitespace-nowrap shrink-0 inline-flex items-center leading-none ${className}`}
    >
      <A2WordmarkSvg heightClass={svgHeightClass} inverted={inverted} />
    </span>
  );
}

export interface FounderSignatureProps {
  className?: string;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Original cursive signature wordmark ("Eng. Ahmed Amir") in Dancing Script.
 */
export function FounderSignature({
  className = "",
  inverted = false,
  size = "sm",
}: FounderSignatureProps) {
  const sizeClass =
    size === "sm"
      ? "text-[16px] sm:text-[17.5px]"
      : size === "lg"
        ? "text-[22px] sm:text-[25px]"
        : "text-[18px] sm:text-[20px]";

  return (
    <span
      dir="ltr"
      className={`font-signature font-bold select-none whitespace-nowrap shrink-0 inline-flex items-baseline gap-1.5 leading-none ${sizeClass} ${className}`}
    >
      <span
        className="whitespace-nowrap"
        style={{
          color: inverted ? "#f0b98e" : "var(--accent-warm)",
        }}
      >
        Eng.
      </span>
      <span
        className="whitespace-nowrap"
        style={{
          color: inverted ? "#ffffff" : "var(--text-primary)",
        }}
      >
        Ahmed Amir
      </span>
    </span>
  );
}
