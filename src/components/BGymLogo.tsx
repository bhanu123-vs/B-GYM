import React from 'react';

interface BGymLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const BGymLogo: React.FC<BGymLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-14 w-14' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${dim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#0B1017" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="12.5"
          stroke="rgba(6, 182, 212, 0.35)"
          strokeWidth="2"
        />
        {/* Letter B */}
        <path
          d="M12.5 17H25.8C30 17 32.6 19.2 32.6 23C32.6 25.6 31.1 27.6 28.7 28.5C31.7 29.3 33.6 31.7 33.6 35C33.6 39.4 30.6 42.2 26 42.2H12.5V17ZM18.5 26.5H24.4C26.2 26.5 27.3 25.5 27.3 24C27.3 22.5 26.2 21.6 24.4 21.6H18.5V26.5ZM18.5 37.6H24.9C27 37.6 28.2 36.5 28.2 34.7C28.2 32.9 27 31.8 24.9 31.8H18.5V37.6Z"
          fill="#F8FAFC"
        />
        {/* Letter G */}
        <path
          d="M46.8 26.1C45.1 23.6 42.8 22.2 39.8 22.2C35.1 22.2 32.1 25.5 32.1 30.7C32.1 35.9 35.1 39.2 40 39.2C43.3 39.2 45.9 37.5 46.9 34.5H40.2V29.8H52.8V32.4C52.8 40.5 47.6 45.1 39.9 45.1C31.7 45.1 26.1 39.2 26.1 30.7C26.1 22.1 31.7 16.3 40 16.3C45.8 16.3 50.3 19.1 52.1 23.9L46.8 26.1Z"
          fill="#06B6D4"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display-heading font-extrabold tracking-tight text-slate-50 whitespace-nowrap ${textSize}`}
        >
          B <span className="text-cyan-400">GYM</span>
        </span>
      )}
    </div>
  );
};
