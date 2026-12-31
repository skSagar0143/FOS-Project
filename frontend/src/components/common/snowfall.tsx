import type { CSSProperties } from "react";

const FLAKE_COUNT = 42;

type SnowStyle = CSSProperties & {
  "--snow-left": string;
  "--snow-size": string;
  "--snow-duration": string;
  "--snow-delay": string;
  "--snow-drift": string;
  "--snow-opacity": string;
};

const flakes = Array.from({ length: FLAKE_COUNT }, (_, index) => {
  // Deterministic values keep the server and browser renders identical.
  const seed = index + 1;
  const style: SnowStyle = {
    "--snow-left": `${(seed * 37.7) % 100}%`,
    "--snow-size": `${2 + ((seed * 13) % 4)}px`,
    "--snow-duration": `${11 + ((seed * 17) % 13)}s`,
    "--snow-delay": `-${(seed * 2.3) % 19}s`,
    "--snow-drift": `${((seed * 29) % 81) - 40}px`,
    "--snow-opacity": `${0.22 + ((seed * 7) % 35) / 100}`,
  };

  return <span key={seed} className="snowfall__flake" style={style} />;
});

export function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {flakes}
    </div>
  );
}
