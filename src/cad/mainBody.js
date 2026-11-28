import { deg2rad, lerp, smoothstep, buildMirroredLoftGeometry } from './geometryUtils.js';
import { evaluateWheelArchHeight } from './wheelArch.js';

/**
 * Evaluates the exact longitudinal side silhouette, beltline, plan-view width,
 * and cross-section profile at any X station (0 .. L) in millimeters.
 * Shared between 3D CAD lofting, styling details, and 2D SVG blueprint!
 */
export function createSUVProfileEvaluator(p) {
  const L = p.L;
  const W = p.W;
  const H = p.H;
  const hg = p.hg;
  const halfWBase = W / 2;

  const wb = L * p.wheelbaseRatio;
  const frontOverhang = (L - wb) * p.frontOverhangShare;
  const xFrontAxle = frontOverhang;
  const xRearAxle = frontOverhang + wb;
  const archR = p.wheelArchDiameter / 2;

  // Key longitudinal landmarks (0 = front bumper tip, L = rear bumper tip)
  const noseH = H * p.noseHeightRatio;
  const grilleDx = Math.max(25, (noseH - hg) / Math.tan(deg2rad(p.grilleTilt)));
  const xNoseTop = Math.min(L * 0.12, grilleDx);

  const xA_base = L * p.hoodRatio;
  const yHoodEnd = Math.min(
    H * p.beltlineRatio + 15,
    noseH + Math.max(0, xA_base - xNoseTop) * Math.tan(deg2rad(p.hoodAngle))
  );

  // Windshield horizontal projection
  const windshieldH = Math.max(220, H - yHoodEnd);
  const wsDxRaw = windshieldH / Math.tan(deg2rad(p.windshieldAngle));
  const xA_top = Math.min(L * 0.56, xA_base + wsDxRaw);

  // Roof end (D-pillar top)
  const xD_top = Math.min(L * 0.94, Math.max(xA_top + L * 0.16, xA_top + L * p.roofRatio));

  // Rear glass descent down to rear beltline
  const yBeltFront = H * p.beltlineRatio;
  const yBeltRear = Math.min(H - 180, yBeltFront + (L * 0.7) * Math.tan(deg2rad(p.beltlineRake)));
  const rearGlassH = Math.max(180, H - yBeltRear);
  const rearGlassDx = rearGlassH / Math.tan(deg2rad(p.rearGlassAngle));
  const xTailBelt = Math.min(L - 15, xD_top + rearGlassDx);

  function getBeltlineY(x) {
    const t = Math.max(0, Math.min(1, (x - xA_base) / Math.max(1, L - xA_base)));
    return lerp(yBeltFront, yBeltRear, t);
  }

  function getBottomY(x) {
    let y = hg;
    // Front approach angle cut
    const frontCutStart = Math.max(100, xFrontAxle - archR * 0.85);
    if (x < frontCutStart) {
      const dist = frontCutStart - x;
      y = Math.max(y, hg + dist * Math.tan(deg2rad(p.approachAngle)) * 0.72);
    }
    // Rear departure angle cut
    const rearCutStart = Math.min(L - 100, xRearAxle + archR * 0.85);
    if (x > rearCutStart) {
      const dist = x - rearCutStart;
      y = Math.max(y, hg + dist * Math.tan(deg2rad(p.departureAngle)) * 0.68);
    }
    return Math.min(y, noseH - 80);
  }

  function getTopY(x) {
    // Piecewise smooth silhouette from front nose -> hood -> windshield -> roof -> rear glass -> tailgate
    const blend = lerp(180, 45, p.edgeSharpness);

    let y;
    if (x <= xNoseTop) {
      const t = x / Math.max(1, xNoseTop);
      y = lerp(getBottomY(0) + 60, noseH, Math.pow(t, 0.65));
    } else if (x <= xA_base) {
      const t = (x - xNoseTop) / Math.max(1, xA_base - xNoseTop);
      // Slight gentle hood crown
      y = lerp(noseH, yHoodEnd, t) + Math.sin(t * Math.PI) * 18 * (1 - p.edgeSharpness * 0.5);
    } else if (x <= xA_top) {
      const t = (x - xA_base) / Math.max(1, xA_top - xA_base);
      y = lerp(yHoodEnd, H - p.roofCrown * 0.4, t);
    } else if (x <= xD_top) {
      const t = (x - xA_top) / Math.max(1, xD_top - xA_top);
      // Roof crown arch
      const crown = Math.sin(t * Math.PI) * p.roofCrown;
      const rearDrop = p.rearGlassAngle < 42 ? t * t * 55 : t * 12;
      y = H - p.roofCrown * 0.4 + crown - rearDrop;
    } else if (x <= xTailBelt) {
      const t = (x - xD_top) / Math.max(1, xTailBelt - xD_top);
      const yD = H - p.roofCrown * 0.4 - (p.rearGlassAngle < 42 ? 55 : 12);
      y = lerp(yD, yBeltRear, Math.pow(t, 0.92));
    } else {
      const t = (x - xTailBelt) / Math.max(1, L - xTailBelt);
      y = lerp(yBeltRear, getBottomY(L) + 120, Math.pow(t, 1.8));
    }

    // Smooth transitions around A-base, A-top, D-top
    if (Math.abs(x - xA_top) < blend) {
      const k = 1 - Math.abs(x - xA_top) / blend;
      y -= k * k * (1 - p.edgeSharpness) * 28;
    }
    if (Math.abs(x - xD_top) < blend) {
      const k = 1 - Math.abs(x - xD_top) / blend;
      y -= k * k * (1 - p.edgeSharpness) * 24;
    }

    return Math.max(getBottomY(x) + 40, y);
  }

  function getPlanHalfWidth(x) {
    let hw = halfWBase;

    // Front plan-view taper (rounds the front bumper corners)
    if (x < xFrontAxle) {
      const t = 1 - x / Math.max(1, xFrontAxle);
      hw *= 1 - p.frontTaper * Math.pow(t, 1.85);
    }

    // Rear boat-tailing taper
    if (x > xRearAxle) {
      const t = (x - xRearAxle) / Math.max(1, L - xRearAxle);
      hw *= 1 - p.rearTaper * Math.pow(t, 1.6);
    }

    // Coke-bottle pinch at mid-door + muscular rear haunch over rear axle
    const haunchSpread = wb * 0.36;
    const distRear = Math.abs(x - xRearAxle);
    if (distRear < haunchSpread) {
      const k = Math.cos((distRear / haunchSpread) * (Math.PI / 2));
      hw += p.rearHaunch * k * k;
    }

    // Subtle mid-body pinch when rearHaunch is high
    const midX = (xFrontAxle + xRearAxle) * 0.5;
    const distMid = Math.abs(x - midX);
    if (distMid < wb * 0.32) {
      const k = Math.cos((distMid / (wb * 0.32)) * (Math.PI / 2));
      hw -= p.rearHaunch * 0.22 * k * k;
    }

    return Math.max(halfWBase * 0.55, hw);
  }

  function evaluateStation(x) {
    const yBot = getBottomY(x);
    const yTop = getTopY(x);
    const yBelt = Math.min(yTop - 15, getBeltlineY(x));
    const hw = getPlanHalfWidth(x);

    // Check wheel arch height at this X
    const archF = evaluateWheelArchHeight(x, xFrontAxle, archR, p.wheelArchShape, hg);
    const archR_h = evaluateWheelArchHeight(x, xRearAxle, archR, p.wheelArchShape, hg);
    const archY = archF !== null ? archF : archR_h;

    const isGreenhouseZone = x > xA_base + 40 && x < xTailBelt - 20;
    const isDoorZone = x > xFrontAxle + archR * 0.9 && x < xRearAxle - archR * 0.9;

    function halfWidthAt(y) {
      const yNorm = Math.max(0, Math.min(1, (y - yBot) / Math.max(1, yTop - yBot)));
      if (y <= yBelt) {
        // Lower body (rocker -> door -> shoulder shelf)
        const t = Math.max(0, Math.min(1, (y - yBot) / Math.max(1, yBelt - yBot)));
        // Rocker tuck-in at bottom, convex camber in middle
        const tuck = p.rockerTuckIn * Math.pow(1 - t, 1.7);
        const camber = 0.025 * Math.sin(t * Math.PI);
        let z = hw * (1 - tuck + camber);

        // Lower door scallop (concave light-catching recess between axles)
        if (isDoorZone && t > 0.14 && t < 0.62) {
          const sY = Math.sin(((t - 0.14) / 0.48) * Math.PI);
          const sX = Math.sin(
            ((x - (xFrontAxle + archR * 0.9)) /
              Math.max(1, xRearAxle - archR * 0.9 - (xFrontAxle + archR * 0.9))) *
              Math.PI
          );
          z -= p.doorScallop * sY * sX;
        }
        return Math.max(hw * 0.4, z);
      } else {
        // Greenhouse / upper cabin above beltline
        const hAbove = y - yBelt;
        const cabinH = Math.max(1, yTop - yBelt);
        const t = Math.min(1, hAbove / cabinH);

        // Distinct shoulder shelf step right above beltline
        const shelfStep = isGreenhouseZone ? p.shoulderShelf * smoothstep(0, 0.18, t) : p.shoulderShelf * 0.3 * t;
        const tumbleInset = hAbove * Math.tan(deg2rad(p.tumblehome));

        // Roof edge rounding controlled by edgeSharpness
        const roofFilletFactor = lerp(0.16, 0.04, p.edgeSharpness);
        const roofRound = hw * roofFilletFactor * Math.pow(t, 4);

        let z = hw - shelfStep - tumbleInset - roofRound;

        // Subtle glass recess if enabled
        if (p.glassRecess && isGreenhouseZone && t > 0.18 && t < 0.86) {
          z -= 12 * Math.sin(((t - 0.18) / 0.68) * Math.PI);
        }

        return Math.max(hw * 0.25, z);
      }
    }

    return {
      x,
      yBot,
      yTop,
      yBelt,
      hw,
      archY,
      isGreenhouseZone,
      isDoorZone,
      halfWidthAt,
    };
  }

  return {
    landmarks: {
      L,
      W,
      H,
      hg,
      wb,
      xFrontAxle,
      xRearAxle,
      archR,
      xNoseTop,
      noseH,
      xA_base,
      yHoodEnd,
      xA_top,
      xD_top,
      xTailBelt,
      yBeltFront,
      yBeltRear,
    },
    getBottomY,
    getTopY,
    getBeltlineY,
    getPlanHalfWidth,
    evaluateStation,
  };
}

