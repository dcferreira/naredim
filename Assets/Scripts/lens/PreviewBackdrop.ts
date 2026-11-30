// The preview backdrop (core/backdrop.ts): flat photo cards of a kitchen around the table,
// shown in the Lens Studio preview only. On Spectacles the real room is the backdrop, so
// this object switches itself off there and builds nothing.
//
// The cards are unlit: the images are photos with their own light, matched to the scene's
// white light. A missing image only drops its card. No colliders and no interactables, so
// nothing here can catch a pinch or a ray.
import {
  BACKDROP_PLANES,
  BACKDROP_RENDER_ORDER,
  SHADOW_RENDER_ORDER,
  TABLE_PIECES,
  TABLE_SHADOWS,
  TABLE_WOOD_SCALE,
  TABLETOP,
  cardMesh,
  shadowPixels,
  tableBoxMesh,
} from "../core/backdrop";
import { unitQuad } from "./art/quad";

// One loader per image. requireAsset needs a literal path to package the file.
const IMAGES: Record<string, () => Texture> = {
  "back_wall.jpg": () => requireAsset("../../Backdrop/back_wall.jpg") as Texture,
  "side_wall_left.jpg": () => requireAsset("../../Backdrop/side_wall_left.jpg") as Texture,
  "side_wall_right.jpg": () => requireAsset("../../Backdrop/side_wall_right.jpg") as Texture,
  "floor.jpg": () => requireAsset("../../Backdrop/floor.jpg") as Texture,
  "tabletop.jpg": () => requireAsset("../../Backdrop/tabletop.jpg") as Texture,
};

function load(file: string): Texture | null {
  try {
    const f = IMAGES[file];
    return f ? f() : null;
  } catch {
    return null;
  }
}

function findChild(root: SceneObject, name: string): SceneObject | null {
  for (let i = 0; i < root.getChildrenCount(); i++) {
    const c = root.getChild(i);
    if (c.name === name) return c;
    const deeper = findChild(c, name);
    if (deeper) return deeper;
  }
  return null;
}

function mesh({ vertices, indices }: { vertices: number[]; indices: number[] }): RenderMesh {
  const b = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "texture0", components: 2 },
  ]);
  b.topology = MeshTopology.Triangles;
  b.indexType = MeshIndexType.UInt16;
  b.appendVerticesInterleaved(vertices);
  b.appendIndices(indices);
  b.updateMesh();
  return b.getMesh();
}

function woodBox(size: { w: number; h: number; d: number }, wood?: { w: number; d: number }): RenderMesh {
  return mesh(tableBoxMesh(size, wood));
}

// The shadow's soft black blob, made here rather than shipped as an image.
const SHADOW_PX = 64;
function shadowTexture(): Texture {
  const tex = ProceduralTextureProvider.createWithFormat(SHADOW_PX, SHADOW_PX, TextureFormat.RGBA8Unorm);
  (tex.control as ProceduralTextureProvider).setPixels(0, 0, SHADOW_PX, SHADOW_PX, shadowPixels(SHADOW_PX));
  return tex;
}

// An unlit copy of the backdrop material showing one image, opaque and writing depth.
function photo(base: Material, tex: Texture, tint: [number, number, number]): Material {
  const mat = base.clone();
  mat.mainPass.baseTex = tex;
  mat.mainPass.baseColor = new vec4(tint[0], tint[1], tint[2], 1);
  mat.mainPass.depthWrite = true;
  mat.mainPass.blendMode = BlendMode.Disabled;
  return mat;
}

@component
export class PreviewBackdrop extends BaseScriptComponent {
  @input
  @hint("The Naredim root: the room follows its pose")
  table: SceneObject;

