export interface CurvePoint {
  x: number; // 0..255
  y: number; // 0..255
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface ChannelCurves {
  r: CurvePoint[];
  g: CurvePoint[];
  b: CurvePoint[];
}

/**
 * Generates a 256-entry 1D lookup table (0..255) using monotone cubic Hermite interpolation
 * (Fritsch-Carlson) so Curves never overshoot or invert between control points.
 */
export function buildCurveLUT(rawPoints: CurvePoint[]): Uint8Array {
  const pts = [...rawPoints]
    .map((p) => ({
      x: Math.max(0, Math.min(255, p.x)),
      y: Math.max(0, Math.min(255, p.y)),
    }))
    .sort((a, b) => a.x - b.x);

  // Deduplicate identical x values (keep last)
  const unique: CurvePoint[] = [];
  for (const p of pts) {
    if (unique.length > 0 && Math.abs(unique[unique.length - 1].x - p.x) < 1e-4) {
      unique[unique.length - 1] = p;
    } else {
      unique.push(p);
    }
  }

  if (unique.length === 0 || unique[0].x > 0) {
    unique.unshift({ x: 0, y: 0 });
  }
  if (unique[unique.length - 1].x < 255) {
    unique.push({ x: 255, y: 255 });
  }

  const n = unique.length;
  const lut = new Uint8Array(256);

  if (n === 2) {
    const [p0, p1] = unique;
    for (let x = 0; x < 256; x++) {
      const t = (x - p0.x) / Math.max(1e-6, p1.x - p0.x);
      lut[x] = Math.round(Math.max(0, Math.min(255, p0.y + t * (p1.y - p0.y))));
    }
    return lut;
  }

  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dxi = unique[i + 1].x - unique[i].x;
    const dyi = unique[i + 1].y - unique[i].y;
    dx.push(dxi);
    dy.push(dyi);
    slopes.push(dyi / dxi);
  }

  const tangents = new Array<number>(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) * 0.5;
    }
  }

  // Fritsch-Carlson monotonicity clamp
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(slopes[i]) < 1e-6) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const alpha = tangents[i] / slopes[i];
      const beta = tangents[i + 1] / slopes[i];
      const mag = Math.hypot(alpha, beta);
      if (mag > 3) {
        const tau = 3 / mag;
        tangents[i] = tau * alpha * slopes[i];
        tangents[i + 1] = tau * beta * slopes[i];
      }
    }
  }

  for (let x = 0; x < 256; x++) {
    let seg = 0;
    while (seg < n - 2 && x > unique[seg + 1].x) {
      seg++;
    }
    const p0 = unique[seg];
    const p1 = unique[seg + 1];
    // Preserve exact linear identity on anchored neutral segments (e.g. highlight anchors)
    if (p0.x === p0.y && p1.x === p1.y) {
      lut[x] = x;
      continue;
    }
    const h = dx[seg];
    const t = (x - p0.x) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;

    const val =
      h00 * p0.y +
      h10 * h * tangents[seg] +
      h01 * p1.y +
      h11 * h * tangents[seg + 1];

    lut[x] = Math.round(Math.max(0, Math.min(255, val)));
  }

  return lut;
}

/**
 * Builds calibrated 3-channel Curves from a sunlit render sample and target swatch RGB.
 * Automatically inserts linear highlight anchors for dark organic materials (e.g. dark wood)
 * so Blue never bows upward into specular varnish highlights.
 */
export function buildColorMatchCurves(
  sampled: RGB,
  target: RGB,
  options?: { darkOrganicAnchor?: boolean }
): ChannelCurves {
  const darkAnchor =
    options?.darkOrganicAnchor ??
    (sampled.r < 90 && sampled.g < 90 && sampled.b < 90);

  const makeChannel = (sVal: number, tVal: number, anchorAt?: number): CurvePoint[] => {
    const pts: CurvePoint[] = [
      { x: 0, y: 0 },
      { x: Math.round(sVal), y: Math.round(tVal) },
    ];
    if (anchorAt !== undefined && anchorAt > Math.round(sVal) + 12) {
      pts.push({ x: anchorAt, y: anchorAt });
    }
    pts.push({ x: 255, y: 255 });
    return pts;
  };

  return {
    r: makeChannel(sampled.r, target.r, darkAnchor ? 128 : undefined),
    g: makeChannel(sampled.g, target.g, darkAnchor ? 128 : undefined),
    b: makeChannel(sampled.b, target.b, darkAnchor ? 90 : undefined),
  };
}
