import React from 'react';

interface BGymLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const BGMY_LOGO_SRC = '/assets/aistudio/Screenshot_2026-12-24_at_12.21.12_PM_7fc34ed1.png';

export const BGymLogo: React.FC<BGymLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const heightClass =
    size === 'sm' ? 'h-5' : size === 'lg' ? 'h-9' : 'h-6';
  const paddingClass =
    size === 'sm' ? 'px-2 py-1 rounded-md' : size === 'lg' ? 'px-3.5 py-2 rounded-xl' : 'px-2.5 py-1.5 rounded-lg';

  return (
    <div
      className={`inline-flex items-center shrink-0 select-none bg-white border border-slate-200/80 shadow-sm ${paddingClass} ${className}`}
    >
      <img
        src={BGMY_LOGO_SRC}
        alt="bgymy"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto object-contain ${
          showWordmark ? '' : 'max-w-[36px] object-left object-cover'
        }`}
      />
    </div>
  );
};