/**
 * Generates the watertight main SUV body BufferGeometry (in mm, centered at X=0)
 * using multi-section lofting with integrated wheel arch cutouts and hood sculpting.
 */
export function buildMainBodyGeometry(p) {
  const evaluator = createSUVProfileEvaluator(p);
  const { L, xFrontAxle, xRearAxle, archR, xNoseTop, xA_base } = evaluator.landmarks;

  // Build dense, non-uniform longitudinal X stations with extra resolution at arches & transitions
  const xSet = new Set();
  const baseSteps = 84;
  for (let i = 0; i <= baseSteps; i++) {
    xSet.add((i / baseSteps) * L);
  }
  // Add exact stations around front & rear wheel arches for razor-sharp arch cutouts
  for (const ax of [xFrontAxle, xRearAxle]) {
    for (let k = -10; k <= 10; k++) {
      const xx = ax + (k / 10) * (archR + 12);
      if (xx > 10 && xx < L - 10) xSet.add(xx);
    }
  }
  const xStations = Array.from(xSet).sort((a, b) => a - b);

  // Build each half-ring (28 points from bottom-center z=0 -> outer profile -> top-center z=0)
  const stations = [];
  for (const x of xStations) {
    const st = evaluator.evaluateStation(x);
    const wx = x - L / 2; // center X around 0
    const ring = [];

    const yBot = st.yBot;
    const yTop = st.yTop;
    const yBelt = st.yBelt;
    const archCut = st.archY !== null && st.archY > yBot + 5;
    const innerZ = Math.max(80, st.hw - p.wheelArchDepth);

    // 1. Bottom center (z=0)
    ring.push([wx, yBot, 0]);

    // 2. Underbody floor out to inner wheelhouse wall
    ring.push([wx, yBot, innerZ * 0.55]);
    ring.push([wx, yBot, innerZ]);

    // 3. Wheel arch recess OR normal lower sill
    if (archCut) {
      const yArch = Math.min(yBelt - 25, st.archY);
      const outerArchZ = st.halfWidthAt(yArch);
      // Vertical inner wheelhouse wall up to arch height, then out to outer arch lip
      ring.push([wx, lerp(yBot, yArch, 0.5), innerZ]);
      ring.push([wx, yArch, innerZ]);
      ring.push([wx, yArch, lerp(innerZ, outerArchZ, 0.5)]);
      ring.push([wx, yArch, outerArchZ]);
    } else {
      const sillZ = st.halfWidthAt(yBot + 20);
      ring.push([wx, yBot, lerp(innerZ, sillZ * 0.92, 0.5)]);
      ring.push([wx, yBot + 8, sillZ * 0.94]);
      ring.push([wx, yBot + 24, sillZ]);
      ring.push([wx, lerp(yBot + 24, yBelt, 0.22), st.halfWidthAt(lerp(yBot + 24, yBelt, 0.22))]);
    }

    // 4. Mid-door up to beltline (6 samples)
    const lowerStartY = archCut ? Math.min(yBelt - 25, st.archY) : lerp(yBot + 24, yBelt, 0.22);
    for (let k = 1; k <= 6; k++) {
      const y = lerp(lowerStartY, yBelt, k / 6);
      ring.push([wx, y, st.halfWidthAt(y)]);
    }

    // 5. Shoulder shelf & Greenhouse up to roof edge (8 samples)
    for (let k = 1; k <= 8; k++) {
      const y = lerp(yBelt, yTop - 12, k / 8);
      ring.push([wx, y, st.halfWidthAt(y)]);
    }

    // 6. Roof / Hood crown back to center symmetry plane (z=0) (5 samples)
    const edgeZ = st.halfWidthAt(yTop - 12);
    const isHood = x > xNoseTop + 30 && x < xA_base - 20;
    const hoodT = isHood
      ? Math.sin(((x - (xNoseTop + 30)) / Math.max(1, xA_base - 20 - (xNoseTop + 30))) * Math.PI)
      : 0;

    for (let k = 1; k <= 5; k++) {
      const u = 1 - k / 5; // 0.8 -> 0.0
      const z = edgeZ * u;
      let y = yTop + (1 - u * u) * 14;

      // Hood power dome or dual creases
      if (isHood && p.hoodStyle === 'dome') {
        const dome = Math.max(0, 1 - Math.pow(u / 0.55, 2));
        y += 28 * dome * hoodT;
      } else if (isHood && p.hoodStyle === 'dual') {
        const crease = Math.exp(-Math.pow((u - 0.52) / 0.16, 2));
        y += 24 * crease * hoodT;
      }

      ring.push([wx, y, z]);
    }

    stations.push(ring);
  }

  const geometry = buildMirroredLoftGeometry(stations);
  return { geometry, evaluator };
}
