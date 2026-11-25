// A 1 x 1 quad in the local xy plane, facing +z, with UVs: for textured cards
// (the hint glow's halo, the wordmark). Built once and shared.

let mesh: RenderMesh | null = null;

export function unitQuad(): RenderMesh {
  if (mesh) return mesh;
  const b = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "texture0", components: 2 },
  ]);
  b.topology = MeshTopology.Triangles;
  b.indexType = MeshIndexType.UInt16;
  b.appendVerticesInterleaved([
    -0.5, -0.5, 0, 0, 0, 1, 0, 0,
    0.5, -0.5, 0, 0, 0, 1, 1, 0,
    0.5, 0.5, 0, 0, 0, 1, 1, 1,
    -0.5, 0.5, 0, 0, 0, 1, 0, 1,
  ]);
  b.appendIndices([0, 1, 2, 0, 2, 3]);
  b.updateMesh();
  mesh = b.getMesh();
  return mesh;
}
