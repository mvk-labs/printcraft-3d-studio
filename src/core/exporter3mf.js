import { strToU8, zipSync } from 'fflate';

function escapeXml(str) {
  return String(str || '').replace(/[<>&"']/g, (ch) => {
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '&') return '&amp;';
    if (ch === '"') return '&quot;';
    return '&apos;';
  });
}

function normalizeHex(hex) {
  const clean = String(hex || '#FFFFFF').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return '#' + clean.toUpperCase() + 'FF';
  if (/^[0-9a-fA-F]{8}$/.test(clean)) return '#' + clean.toUpperCase();
  return '#FFFFFFFF';
}

function geometryToIndexedXml(geom, pid, pindex) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  const pos = g.getAttribute('position');
  if (!pos) return null;

  const vertMap = new Map();
  const vertices = [];
  const triangles = [];

  const getVertIndex = (x, y, z) => {
    const rx = Math.round(x * 10000) / 10000;
    const ry = Math.round(y * 10000) / 10000;
    const rz = Math.round(z * 10000) / 10000;
    const key = `${rx},${ry},${rz}`;
    if (vertMap.has(key)) return vertMap.get(key);
    const idx = vertices.length;
    vertMap.set(key, idx);
    vertices.push(`          <vertex x="${rx}" y="${ry}" z="${rz}" />`);
    return idx;
  };

  const triCount = Math.floor(pos.count / 3);
  for (let i = 0; i < triCount; i++) {
    const i0 = i * 3;
    const v1 = getVertIndex(pos.getX(i0), pos.getY(i0), pos.getZ(i0));
    const v2 = getVertIndex(pos.getX(i0 + 1), pos.getY(i0 + 1), pos.getZ(i0 + 1));
    const v3 = getVertIndex(pos.getX(i0 + 2), pos.getY(i0 + 2), pos.getZ(i0 + 2));
    if (v1 !== v2 && v2 !== v3 && v1 !== v3) {
      triangles.push(`          <triangle v1="${v1}" v2="${v2}" v3="${v3}" pid="${pid}" p1="${pindex}" />`);
    }
  }

  return { vertices, triangles };
}

export function exportPartsTo3mf(parts) {
  const validParts = (parts || []).filter((p) => p && p.geometry);

  const materials = [];
  const colorToMatIdx = new Map();
  for (const p of validParts) {
    const color = normalizeHex(p.color);
    if (!colorToMatIdx.has(color)) {
      colorToMatIdx.set(color, materials.length);
      materials.push({ name: p.name || `Color ${materials.length + 1}`, color });
    }
  }

  const matGroupId = 1;
  const baseXml = materials
    .map((m) => `      <base name="${escapeXml(m.name)}" displaycolor="${m.color}" />`)
    .join('\n');

  const objectsXml = [];
  const buildItems = [];
  let nextId = 2;

  for (const p of validParts) {
    const matIdx = colorToMatIdx.get(normalizeHex(p.color));
    const meshData = geometryToIndexedXml(p.geometry, matGroupId, matIdx);
    if (!meshData || !meshData.triangles.length) continue;

    const objId = nextId++;
    objectsXml.push(
      `    <object id="${objId}" name="${escapeXml(p.name || `Part ${objId}`)}" type="model" pid="${matGroupId}" pindex="${matIdx}">\n` +
      `      <mesh>\n` +
      `        <vertices>\n${meshData.vertices.join('\n')}\n        </vertices>\n` +
      `        <triangles>\n${meshData.triangles.join('\n')}\n        </triangles>\n` +
      `      </mesh>\n` +
      `    </object>`
    );
    buildItems.push(`    <item objectid="${objId}" />`);
  }

  const modelXml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n` +
    `  <metadata name="Application">PrintCraft 3D Studio</metadata>\n` +
    `  <resources>\n` +
    `    <basematerials id="${matGroupId}">\n${baseXml}\n    </basematerials>\n` +
    `${objectsXml.join('\n')}\n` +
    `  </resources>\n` +
    `  <build>\n${buildItems.join('\n')}\n  </build>\n` +
    `</model>\n`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n` +
    `  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />\n` +
    `  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />\n` +
    `</Types>\n`;

  const relsXml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n` +
    `  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />\n` +
    `</Relationships>\n`;

  const zipped = zipSync(
    {
      '[Content_Types].xml': strToU8(contentTypesXml),
      '_rels/.rels': strToU8(relsXml),
      '3D/3dmodel.model': strToU8(modelXml),
    },
    { level: 6 }
  );

  return new Blob([zipped], { type: 'model/3mf' });
}
