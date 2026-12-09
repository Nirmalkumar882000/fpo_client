import React from 'react';

export const GiBadge = ({ size = 'sm', className = '' }) => {
  const isLg = size === 'lg';
  const sealSize = isLg ? 'w-7 h-7' : 'w-5 h-5';
  const textSize = isLg ? 'text-xs' : 'text-[10px]';

  return (
    <span
      title="Geographical Indication (GI) Certified Authentic Origin"
      className={`inline-flex items-center space-x-1.5 bg-gradient-to-r from-amber-50 via-white to-amber-50 border border-amber-400/90 rounded-full pl-1 pr-2.5 py-0.5 shadow-sm ${className}`}
    >
      <svg className={`${sealSize} flex-shrink-0 drop-shadow-sm`} viewBox="0 0 32 32" fill="none">
        {/* Starburst outer seal */}
        <path
          d="M16 1.5L19.1 4.4L23.3 3.7L24.5 7.7L28.5 8.9L27.8 13.1L30.7 16.2L27.8 19.3L28.5 23.5L24.5 24.7L23.3 28.7L19.1 28L16 30.9L12.9 28L8.7 28.7L7.5 24.7L3.5 23.5L4.2 19.3L1.3 16.2L4.2 13.1L3.5 8.9L7.5 7.7L8.7 3.7L12.9 4.4L16 1.5Z"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth="1.2"
        />
        {/* Inner emerald ring */}
        <circle cx="16" cy="16.2" r="9.5" fill="#FFFBEB" stroke="#047857" strokeWidth="1.4" />
        {/* GI monogram */}
        <text
          x="16"
          y="18.8"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="900"
          fill="#92400E"
          fontFamily="sans-serif"
          letterSpacing="-0.5"
        >
          GI
        </text>
      </svg>
      <span className={`${textSize} font-extrabold text-amber-900 tracking-tight whitespace-nowrap`}>
        GI Certified
      </span>
    </span>
  );
};
