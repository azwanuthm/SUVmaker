import { PARAM_LIMITS } from '../config/limits.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Ensures all parameters stay inside geometrically safe bounds so
 * multi-section lofting and wheel arches never self-intersect.
 */
export function sanitizeParams(raw) {
  const p = { ...raw };

  // Clamp numeric fields to configured limits
  for (const [key, lim] of Object.entries(PARAM_LIMITS)) {
    if (typeof p[key] === 'number' && !Number.isNaN(p[key])) {
      p[key] = clamp(p[key], lim.min, lim.max);
    }
  }

  // Ensure wheel arch diameter does not exceed wheelbase clearance
  const wb = p.L * p.wheelbaseRatio;
  const maxWheelD = Math.min(880, wb * 0.34, p.H * 0.52);
  p.wheelArchDiameter = Math.min(p.wheelArchDiameter, maxWheelD);

  // Ensure wheel arch depth never crosses symmetry plane
  p.wheelArchDepth = Math.min(p.wheelArchDepth, p.W * 0.22);

  // Ensure hood + roof leave room for windshield & rear glass projection
  const maxHoodPlusRoof = 0.78;
  if (p.hoodRatio + p.roofRatio > maxHoodPlusRoof) {
    const excess = p.hoodRatio + p.roofRatio - maxHoodPlusRoof;
    p.roofRatio = Math.max(0.20, p.roofRatio - excess);
  }

  // Ensure beltline stays safely above ground clearance + wheel arch clearance
  const minBeltHeight = Math.max(p.hg + 360, p.wheelArchDiameter * 0.78);
  const minBeltRatio = minBeltHeight / p.H;
  if (p.beltlineRatio < minBeltRatio) {
    p.beltlineRatio = Math.min(0.68, minBeltRatio);
  }

  // Ensure nose height stays below beltline
  const maxNoseRatio = p.beltlineRatio - 0.04;
  if (p.noseHeightRatio > maxNoseRatio) {
    p.noseHeightRatio = Math.max(0.36, maxNoseRatio);
  }

  return p;
}
