import { describe, expect, it } from 'vitest';
import { buildColorMatchCurves, buildCurveLUT } from '../engine/math/curves';

describe('ArchViz Color Match Curves (Joyhome A-A3 Benchmarks)', () => {
  it('maps Main Facade sunlit midtone accurately without blowing out highlights', () => {
    const curves = buildColorMatchCurves(
      { r: 238, g: 231, b: 227 },
      { r: 233, g: 231, b: 230 }
    );
    const lutR = buildCurveLUT(curves.r);
    const lutG = buildCurveLUT(curves.g);
    const lutB = buildCurveLUT(curves.b);

    expect(lutR[238]).toBe(233);
    expect(lutG[231]).toBe(231);
    expect(lutB[227]).toBe(230);
    expect(lutR[255]).toBe(255);
  });

  it('maps Balcony sunlit face cleanly without olive shadow distortion', () => {
    const curves = buildColorMatchCurves(
      { r: 163, g: 157, b: 144 },
      { r: 145, g: 143, b: 130 }
    );
    expect(buildCurveLUT(curves.r)[163]).toBe(145);
    expect(buildCurveLUT(curves.g)[157]).toBe(143);
    expect(buildCurveLUT(curves.b)[144]).toBe(130);
  });

  it('anchors highlights linearly for dark organic wood doors (zero bluish haze)', () => {
    const curves = buildColorMatchCurves(
      { r: 61, g: 37, b: 29 },
      { r: 59, g: 40, b: 34 },
      { darkOrganicAnchor: true }
    );
    const lutB = buildCurveLUT(curves.b);
    expect(lutB[29]).toBe(34);
    // Above the [90, 90] highlight anchor, Blue stays strictly linear (no upward bow!)
    expect(lutB[90]).toBe(90);
    expect(lutB[160]).toBe(160);
    expect(lutB[220]).toBe(220);
  });
});
