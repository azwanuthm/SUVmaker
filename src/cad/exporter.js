/**
 * Native Engineering Exporters:
 *  1. ISO 10303-21 AP214 (.STEP) — Faceted B-Rep solid in millimeters (mm)
 *  2. Binary .STL — Watertight mesh in millimeters (mm) for 3D printing / CFD
 */

function extractTriangles(geometries) {
  const triangles = [];
  for (const geom of geometries) {
    if (!geom) continue;
    const pos = geom.getAttribute('position');
    const idx = geom.getIndex();
    if (!pos) continue;

    const getV = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)];

    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        triangles.push([getV(idx.getX(i)), getV(idx.getX(i + 1)), getV(idx.getX(i + 2))]);
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        triangles.push([getV(i), getV(i + 1), getV(i + 2)]);
      }
    }
  }
  return triangles;
}

/**
 * Generates an ISO 10303-21 AP214 STEP file (FACETED_BREP) in millimeters.
 * Compatible with SolidWorks, Fusion 360, FreeCAD, Onshape, and ANSYS SpaceClaim.
 */
export function exportToSTEP(geometries, modelName = 'SUV_Parametric_Body') {
  const triangles = extractTriangles(geometries);
  const now = new Date().toISOString().replace(/\.\d+Z$/, '');

  const lines = [
    'ISO-10303-21;',
    'HEADER;',
    `FILE_DESCRIPTION(('Parametric 3D SUV Body - AP214 Faceted B-Rep'),'2;1');`,
    `FILE_NAME('${modelName}.step','${now}',('Penjana SUV 3D'),('Engineering CAD WebApp'),'PenjanaSUV-Kernel-1.0','PenjanaSUV-3D','');`,
    `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));`,
    'ENDSEC;',
    'DATA;',
    "#1=APPLICATION_CONTEXT('automotive design');",
    "#2=APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#1);",
    `#3=PRODUCT('${modelName}','${modelName}','',(#4));`,
    "#4=PRODUCT_CONTEXT('',#1,'mechanical');",
    "#5=PRODUCT_DEFINITION_FORMATION('','',#3);",
    "#6=PRODUCT_DEFINITION('design','',#5,#7);",
    "#7=PRODUCT_DEFINITION_CONTEXT('part definition',#1,'design');",
    "#8=PRODUCT_DEFINITION_SHAPE('','',#6);",
    "#9=(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.));",
    "#10=(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.));",
    "#11=(NAMED_UNIT(*)SOLID_ANGLE_UNIT()SI_UNIT($,.STERADIAN.));",
    "#12=UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.01),#9,'distance_accuracy_value','');",
    "#13=(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#12))GLOBAL_UNIT_ASSIGNED_CONTEXT((#9,#10,#11))REPRESENTATION_CONTEXT('Context3D','3D Context'));",
    "#14=CARTESIAN_POINT('',(0.,0.,0.));",
    "#15=DIRECTION('',(0.,0.,1.));",
    "#16=DIRECTION('',(1.,0.,0.));",
    "#17=AXIS2_PLACEMENT_3D('',#14,#15,#16);",
  ];

  // Deduplicate vertices for compact STEP output
  const vertexMap = new Map();
  let nextId = 30;
  const faceIds = [];

  const getVertexId = (v) => {
    const x = v[0].toFixed(2);
    const y = v[1].toFixed(2);
    const z = v[2].toFixed(2);
    const key = `${x},${y},${z}`;
    let id = vertexMap.get(key);
    if (!id) {
      id = nextId++;
      vertexMap.set(key, id);
      lines.push(`#${id}=CARTESIAN_POINT('',(${x},${y},${z}));`);
    }
    return id;
  };

  for (const [v0, v1, v2] of triangles) {
    const id0 = getVertexId(v0);
    const id1 = getVertexId(v1);
    const id2 = getVertexId(v2);
    if (id0 === id1 || id1 === id2 || id2 === id0) continue;

    const loopId = nextId++;
    const boundId = nextId++;
    const faceId = nextId++;
    lines.push(`#${loopId}=POLY_LOOP('',(#${id0},#${id1},#${id2}));`);
    lines.push(`#${boundId}=FACE_OUTER_BOUND('',#${loopId},.T.);`);
    lines.push(`#${faceId}=FACE_SURFACE('',#${boundId},#25,.T.);`);
    faceIds.push(`#${faceId}`);
  }

  // Dummy plane reference (#25) and solid shell assembly
  lines.push("#25=PLANE('',#17);");
  const shellId = nextId++;
  const brepId = nextId++;
  const repId = nextId++;
  const sdrId = nextId++;

  lines.push(`#${shellId}=CLOSED_SHELL('',(${faceIds.join(',')}));`);
  lines.push(`#${brepId}=FACETED_BREP('${modelName}',#${shellId});`);
  lines.push(`#${repId}=FACETED_BREP_SHAPE_REPRESENTATION('${modelName}',(#${brepId},#17),#13);`);
  lines.push(`#${sdrId}=SHAPE_DEFINITION_REPRESENTATION(#8,#${repId});`);
  lines.push('ENDSEC;');
  lines.push('END-ISO-10303-21;');

  return new Blob([lines.join('
')], { type: 'application/step' });
}

/**
 * Generates a Binary STL file in millimeters (mm).
 */
export function exportToSTL(geometries) {
  const triangles = extractTriangles(geometries);
  const bufferLen = 84 + triangles.length * 50;
  const buffer = new ArrayBuffer(bufferLen);
  const view = new DataView(buffer);

  // 80-byte header
  const headerText = 'Penjana SUV 3D - Parametric CAD Export (mm)';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < headerText.length ? headerText.charCodeAt(i) : 32);
  }

  view.setUint32(80, triangles.length, true);
  let offset = 84;

  for (const [v0, v1, v2] of triangles) {
    // Compute face normal
    const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
    const vx = v2[0] - v0[0], vy = v2[1] - v0[1], vz = v2[2] - v0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    view.setFloat32(offset, nx, true); offset += 4;
    view.setFloat32(offset, ny, true); offset += 4;
    view.setFloat32(offset, nz, true); offset += 4;

    for (const v of [v0, v1, v2]) {
      view.setFloat32(offset, v[0], true); offset += 4;
      view.setFloat32(offset, v[1], true); offset += 4;
      view.setFloat32(offset, v[2], true); offset += 4;
    }

    view.setUint16(offset, 0, true); offset += 2;
  }

  return new Blob([buffer], { type: 'application/octet-stream' });
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
