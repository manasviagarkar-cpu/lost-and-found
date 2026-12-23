interface BrandMarkProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ tone = 'dark', size = 'md' }: BrandMarkProps) {
  const isLight = tone === 'light';
  const sizeClass =
    size === 'lg'
      ? 'text-[26px] leading-[1.02]'
      : size === 'sm'
      ? 'text-[15px] leading-[1.05]'
      : 'text-[18px] leading-[1.02]';

  return (
    <span
      className={`inline-flex flex-col font-bold tracking-[-0.025em] whitespace-nowrap shrink-0 select-none ${sizeClass} ${
        isLight ? 'text-white' : 'text-[#1D2939]'
      }`}
    >
      <span>Lost &amp;</span>
      <span className={isLight ? 'text-[#FFD7CC]' : 'text-[#C4563D]'}>Found</span>
    </span>
  );
}
