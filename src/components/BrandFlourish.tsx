import React from 'react';

interface BrandFlourishProps {
  className?: string;
  align?: 'left' | 'center';
}

/**
 * Lightweight decorative woodworking dovetail & plane-shaving SVG flourish
 * matched to BenchTag Studio's warm stone and amber palette.
 */
export const BrandFlourish: React.FC<BrandFlourishProps> = ({
  className = '',
  align = 'left',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 ${align === 'center' ? 'justify-center' : 'justify-start'} ${className}`}
    >
      {align === 'center' && <span className="h-px w-10 bg-stone-300" />}
      <svg
        width="36"
        height="14"
        viewBox="0 0 36 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M1 7H9L12 2.5L15 11.5L18 4.5L21 11.5L24 2.5L27 7H35"
          stroke="#B45309"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="7" r="1.5" fill="#1C1917" />
      </svg>
      <span className="h-px w-12 bg-stone-300" />
    </div>
  );
};

export const HairlineDivider: React.FC<{ label?: string; className?: string }> = ({
  label,
  className = '',
}) => {
  return (
    <div
      aria-hidden={!label}
      className={`flex items-center gap-4 ${className}`}
    >
      <div className="h-px flex-1 bg-stone-200" />
      {label ? (
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <svg
            width="14"
            height="10"
            viewBox="0 0 14 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M1 5L4.5 1.5L7 8.5L9.5 1.5L13 5"
              stroke="#B45309"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {label}
        </span>
      ) : (
        <svg
          width="22"
          height="10"
          viewBox="0 0 22 10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M1 5H6L8.5 1.5L11 8.5L13.5 1.5L16 5H21"
            stroke="#D6D3D1"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <div className="h-px flex-1 bg-stone-200" />
    </div>
  );
};
