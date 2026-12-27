import Link from "next/link";
import Image from "next/image";

type BrandLogoProps = {
  compact?: boolean;
};

export default function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="QuantumByte Innovations home"
      className="brand-logo"
    >
      <Image src="/favicon.svg" alt="" aria-hidden="true" width={40} height={40} />
      {!compact && (
        <span className="brand-wordmark">
          <strong>QuantumByte</strong>
          <span>Innovations</span>
        </span>
      )}
    </Link>
  );
}
