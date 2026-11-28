import * as THREE from 'three';
import { createBoxMM, deg2rad, lerp } from './geometryUtils.js';
import { buildFenderFlares } from './wheelArch.js';

/**
 * Builds modular SUV styling details separated into material groups:
 *  - trimGeoms (dark matte cladding, grille, diffuser, roof rails, fender flares)
 *  - glassGeoms (dark tinted greenhouse windows)
 *  - accentGeoms (headlights, taillight bar, front skid plate)
 *  - bodyAddonGeoms (integrated roof spoiler, shark fin, spare tire pod)
 */
export function buildStylingDetails(p, evaluator) {
  const {
    L,
    H,
    hg,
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
  } = evaluator.landmarks;

  const trimGeoms = [];
  const glassGeoms = [];
  const accentGeoms = [];
  const lightRearGeoms = [];
  const bodyAddonGeoms = [];

  // 1. Fender Flares
  const flareGeoms = buildFenderFlares(p, (x) => evaluator.evaluateStation(x));
  trimGeoms.push(...flareGeoms);

  // 2. Side Sill / Rocker Cladding (connecting front and rear arches)
  if (p.sideSillCladding) {
    const xStart = xFrontAxle + archR + 4;
    const xEnd = xRearAxle - archR - 4;
    const sillLen = Math.max(200, xEnd - xStart);
    const midX = (xStart + xEnd) / 2;
    const stMid = evaluator.evaluateStation(midX);
    const sillZ = stMid.halfWidthAt(hg + 45);
    for (const side of [1, -1]) {
      trimGeoms.push(
        createBoxMM(sillLen, 75, 36, midX - L / 2, hg + 42, side * (sillZ + 4))
      );
    }
  }

  // 3. Front Grille Recess / Fascia Insert
  if (p.grilleDepth > 0) {
    const gx = xNoseTop * 0.45 - L / 2;
    const gy = lerp(evaluator.getBottomY(0) + 120, noseH - 70, 0.55);
    const gW = p.W * (p.grilleStyle === 'boxy' ? 0.52 : p.grilleStyle === 'hexagon' ? 0.46 : 0.48);
    const gH = Math.max(150, (noseH - evaluator.getBottomY(0)) * 0.44);
    const tiltRad = deg2rad(90 - p.grilleTilt);
    trimGeoms.push(createBoxMM(p.grilleDepth + 35, gH, gW, gx + 12, gy, 0, 0, 0, -tiltRad));
  }

  // 4. Headlight Brows (Left & Right)
  if (p.headlightBrow) {
    const stNose = evaluator.evaluateStation(xNoseTop + 30);
    const lampW = p.W * 0.16;
    const lampY = noseH - 65;
    const lampZ = stNose.halfWidthAt(lampY) - lampW * 0.42;
    const tiltRad = deg2rad(90 - p.grilleTilt);
    for (const side of [1, -1]) {
      accentGeoms.push(
        createBoxMM(
          95,
          68,
          lampW,
          xNoseTop * 0.72 - L / 2 + 25,
          lampY,
          side * lampZ,
          0,
          side * -0.22,
          -tiltRad * 0.5
        )
      );
    }
  }

  // 5. Front Skid Plate (angled matching approachAngle)
  if (p.frontSkidPlate) {
    const skidX = xNoseTop * 0.5 - L / 2 + 45;
    const skidY = evaluator.getBottomY(0) + 38;
    const skidW = p.W * 0.44;
    accentGeoms.push(
      createBoxMM(180, 32, skidW, skidX, skidY, 0, 0, 0, -deg2rad(p.approachAngle * 0.85))
    );
  }

  // 6. Greenhouse Tinted Glass Panels (Windshield, Side Windows, Rear Glass)
  if (p.glassRecess) {
    // Windshield
    const wsLen = Math.hypot(xA_top - xA_base, H - yHoodEnd) * 0.88;
    const wsMidX = (xA_base + xA_top) / 2;
    const wsMidY = (yHoodEnd + H) / 2 - 15;
    const stWS = evaluator.evaluateStation(wsMidX);
    const wsW = stWS.halfWidthAt(wsMidY) * 1.84;
    const wsAngle = Math.atan2(H - yHoodEnd, Math.max(10, xA_top - xA_base));
    glassGeoms.push(
      createBoxMM(wsLen, 26, wsW, wsMidX - L / 2 + 6, wsMidY, 0, 0, 0, wsAngle)
    );

    // Side Windows (Left & Right)
    const sideWinStart = xA_top - 40;
    const sideWinEnd = xD_top + (xTailBelt - xD_top) * 0.28;
    const sideWinLen = Math.max(400, sideWinEnd - sideWinStart);
    const sideMidX = (sideWinStart + sideWinEnd) / 2;
    const stSide = evaluator.evaluateStation(sideMidX);
    const winH = Math.max(180, (stSide.yTop - stSide.yBelt) * 0.74);
    const winMidY = stSide.yBelt + winH * 0.54;
    const winZ = stSide.halfWidthAt(winMidY) + 2;
    const tumbleRad = deg2rad(p.tumblehome);

    for (const side of [1, -1]) {
      glassGeoms.push(
        createBoxMM(
          sideWinLen,
          winH,
          24,
          sideMidX - L / 2,
          winMidY,
          side * (winZ - 4),
          side * -tumbleRad,
          0,
          0
        )
      );
    }

    // Rear Glass
    const rgLen = Math.hypot(xTailBelt - xD_top, H - yBeltRear) * 0.80;
    const rgMidX = (xD_top + xTailBelt) / 2;
    const rgMidY = (H + yBeltRear) / 2 - 18;
    const stRG = evaluator.evaluateStation(rgMidX);
    const rgW = stRG.halfWidthAt(rgMidY) * 1.72;
    const rgAngle = -Math.atan2(H - yBeltRear, Math.max(10, xTailBelt - xD_top));
    glassGeoms.push(
      createBoxMM(rgLen, 26, rgW, rgMidX - L / 2 - 8, rgMidY, 0, 0, 0, rgAngle)
    );
  }

  // 7. Roof Rails (None / Flush / Raised)
  if (p.roofRails !== 'none') {
    const railStart = xA_top + 120;
    const railEnd = xD_top - 90;
    const railLen = Math.max(400, railEnd - railStart);
    const railMidX = (railStart + railEnd) / 2;
    const stRoof = evaluator.evaluateStation(railMidX);
    const railZ = stRoof.halfWidthAt(stRoof.yTop - 20) * 0.82;
    const isRaised = p.roofRails === 'raised';
    const barY = stRoof.yTop + (isRaised ? p.roofRailHeight : p.roofRailHeight * 0.45);

    for (const side of [1, -1]) {
      // Main longitudinal rail
      trimGeoms.push(
        createBoxMM(railLen, isRaised ? 26 : 30, 32, railMidX - L / 2, barY, side * railZ)
      );
      // Stanchions if raised
      if (isRaised) {
        const postH = p.roofRailHeight + 10;
        for (const px of [railStart + 70, railMidX, railEnd - 70]) {
          trimGeoms.push(
            createBoxMM(55, postH, 28, px - L / 2, stRoof.yTop + postH * 0.4, side * railZ)
          );
        }
      }
    }
  }

  // 8. Shark Fin Antenna
  if (p.sharkFin) {
    const finX = xD_top - 160;
    const stFin = evaluator.evaluateStation(finX);
    bodyAddonGeoms.push(
      createBoxMM(150, 62, 26, finX - L / 2, stFin.yTop + 26, 0, 0, 0, -0.25)
    );
  }

  // 9. Integrated Roof Spoiler
  if (p.roofSpoilerLength > 5) {
    const spX = xD_top + p.roofSpoilerLength * 0.42;
    const stD = evaluator.evaluateStation(xD_top);
    const spW = stD.halfWidthAt(stD.yTop - 20) * 1.92;
    bodyAddonGeoms.push(
      createBoxMM(p.roofSpoilerLength, 42, spW, spX - L / 2, stD.yTop - 10, 0, 0, 0, -0.08)
    );
  }

  // 10. Rear Taillight Bar or Split Lamps
  const tailX = L - 28;
  const stTail = evaluator.evaluateStation(tailX - 20);
  const tlY = yBeltRear - 45;
  const tlHalfW = stTail.halfWidthAt(tlY);

  if (p.taillightStyle === 'bar') {
    lightRearGeoms.push(
      createBoxMM(48, 52, tlHalfW * 1.82, tailX - L / 2, tlY, 0)
    );
  } else {
    const lampW = tlHalfW * 0.46;
    for (const side of [1, -1]) {
      lightRearGeoms.push(
        createBoxMM(52, 85, lampW, tailX - L / 2, tlY, side * (tlHalfW - lampW * 0.55))
      );
    }
  }

  // 11. Tailgate License Pocket
  if (p.tailgatePocket) {
    trimGeoms.push(
      createBoxMM(32, 130, 440, tailX - L / 2 + 4, tlY - 160, 0)
    );
  }

  // 12. Rear Diffuser & Fins
  if (p.diffuserFins > 0) {
    const diffY = evaluator.getBottomY(L) + 65;
    const diffW = tlHalfW * 1.55;
    trimGeoms.push(
      createBoxMM(110, 95, diffW, tailX - L / 2 - 20, diffY, 0, 0, 0, deg2rad(p.departureAngle * 0.45))
    );
    const count = p.diffuserFins;
    for (let i = 0; i < count; i++) {
      const fz = count === 1 ? 0 : lerp(-diffW * 0.42, diffW * 0.42, i / (count - 1));
      trimGeoms.push(
        createBoxMM(135, 88, 18, tailX - L / 2 - 12, diffY - 8, fz, 0, 0, deg2rad(p.departureAngle * 0.45))
      );
    }
  }

  // 13. Rear Spare Tire Pod (Off-Roader style)
  if (p.spareTirePod) {
    const podRadius = Math.min(360, p.wheelArchDiameter * 0.44);
    const podGeom = new THREE.CylinderGeometry(podRadius, podRadius, 210, 28);
    podGeom.rotateZ(Math.PI / 2);
    podGeom.translate(L / 2 + 82, yBeltRear - 120, 0);
    bodyAddonGeoms.push(podGeom);
  }

  return {
    trimGeoms,
    glassGeoms,
    accentGeoms,
    lightRearGeoms,
    bodyAddonGeoms,
  };
}
