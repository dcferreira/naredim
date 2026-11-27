// Builds the props' meshes from art/artMath.ts (design system "Bean Buddies")
// and swaps them into the scene's RenderMeshVisuals. It sits on the Naredim root,
// whose scripts run before its children's, so every object already has its real
// mesh when GrabbableObject sizes its collider from the mesh bounds.
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { bounds, buildFeature, buildObject, normalize } from "../../art/artMath";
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

  @input
  @hint("Parent of the pucks (children named Repeat, Slower, Gear, Restart)")
  buttonsRoot: SceneObject;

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
    this.addFace(this.bean);
    if (this.buttonsRoot) {
      const pucks: Record<string, PropId> = { Repeat: "repeat", Slower: "slower", Gear: "gear", Restart: "restart" };
      for (let i = 0; i < this.buttonsRoot.getChildrenCount(); i++) {
        const so = this.buttonsRoot.getChild(i);
        if (pucks[so.name]) this.apply(so, pucks[so.name], 0);
      }
    }
  }

  // The bean's face (design system TutorBean): two dot eyes and a mouth, black (holes on the
  // glasses), on the side facing the eye and tilted up a little. The director animates them:
  // BeanMouth opens with the voice, BeanEyeL/R squint happily on praise.
  private addFace(bean: SceneObject): void {
    const p = bean.getTransform().getLocalPosition();
    const yaw = Math.atan2(EYE_LOCAL.x - p.x, EYE_LOCAL.z - p.z);
    const mesh = toMesh(buildFeature());
    const radii = { x: 2.5, y: 2, z: 2 }; // the bean pebble's half sizes (art/artMath.ts)
    const feature = (name: string, dYaw: number, elev: number, scale: vec3) => {
      const a = yaw + dYaw;
      const d = normalize({ x: Math.sin(a) * Math.cos(elev), y: Math.sin(elev), z: Math.cos(a) * Math.cos(elev) });
      // the point on the ellipsoid surface in direction d, sunk a little so the feature reads as painted on
      const t = 0.93 / Math.hypot(d.x / radii.x, d.y / radii.y, d.z / radii.z);
      const so = global.scene.createSceneObject(name);
      so.setParent(bean);
      so.layer = bean.layer;
      const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      rmv.mesh = mesh;
      rmv.mainMaterial = this.material;
      const ft = so.getTransform();
      ft.setLocalPosition(new vec3(d.x * t, d.y * t, d.z * t));
      ft.setLocalRotation(quat.angleAxis(a, vec3.up()));
      ft.setLocalScale(scale);
    };
    const UP = (20 * Math.PI) / 180;
    feature("BeanEyeL", -0.42, UP + 0.32, new vec3(0.3, 0.42, 0.3));
    feature("BeanEyeR", 0.42, UP + 0.32, new vec3(0.3, 0.42, 0.3));
    feature("BeanMouth", 0, UP - 0.12, new vec3(0.55, 0.12, 0.3));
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
