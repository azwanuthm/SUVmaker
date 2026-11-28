import * as THREE from 'three';

export function deg2rad(deg) {
  return (deg * Math.PI) / 180;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

/**
 * Mirrors a half-body quad grid (z >= 0) across Z = 0 and creates a watertight
 * closed Three.js BufferGeometry in millimeters (scaled later for display).
 * Also returns raw triangle arrays for direct ISO 10303-21 STEP / STL export.
 */
export function buildMirroredLoftGeometry(stations) {
  // stations: Array of rings, each ring is Array of [x, y, z] from bottom-center (z=0)
  // around the right side (+z) up to top-center (z=0).
  const numStations = stations.length;
  const ringLen = stations[0].length;

  const positions = [];
  const indices = [];

  // Helper to push a full ring (right side + mirrored left side)
  // Full ring has: 0..ringLen-1 (right side, z>=0), then ringLen-2 down to 1 (left side, -z)
  const fullRingLen = (ringLen - 1) * 2;

  for (let i = 0; i < numStations; i++) {
    const ring = stations[i];
    // Right side (bottom-center -> side -> top-center)
    for (let j = 0; j < ringLen; j++) {
      const [x, y, z] = ring[j];
      positions.push(x, y, z);
    }
    // Left side (top-center-1 down to bottom-center+1, mirrored -z)
    for (let j = ringLen - 2; j >= 1; j--) {
      const [x, y, z] = ring[j];
      positions.push(x, y, -z);
    }
  }

  // Connect adjacent rings with quads -> 2 triangles
  for (let i = 0; i < numStations - 1; i++) {
    const rowA = i * fullRingLen;
    const rowB = (i + 1) * fullRingLen;
    for (let j = 0; j < fullRingLen; j++) {
      const jNext = (j + 1) % fullRingLen;
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + jNext;
      const d = rowA + jNext;

      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap front end (station 0)
  const frontCenterIdx = positions.length / 3;
  let fx = 0, fy = 0;
  for (let j = 0; j < ringLen; j++) {
    fx += stations[0][j][0];
    fy += stations[0][j][1];
  }
  positions.push(fx / ringLen, fy / ringLen, 0);
  for (let j = 0; j < fullRingLen; j++) {
    const jNext = (j + 1) % fullRingLen;
    indices.push(frontCenterIdx, j, jNext);
  }

  // Cap rear end (station numStations - 1)
  const rearCenterIdx = positions.length / 3;
  const lastRow = (numStations - 1) * fullRingLen;
  let rx = 0, ry = 0;
  for (let j = 0; j < ringLen; j++) {
    rx += stations[numStations - 1][j][0];
    ry += stations[numStations - 1][j][1];
  }
  positions.push(rx / ringLen, ry / ringLen, 0);
  for (let j = 0; j < fullRingLen; j++) {
    const jNext = (j + 1) % fullRingLen;
    indices.push(rearCenterIdx, lastRow + jNext, lastRow + j);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Helper to create a positioned BoxGeometry in millimeters.
 */
export function createBoxMM(sx, sy, sz, cx, cy, cz, rotX = 0, rotY = 0, rotZ = 0) {
  const geom = new THREE.BoxGeometry(sx, sy, sz);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ));
  m.compose(new THREE.Vector3(cx, cy, cz), q, new THREE.Vector3(1, 1, 1));
  geom.applyMatrix4(m);
  return geom;
}
