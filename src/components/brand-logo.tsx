import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  siteName?: string;
  size?: "sidebar" | "sm" | "md";
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sidebar: "h-5",
  sm: "h-[22px] sm:h-7",
  md: "h-8 sm:h-9",
};

/**
 * Official BartaWaayaha wordmark logo on a transparent background.
 */
export function BrandLogo({
  siteName = "BartaWaayaha",
  size = "sm",
  priority = false,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn("inline-flex shrink-0 items-center transition-opacity", className)}>
      <Image
        src="/logo.png"
        alt={siteName}
        width={809}
        height={106}
        priority={priority}
        className={cn(
          "w-auto max-w-full object-contain dark:drop-shadow-[0_0_2px_rgba(255,255,255,0.6)]",
          SIZE_CLASSES[size]
        )}
      />
    </span>
  );
}
