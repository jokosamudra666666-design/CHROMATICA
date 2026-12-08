import React, { useId } from 'react';

interface ChromaticaLogoProps {
  className?: string;
}

export const ChromaticaLogo: React.FC<ChromaticaLogoProps> = ({ className = 'w-8 h-8 shrink-0' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-b1`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id={`${uid}-b2`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
        <linearGradient id={`${uid}-b3`} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient id={`${uid}-b4`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id={`${uid}-b5`} x1="100%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id={`${uid}-b6`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <radialGradient id={`${uid}-hex`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#E0F7FF" />
          <stop offset="100%" stopColor="#D0BCFF" />
        </radialGradient>
        <clipPath id={`${uid}-iris`}>
          <path
            d="M60,8 A52,52 0 1,1 59.99,8 Z M60,36 L79.5,47.5 L79.5,72.5 L60,84 L40.5,72.5 L40.5,47.5 Z"
            clipRule="evenodd"
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-iris)`}>
        <path d="M60,60 L22,12 A54,54 0 0,1 78,8 L68,42 Z" fill={`url(#${uid}-b1)`} />
        <path d="M60,60 L78,8 A54,54 0 0,1 112,48 L76,52 Z" fill={`url(#${uid}-b2)`} />
        <path d="M60,60 L112,48 A54,54 0 0,1 96,102 L72,72 Z" fill={`url(#${uid}-b3)`} />
        <path d="M60,60 L96,102 A54,54 0 0,1 42,112 L52,76 Z" fill={`url(#${uid}-b4)`} />
        <path d="M60,60 L42,112 A54,54 0 0,1 8,72 L44,68 Z" fill={`url(#${uid}-b5)`} />
        <path d="M60,60 L8,72 A54,54 0 0,1 22,12 L48,46 Z" fill={`url(#${uid}-b6)`} />
        <path d="M35,14 Q64,34 78,52" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        <path d="M88,16 Q82,48 76,66" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        <path d="M108,62 Q82,76 62,80" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        <path d="M84,106 Q56,86 42,68" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        <path d="M32,104 Q38,72 44,54" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
        <path d="M12,58 Q38,44 58,40" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
      </g>
      <polygon
        points="60,39 78,49.5 78,70.5 60,81 42,70.5 42,49.5"
        fill={`url(#${uid}-hex)`}
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};
