type BrandLogoProps = {
  textClassName?: string;
};

const BrandLogo = ({ textClassName = "" }: BrandLogoProps) => (
  <>
    <img
      src="/favicon.svg"
      alt=""
      aria-hidden="true"
      className="w-10 h-10 rounded-xl shadow-lg transition-transform group-hover:scale-105"
    />
    <span className={textClassName}>
      <span className="font-display font-bold text-foreground text-lg tracking-tight">
        QuantumByte
      </span>
      <span className="font-display font-light text-muted-foreground text-lg tracking-tight ml-1">
        Innovations
      </span>
    </span>
  </>
);

export default BrandLogo;