  onAwake(): void {
    if (!global.deviceInfoSystem.isEditor()) {
      this.getSceneObject().enabled = false;
      return;
    }
    if (!this.table) {
      print("[naredim] WARNING backdrop has no table root; no backdrop");
      return;
    }
    let base: Material;
    try {
      base = requireAsset("../../Backdrop/Backdrop.mat") as Material;
    } catch {
      print("[naredim] WARNING backdrop material not found; no backdrop");
      return;
    }
    let built = 0;
    for (const p of BACKDROP_PLANES) {
      const tex = load(p.file);
      if (!tex) {
        print(`[naredim] WARNING backdrop image ${p.file} not found; card skipped`);
        continue;
      }
      const so = global.scene.createSceneObject(p.name);
      so.setParent(this.getSceneObject());
      so.layer = this.table.layer;
      const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = p.extendToZ === undefined ? unitQuad() : mesh(cardMesh(p));
      rmv.mainMaterial = photo(base, tex, p.tint);
      rmv.setRenderOrder(BACKDROP_RENDER_ORDER);
      const t = so.getTransform();
      t.setLocalPosition(new vec3(p.center.x, p.center.y, p.center.z));
      t.setLocalRotation(
        quat
          .angleAxis((p.yawDeg * Math.PI) / 180, vec3.up())
          .multiply(quat.angleAxis((p.pitchDeg * Math.PI) / 180, vec3.right())),
      );
      t.setLocalScale(new vec3(p.size.w, p.size.h, 1));
      built++;
    }
    print(`[naredim] backdrop: ${built} of ${BACKDROP_PLANES.length} cards`);
    this.dressTable(base);
    this.layShadow(base);
    // The table root is placed from the head in the first frames (TablePlacer): follow it.
    this.createEvent("UpdateEvent").bind(() => this.follow());
    this.follow();
  }

  // The table's own material becomes the wood photo, here in the preview only; the authored
  // table, and the table on Spectacles, keep their material and mesh. Nothing is added.
  private dressTable(base: Material): void {
    const tex = load(TABLETOP.file);
    const table = findChild(this.table, TABLETOP.object);
    const rmv = table ? (table.getComponent("Component.RenderMeshVisual") as RenderMeshVisual) : null;
    if (!tex || !rmv) {
      print(`[naredim] WARNING backdrop: no ${tex ? "table" : TABLETOP.file}; table left as it is`);
      return;
    }
    rmv.mainMaterial = photo(base, tex, TABLETOP.tint);
    // The same box, with the image laid at one scale on every face (its thin edges too).
    const s = (table as SceneObject).getTransform().getLocalScale();
    rmv.mesh = woodBox({ w: s.x, h: s.y, d: s.z });
    // The lip, apron and legs: children of this root, which follows the table's pose. The wood
    // runs at the tabletop's scale on every piece; one material per stain.
    const stains = new Map<string, Material>();
    for (const p of TABLE_PIECES) {
      const key = p.tint.join(",");
      if (!stains.has(key)) stains.set(key, photo(base, tex, p.tint));
      const so = global.scene.createSceneObject(p.name);
      so.setParent(this.getSceneObject());
      so.layer = this.table.layer;
      const r = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      r.mesh = woodBox(p.size, TABLE_WOOD_SCALE);
      r.mainMaterial = stains.get(key) as Material;
      const t = so.getTransform();
      t.setLocalPosition(new vec3(p.center.x, p.center.y, p.center.z));
      t.setLocalScale(new vec3(p.size.w, p.size.h, p.size.d));
    }
    print("[naredim] backdrop: table dressed");
  }

  // The table's contact shadow: soft see-through black cards on the floor, under the table and
  // under each leg, drawn over the floor and under everything on the table.
  private layShadow(base: Material): void {
    const tex = shadowTexture();
    for (const s of TABLE_SHADOWS) {
      const mat = base.clone();
      mat.mainPass.baseTex = tex;
      mat.mainPass.baseColor = new vec4(0, 0, 0, s.alpha);
      mat.mainPass.depthWrite = false;
      mat.mainPass.blendMode = BlendMode.Normal;
      const so = global.scene.createSceneObject(s.name);
      so.setParent(this.getSceneObject());
      so.layer = this.table.layer;
      const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = unitQuad();
      rmv.mainMaterial = mat;
      rmv.setRenderOrder(SHADOW_RENDER_ORDER);
      const t = so.getTransform();
      t.setLocalPosition(new vec3(s.center.x, s.center.y, s.center.z));
      t.setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.right()));
      t.setLocalScale(new vec3(s.size.w, s.size.d, 1));
    }
    print(`[naredim] backdrop: ${TABLE_SHADOWS.length} shadow cards`);
  }

  private follow(): void {
    const from = this.table.getTransform();
    const to = this.getSceneObject().getTransform();
    to.setWorldPosition(from.getWorldPosition());
    to.setWorldRotation(from.getWorldRotation());
  }
}
