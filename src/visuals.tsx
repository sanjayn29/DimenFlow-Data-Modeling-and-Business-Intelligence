import { useId } from "react";
export function Diagram({ kind = 0 }: { kind?: number }) {
  const id = useId().replace(/:/g, "");
  const colors = ["#8054ea", "#278bc5", "#16a385", "#b2772c"];
  const c = colors[kind % 4];
  const box = (x: number, y: number, width = 49, height = 37) => (
    <g key={x + "-" + y}>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="4"
        fill="white"
        stroke={c}
        strokeWidth="1.4"
      />
      <path d={`M${x + 1} ${y + 9}h${width - 2}`} stroke={c} />
      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height="8"
        rx="2"
        fill={c}
        opacity=".3"
      />
      {[0, 1, 2].map((i) => (
        <g key={i} fill={c} opacity=".52">
          <rect x={x + 5} y={y + 14 + i * 7} width="4" height="2" />
          <rect
            x={x + 13}
            y={y + 14 + i * 7}
            width={width - 20 - i * 3}
            height="2"
          />
        </g>
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 280 104" className="miniart" aria-hidden="true">
      <defs>
        <pattern id={id} width="11" height="11" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".7" fill={c} opacity=".28" />
        </pattern>
      </defs>
      <rect width="280" height="104" fill={`url(#${id})`} />
      {kind % 3 === 0 ? (
        <>
          <path
            d="M78 28H99V52H122M78 78H99V52M160 52H182V28H204M182 52V78H204"
            fill="none"
            stroke={c}
            strokeDasharray="3 2"
          />
          {box(39, 12, 42, 33)}
          {box(39, 62, 42, 33)}
          {box(199, 12, 42, 33)}
          {box(199, 62, 42, 33)}
          {box(113, 31, 55, 43)}
        </>
      ) : kind % 3 === 1 ? (
        <>
          {[28, 18, 8].map((y, i) => (
            <g key={y} transform={`translate(${i * 7},0)`}>
              {box(81, y + 8, 99, 58)}
            </g>
          ))}
        </>
      ) : (
        <>
          <path
            d="M91 34H129V55H165M91 78H129V55"
            fill="none"
            stroke={c}
            strokeDasharray="4 3"
          />
          {box(49, 13)}
          {box(49, 63)}
          {box(161, 32, 68, 43)}
        </>
      )}
    </svg>
  );
}
export function HeroArt() {
  return (
    <svg className="heroart" viewBox="0 0 390 240" aria-hidden="true">
      <defs>
        <linearGradient id="top" x2="1" y2="1">
          <stop stopColor="#e1caff" />
          <stop offset="1" stopColor="#9970f7" />
        </linearGradient>
        <linearGradient id="side">
          <stop stopColor="#9763f5" />
          <stop offset="1" stopColor="#5835af" />
        </linearGradient>
        <pattern id="grid" width="42" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M0 0L42 24M42 0L0 24"
            stroke="#b69bff"
            opacity=".12"
            strokeWidth=".7"
          />
        </pattern>
      </defs>
      <rect width="390" height="240" fill="url(#grid)" />
      {[
        [84, 155, 0],
        [294, 90, 0],
        [204, 198, 0],
        [178, 133, 1],
      ].map(([x, y, b], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${b ? 1 : 0.42})`}>
          {[0, -17, -34].map((h, j) => (
            <g key={h} transform={`translate(0,${h})`}>
              <path
                d="M-68 0L0 -36L68 0L0 37Z"
                fill="url(#top)"
                stroke="#d3b7ff"
              />
              <path
                d="M-68 0L0 37V50L-68 13Z"
                fill="url(#side)"
                stroke="#b78bff"
              />
              <path d="M0 37L68 0V13L0 50Z" fill="#7046ba" stroke="#bd96ff" />
              {j === 2 && (
                <g fill="none" stroke="#7c52c9" strokeWidth="2">
                  <path d="M-25 -4L-2 -16L25 -2L1 11Z M-25 2L1 17L25 4 M-25 9L1 23L25 10" />
                </g>
              )}
            </g>
          ))}
        </g>
      ))}
      <g fill="none" stroke="#c1a6ff" strokeDasharray="4 4">
        <path d="M81 133L45 112L117 71L155 92M218 96L253 75L292 97M206 173L235 157L210 142" />
      </g>
    </svg>
  );
}
export function Cube({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 200 134"
      width="180"
      role="img"
      aria-label="Retail cube with time, location and product axes"
    >
      {[0, 1, 2].map((z) =>
        [2, 1, 0].map((y) =>
          [0, 1, 2].map((x) => (
            <g
              key={x + "-" + y + "-" + z}
              transform={`translate(${84 + x * 13 - y * 13},${82 - z * 14 + (x + y) * 7})`}
              opacity={active && x !== 1 ? 0.28 : 1}
              stroke="white"
              strokeWidth=".8"
            >
              <path fill="#c4abfc" d="M0 -14L13 -7L0 0L-13 -7Z" />
              <path fill="#9574d7" d="M-13 -7L0 0V14L-13 7Z" />
              <path fill="#7051aa" d="M0 0L13 -7V7L0 14Z" />
            </g>
          )),
        ),
      )}
      <g fill="currentColor" fontSize="10">
        <text x="8" y="105">
          Product
        </text>
        <text x="115" y="116">
          Location
        </text>
        <text x="131" y="68">
          Time
        </text>
      </g>
    </svg>
  );
}
