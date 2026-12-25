import Image from "next/image";

export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      <Image
        src="/ncworld-brand-logo.png"
        alt="NCworld"
        width={180}
        height={48}
        priority
        className="h-10 w-auto object-contain sm:h-11"
      />
    </span>
  );
}
