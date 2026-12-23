import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  siteName?: string;
  size?: "sm" | "md";
  priority?: boolean;
  className?: string;
}

/**
 * Official BartaWaayaha wordmark logo with dark-mode contrast backing.
 */
export function BrandLogo({
  siteName = "BartaWaayaha",
  size = "sm",
  priority = false,
  className,
}: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm transition-opacity dark:bg-white dark:px-2 dark:py-0.5",
        className
      )}
    >
      <Image
        src="/logo.png"
        alt={siteName}
        width={1024}
        height={341}
        priority={priority}
        className={cn(
          "w-auto object-contain",
          size === "md" ? "h-10 sm:h-11" : "h-7 sm:h-8"
        )}
      />
    </span>
  );
}
