import Image from "next/image";

type BrandLogoProps = {
  size?: number;
  alt?: string;
  priority?: boolean;
  className?: string;
};

/** Renders the official Santhana Siri circular logo while preserving its natural 1:1 proportions. */
export function BrandLogo({
  size = 44,
  alt = "Santhana Siri",
  priority = false,
  className = "",
}: BrandLogoProps) {
  return (
    <Image
      src="/branding/santhana-logo.png"
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      unoptimized
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
