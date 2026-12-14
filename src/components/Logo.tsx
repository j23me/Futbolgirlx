export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src="/futfex-logo.png"
      width={Math.round(size * (1448 / 1086))}
      height={size}
      className={`object-contain ${className}`}
      alt=""
      draggable={false}
    />
  );
}

export function Logo({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
    </div>
  );
}
