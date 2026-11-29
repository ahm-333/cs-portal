import Image from "next/image";

export interface BrandLogoProps {
  /** Pixel size preset for the A² emblem container */
  size?: "sm" | "md" | "lg";
  /** Force the dark obsidian/gold emblem (e.g. on always-dark jewel surfaces) */
  forceDark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "w-8 h-8 md:w-9 md:h-9", px: "36px" },
  md: { box: "w-9 h-9 md:w-10 md:h-10", px: "40px" },
  lg: { box: "w-10 h-10 md:w-11 md:h-11", px: "44px" },
} as const;

/**
 * Dual-mode A² Brand Emblem — renders logo-light.jpg in Light Mode and
 * logo-dark.jpg in Dark Mode using pure CSS visibility (zero hydration flash,
 * works identically in Server and Client components).
 */
export function BrandLogo({
  size = "md",
  forceDark = false,
  className = "",
}: BrandLogoProps) {
  const { box, px } = SIZE_MAP[size];

  return (
    <span
      className={`relative inline-flex ${box} rounded-xl overflow-hidden shrink-0 transition-transform duration-200 group-hover:scale-105 ${
        forceDark
          ? "ring-[1.5px] ring-[#d8b07a]/50 shadow-[0_4px_14px_rgba(0,0,0,0.4)] bg-[#0b1019]"
          : "ring-[1.5px] ring-[#17305a]/22 shadow-[0_3px_12px_rgba(18,38,72,0.14)] bg-[#f7f3ea] dark:ring-[#d8b07a]/45 dark:shadow-[0_4px_14px_rgba(0,0,0,0.45)] dark:bg-[#0b1019]"
      } ${className}`}
    >
      {forceDark ? (
        <Image
          src="/images/logo-dark.jpg"
          alt="A² — A تربيع"
          fill
          sizes={px}
          className="object-cover scale-[1.06]"
          priority
        />
      ) : (
        <>
          <Image
            src="/images/logo-light.jpg"
            alt="A² — A تربيع"
            fill
            sizes={px}
            className="object-cover scale-[1.06] dark:hidden"
            priority
          />
          <Image
            src="/images/logo-dark.jpg"
            alt="A² — A تربيع"
            fill
            sizes={px}
            className="hidden object-cover scale-[1.06] dark:block"
            priority
          />
        </>
      )}
    </span>
  );
}
