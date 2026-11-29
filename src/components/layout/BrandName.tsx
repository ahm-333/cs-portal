"use client";

export interface BrandNameProps {
  className?: string;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BrandName({
  className = "",
  inverted = false,
  size = "md",
}: BrandNameProps) {
  const mainSizeClass =
    size === "sm"
      ? "text-[18px] sm:text-[20px]"
      : size === "lg"
        ? "text-[24px] sm:text-[28px]"
        : "text-[20px] sm:text-[22px]";

  const supSizeClass =
    size === "sm"
      ? "text-[11px] sm:text-[12px] -top-[0.42em]"
      : size === "lg"
        ? "text-[14px] sm:text-[16px] -top-[0.45em]"
        : "text-[12px] sm:text-[13px] -top-[0.44em]";

  const arSizeClass =
    size === "sm"
      ? "text-[11px]"
      : size === "lg"
        ? "text-[13px]"
        : "text-[11.5px]";

  return (
    <span
      className={`select-none whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 leading-none ${className}`}
    >
      <span
        dir="ltr"
        className={`font-en font-black tracking-[-0.04em] inline-flex items-baseline leading-none ${mainSizeClass}`}
      >
        <span
          style={{
            color: inverted ? "#ffffff" : "var(--text-primary)",
          }}
        >
          A
        </span>
        <sup
          className={`relative font-black ml-[1px] leading-none ${supSizeClass}`}
          style={{
            color: inverted ? "#eed2a4" : "var(--accent-warm)",
          }}
        >
          2
        </sup>
      </span>

      <span
        className={`font-extrabold tracking-tight leading-none ${arSizeClass}`}
        style={{
          color: inverted ? "rgba(246, 244, 239, 0.78)" : "var(--text-secondary)",
        }}
      >
        تربيع
      </span>
    </span>
  );
}
