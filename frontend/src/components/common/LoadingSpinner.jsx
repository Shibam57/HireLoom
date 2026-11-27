import React from "react";

const SIZES = {
  sm: { box: 16, stroke: 2.5 },
  md: { box: 32, stroke: 3 },
  lg: { box: 48, stroke: 4 },
};

/**
 * Gradient ring spinner — an SVG arc (not a hard 90° border-spin) so the
 * motion reads as smooth rotation rather than a mechanical tick.
 */
const Ring = ({ size = "md", className = "" }) => {
  const { box, stroke } = SIZES[size] || SIZES.md;
  const r = (box - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <svg
      width={box}
      height={box}
      viewBox={`0 0 ${box} ${box}`}
      className={`animate-spin ${className}`}
      style={{ animationDuration: "0.9s" }}
    >
      <defs>
        <linearGradient id="spinnerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0" />
          <stop offset="60%" stopColor="#2563eb" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="1" />
        </linearGradient>
      </defs>
      <circle
        cx={box / 2}
        cy={box / 2}
        r={r}
        fill="none"
        stroke="#dbeafe"
        strokeWidth={stroke}
      />
      <circle
        cx={box / 2}
        cy={box / 2}
        r={r}
        fill="none"
        stroke="url(#spinnerGradient)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * 0.25}
      />
    </svg>
  );
};

const LoadingSpinner = ({ fullScreen, size = "md", label = "Loading..." }) => {
  if (fullScreen) {
    return (
      <div className="anim-scale-in fixed inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm z-50">
        <div className="text-center">
          <Ring size="lg" className="mx-auto mb-4" />
          <p className="text-gray-500 text-sm anim-soft-pulse">{label}</p>
        </div>
      </div>
    );
  }

  return <Ring size={size} />;
};

export default LoadingSpinner;
