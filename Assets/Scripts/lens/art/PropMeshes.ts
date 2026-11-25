// Builds the props' meshes from art/artMath.ts (design system "Bean Buddies")
// and swaps them into the scene's RenderMeshVisuals. It sits on the Naredim root,
// whose scripts run before its children's, so every object already has its real
// mesh when GrabbableObject sizes its collider from the mesh bounds.
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { bounds, buildObject, normalize } from "../../art/artMath";
import type { PropId, Tri } from "../../art/artMath";
import { HOME_ROTATION_DEG } from "../../core/layout";
import type { ObjectId } from "../../core/orders";

// The eye at the start view, in the root's (table) frame: the table is placed
// 45 cm below and 50 cm in front of the eye (core/tableFrame.ts).
const EYE_LOCAL = { x: 0, y: 45, z: 50 };

// Grounding (design system): no contact shadows on an additive display, just a
// faint cream ring under each piece.
const CREAM = new vec4(1, 0xf4 / 255, 0xdc / 255, 1);
const OPACITY_RING = 0.22;
const RING_MARGIN = 1.5; // cm beyond the footprint

@component
export class PropMeshes extends BaseScriptComponent {
  @input
  @hint("Unlit vertex-colour material (SimpleVertexBaseColor)")
  material: Material;

  @input
  @hint("Parent of the grabbable objects (children named apple, cup, plate, bowl, spoon)")
  objectsRoot: SceneObject;

  @input
  bean: SceneObject;

  onAwake(): void {
    if (!this.material || !this.objectsRoot || !this.bean) {
      print("[naredim] PropMeshes: inputs not wired; keeping the proxy meshes");
      return;
    }
    const ids: PropId[] = ["apple", "cup", "plate", "bowl", "spoon"];
    for (let i = 0; i < this.objectsRoot.getChildrenCount(); i++) {
      const so = this.objectsRoot.getChild(i);
      if (ids.indexOf(so.name as PropId) >= 0) {
        this.apply(so, so.name as PropId, HOME_ROTATION_DEG[so.name as ObjectId] ?? 0);
      }
    }
    this.apply(this.bean, "bean", 0);
  }

  private apply(so: SceneObject, id: PropId, yawDeg: number): void {
    const t = so.getTransform();
    const p = t.getLocalPosition();
    const toEye = normalize({ x: EYE_LOCAL.x - p.x, y: EYE_LOCAL.y - p.y, z: EYE_LOCAL.z - p.z });
    const tris = buildObject(id, toEye, yawDeg);
    const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!rmv) return;
    rmv.mesh = toMesh(tris);
    rmv.mainMaterial = this.material;
    t.setLocalScale(vec3.one()); // the art is built in real centimetres
    this.addGroundRing(so, tris);
  }

  private addGroundRing(so: SceneObject, tris: Tri[]): void {
    const b = bounds(tris.filter((t) => t.part !== "accent"));
    // A circle for round pieces, a capsule for long ones (the spoon), around the footprint.
    const w = b.max.x - b.min.x + 2 * RING_MARGIN;
    const h = b.max.z - b.min.z + 2 * RING_MARGIN;
    const ringSo = createChildSceneObjectWithParentLayer("GroundRing", so);
    const ring = ringSo.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    ring.initialize();
    ring.blendMode = RoundedRectBlendMode.Normal;
    ring.size = new vec2(w, h); // local x, and z (the ring's y once laid flat)
    ring.cornerRadius = Math.min(w, h) / 2;
    ring.backgroundColor = new vec4(0, 0, 0, 0);
    ring.border = true;
    ring.borderSize = 0.5;
    ring.borderColor = new vec4(CREAM.r, CREAM.g, CREAM.b, OPACITY_RING);
    const rt = ringSo.getTransform();
    rt.setLocalPosition(new vec3((b.min.x + b.max.x) / 2, b.min.y + 0.05, (b.min.z + b.max.z) / 2));
    rt.setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.right())); // flat on the table
  }
}

// Flat-shaded: every triangle gets its own three vertices (position, normal, colour).
function toMesh(tris: Tri[]): RenderMesh {
  const builder = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
  ]);
  builder.topology = MeshTopology.Triangles;
  builder.indexType = MeshIndexType.UInt16;
  const verts: number[] = [];
  const idx: number[] = [];
  let k = 0;
  for (const tri of tris) {
    for (const v of tri.p) {
      verts.push(v.x, v.y, v.z, tri.n.x, tri.n.y, tri.n.z, tri.color.r, tri.color.g, tri.color.b, 1);
      idx.push(k++);
    }
  }
  builder.appendVerticesInterleaved(verts);
  builder.appendIndices(idx);
  builder.updateMesh();
  return builder.getMesh();
}
