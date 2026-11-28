import * as THREE from 'three';

/**
 * Evaluates the wheel arch height at longitudinal coordinate x (in mm, 0..L)
 * for either a Round or Trapezoid SUV arch profile.
 */
export function evaluateWheelArchHeight(x, axleX, archRadius, shape, hg) {
  const dx = Math.abs(x - axleX);
  if (dx >= archRadius) return null;

  const u = dx / archRadius; // 0 at axle center, 1 at arch rim
  const archCenterY = archRadius * 0.48 + hg * 0.25;
  const peakY = archCenterY + archRadius * 0.92;

  if (shape === 'trapezoid') {
    // Classic rugged SUV trapezoid arch (flat top + angled sides + rounded shoulders)
    const flatTopHalf = 0.44;
    if (u <= flatTopHalf) {
      return peakY;
    }
    const t = (u - flatTopHalf) / (1 - flatTopHalf);
    // Slight smooth chamfer at corner
    const smoothT = Math.pow(t, 1.35);
    return peakY - smoothT * (peakY - hg);
  }

  // Round arch (smooth semicircle)
  const h = Math.sqrt(Math.max(0, 1 - u * u));
  return Math.max(hg, archCenterY + h * archRadius * 0.92);
}

/**
 * Builds protruding SUV Fender Flare / Overfender geometry (both left & right sides,
 * front & rear axles) in millimeters.
 */
export function buildFenderFlares(p, bodyProfileFn) {
  if (p.fenderFlareWidth <= 1) return [];

  const wb = p.L * p.wheelbaseRatio;
  const frontOverhang = (p.L - wb) * p.frontOverhangShare;
  const axles = [frontOverhang, frontOverhang + wb];
  const archR = p.wheelArchDiameter / 2;
  const flareW = p.fenderFlareWidth;
  const flareThick = p.fenderFlareThickness;
  const segments = 24;
  const geometries = [];

  for (const axleX of axles) {
    for (const side of [1, -1]) {
      const positions = [];
      const indices = [];

      for (let i = 0; i <= segments; i++) {
        const t = i / segments; // 0..1 across arch from front to back
        const angle = Math.PI * (1 - t); // PI -> 0
        const u = Math.cos(angle); // -1 -> +1
        const localX = axleX + u * (archR + 6);
        const worldX = localX - p.L / 2;

        // Inner arch edge height
        const innerY =
          evaluateWheelArchHeight(localX, axleX, archR + 8, p.wheelArchShape, p.hg) ?? p.hg;
        const outerY = innerY + flareThick * (0.45 + 0.55 * Math.sin(angle));

        // Match body side width at this station
        const prof = bodyProfileFn(localX);
        const baseZ = prof.halfWidthAt(innerY);
        const outerZ = baseZ + flareW;

        // 4 points around the cross-section of the flare strip
        const pts = [
          [worldX, innerY, side * (baseZ - 18)],
          [worldX, innerY, side * outerZ],
          [worldX, outerY, side * (outerZ - flareW * 0.25)],
          [worldX, outerY, side * (baseZ - 14)],
        ];

        for (const pt of pts) {
          positions.push(pt[0], pt[1], pt[2]);
        }
      }

      for (let i = 0; i < segments; i++) {
        const a = i * 4;
        const b = (i + 1) * 4;
        for (let k = 0; k < 4; k++) {
          const kNext = (k + 1) % 4;
          if (side === 1) {
            indices.push(a + k, b + k, b + kNext);
            indices.push(a + k, b + kNext, a + kNext);
          } else {
            indices.push(a + k, b + kNext, b + k);
            indices.push(a + k, a + kNext, b + kNext);
          }
        }
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setIndex(indices);
      geom.computeVertexNormals();
      geometries.push(geom);
    }
  }

  return geometries;
}
