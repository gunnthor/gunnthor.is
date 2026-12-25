import { DotPlay } from "@/components/DotPlay";
import { KM2_PER_DOT, MAP_HEIGHT, MAP_WIDTH, graticule, outlinePath } from "@/lib/dot-map";
import { buildShapes } from "@/lib/dot-shapes";

/**
 * Iceland as a dot grid. Each row of dots starts packed to the left, a count
 * of the land at that latitude, then slides out to where that land actually
 * is. Server-rendered SVG with a CSS animation; the resting state is the map,
 * so reduced motion, print and no-CSS-animation all show the finished shape.
 * After that, DotPlay lets visitors pull the dots around and rearrange them.
 */
export function HeroMap() {
  const grid = graticule();

  return (
    <DotPlay width={MAP_WIDTH} height={MAP_HEIGHT} dots={buildShapes()} km2PerDot={KM2_PER_DOT}>
      <g className="hm-grid">
        <rect x={grid.left} y={grid.top} width={grid.right - grid.left} height={grid.bottom - grid.top} />
        {grid.lats.map(({ lat, y }) => (
          <g key={lat}>
            <path d={`M${grid.left - 4} ${y}h4M${grid.right} ${y}h4`} />
            <text x={grid.left - 6} y={y + 2.5} textAnchor="end">{lat}°</text>
          </g>
        ))}
        {grid.lons.map(({ lon, x }) => (
          <g key={lon}>
            <path d={`M${x} ${grid.bottom}v4`} />
            <text x={x} y={grid.bottom + 13} textAnchor="middle">{Math.abs(lon)}°W</text>
          </g>
        ))}
      </g>
      <path className="hm-coast" d={outlinePath()} />
    </DotPlay>
  );
}
