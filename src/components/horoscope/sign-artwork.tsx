import { zodiacSigns } from "@/src/constants/signs";

export function SignArtwork({ slug, alt }: { slug: string; alt: string }) {
  const index = Math.max(
    0,
    zodiacSigns.findIndex((item) => item.slug === slug),
  );
  const points = Array.from({ length: 9 }, (_, point) => {
    const angle = ((point * 137.5 + index * 23) * Math.PI) / 180;
    const radius = 48 + ((point * 17 + index * 11) % 104);
    return {
      x: 300 + Math.cos(angle) * radius,
      y: 170 + Math.sin(angle) * radius * 0.74,
    };
  });

  return (
    <figure
      role="img"
      aria-label={alt}
      className="relative isolate mx-auto mt-6 aspect-[16/9] w-full max-w-4xl overflow-hidden rounded-3xl border border-primary/10 bg-secondary/40 text-primary"
    >
      <div className="hero-gradient absolute inset-0 opacity-10" />
      <svg
        viewBox="0 0 600 340"
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <circle cx="300" cy="170" r="128" fill="currentColor" opacity=".04" />
        <circle
          cx="300"
          cy="170"
          r="110"
          fill="none"
          stroke="currentColor"
          opacity=".15"
        />
        <circle
          cx="300"
          cy="170"
          r="82"
          fill="none"
          stroke="currentColor"
          opacity=".1"
        />
        {points.slice(0, -1).map((point, pointIndex) => {
          const next = points[pointIndex + 1];
          return (
            <line
              key={`line-${pointIndex}`}
              x1={point.x}
              y1={point.y}
              x2={next.x}
              y2={next.y}
              stroke="currentColor"
              strokeWidth="1.5"
              opacity=".42"
            />
          );
        })}
        {points.map((point, pointIndex) => (
          <circle
            key={`star-${pointIndex}`}
            cx={point.x}
            cy={point.y}
            r={pointIndex % 3 === 0 ? 4 : 2.5}
            fill="currentColor"
          />
        ))}
        <text
          x="300"
          y="198"
          textAnchor="middle"
          fontSize="96"
          fontFamily="serif"
          fill="currentColor"
          opacity=".9"
        >
          {zodiacSigns[index].symbol}
        </text>
      </svg>
      <span className="sr-only">{alt}</span>
    </figure>
  );
}
