// Hint visuals (design.md §3 hint ladder; design system Glow and word tag):
// word tags above objects, the target itself shining (it breathes brighter, its
// silhouette traced in light), a ring on its
// container (or on the bean, or on a free spot of the table for "next to",
// "in front of" and "behind"). Presentation only: the session says what to show and when.
// The pieces are transient, so they are built at runtime under a scene-authored
// root (Naredim/Hints) and destroyed on hide.
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { tableToLocal } from "../core/tableFrame";
import { easeOutBack } from "./Tween";

const CREAM = new vec4(1, 0xf4 / 255, 0xdc / 255, 1);
const GLOW_BEAN = new vec4(1, 0xb0 / 255, 0x40 / 255, 1);
const OPACITY_TAG_FILL = 0.38;
const OPACITY_RING = 0.22;

const TAG_H = 5; // cm, a full pill
const TAG_EM_CM = 3;
const TEXT_SIZE = TAG_EM_CM * 43.886; // Text: em height in cm = size / 43.886
const TAG_GAP = 2; // above the object's top (space-s)
const TAG_PAD = 1.5; // each side of the word
const MAX_CLAMP = 4; // cm a tag may shift inward to stay in view (long words over the edge objects)
const VIEW_MARGIN = 0.04; // NDC kept clear at the view's side edges
const TAIL_BEADS = 3;
const GLOW_SCALE = 1.6; // fallback disc diameter / object diameter
const GLOW_MAX_RADIUS = 6; // cm: keeps the long spoon's fallback disc object-sized
const GLOW_MIN = 0.3; // fallback disc opacity range
const GLOW_MAX = 0.45;
// The shine adds this much warm light to the object's own colours (additive), breathing between
// the two: enough to read as lit from within, little enough that its colour bands and the
// bean's face still read at the peak.
const SHINE_MIN = 0.06;
const SHINE_MAX = 0.22;
const HULL_SCALE = 1.06; // the silhouette outline: the object's own mesh a little larger, inside out
// A zone ring may lie behind a prop (behind the bowl): it is drawn over everything, so the
// spot shows through the prop, which itself says "behind".
const ZONE_RENDER_ORDER = 100;

// Anything hints need to know about one object.
export type HintTarget = {
  id: string;
  so: SceneObject;
  radius: number; // footprint radius, cm
  top: number; // height of its top above its rest position, cm
};

type Tag = { root: SceneObject; target: HintTarget; t: number; width: number };

export class Hints {
  private tags: Tag[] = [];
  private glow: {
    so: SceneObject;
    target: HintTarget;
    rect: RoundedRectangle | null; // the flat fallback disc
    shine: SceneObject | null; // the object's own mesh again, adding breathing light to it
    shineMat: Material | null;
    hull: SceneObject | null;
  } | null = null;
  private hullMat: Material | null = null;
  private shineMat: Material | null = null; // one glow at a time: one clone, reused
  private ring: { so: SceneObject; rect: RoundedRectangle; target: HintTarget | null } | null = null;
  private clock = 0;
  private spotRingHidden = false;

  private font: Font | null = null;

  constructor(
    private root: SceneObject,
    private camera: Camera,
  ) {
    // Fredoka (design system typography). Loaded here, not at module load, so a missing
    // asset leaves the default font instead of taking the hints down.
    try {
      this.font = requireAsset("../../Fonts/Fredoka.ttf") as Font;
    } catch {
      print(`[naredim] WARNING Fredoka not found; tags use the default font`);
    }
    try {
      this.hullMat = requireAsset("../../GlowHull.mat") as Material;
    } catch {
      print(`[naredim] WARNING glow materials not found; the glow is a flat disc`);
    }
  }

  showTags(targets: HintTarget[], words: string[]): void {
    this.hideTags();
    targets.forEach((target, i) => {
      const root = createChildSceneObjectWithParentLayer(`Tag_${target.id}`, this.root);
      const textSo = createChildSceneObjectWithParentLayer("TagText", root);
      textSo.getTransform().setLocalPosition(new vec3(0, 0, 0.1));
      const text = textSo.createComponent("Component.Text") as Text;
      if (this.font) text.font = this.font;
      text.size = TEXT_SIZE;
      text.text = words[i];
      text.textFill.color = CREAM;
      // The imported Fredoka is the 400 weight; a thin outline in the same cream gives the
      // 600 stroke the design asks for on an additive display (it adds no visible edge).
      text.outlineSettings.enabled = true;
      text.outlineSettings.fill.color = CREAM;
      text.outlineSettings.size = 0.2; // a strength from 0 to 1, not a length
      text.horizontalAlignment = HorizontalAlignment.Center;
      text.verticalAlignment = VerticalAlignment.Center;
      const box = text.getBoundingBox();
      const width = Math.max(TAG_H, box.right - box.left + 2 * TAG_PAD);

      const pillSo = createChildSceneObjectWithParentLayer("Pill", root);
      const pill = pillSo.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      pill.initialize();
      pill.blendMode = RoundedRectBlendMode.Normal; // the default ignores alpha
      pill.size = new vec2(width, TAG_H);
      pill.cornerRadius = TAG_H / 2;
      // A dark-tinted fill: cream text needs the fill well under opacity-tag-fill.
      pill.backgroundColor = new vec4(0.12, 0.08, 0.05, OPACITY_TAG_FILL);
      pill.border = true;
      pill.borderSize = 0.25;
      pill.borderColor = CREAM;
      // Draw the word after its pill: the pill's translucent fill must not dim the word.
      text.renderOrder = pill.renderMeshVisual.renderOrder + 1;

      for (let b = 0; b < TAIL_BEADS; b++) {
        const bead = createChildSceneObjectWithParentLayer(`Tail${b}`, this.root);
        bead.setParent(root);
        const r = bead.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
        r.initialize();
        r.size = new vec2(0.6, 0.6);
        r.cornerRadius = 0.3;
        r.backgroundColor = CREAM;
      }
      root.getTransform().setLocalScale(vec3.one().uniformScale(0.6));
      this.tags.push({ root, target, t: 0, width });
    });
  }

  hideTags(): void {
    for (const tag of this.tags) tag.root.destroy();
    this.tags = [];
  }

  // zone: a free spot on the table (table frame, cm) for a relation order; its ring stays put.
  glowOn(target: HintTarget, ringTarget: HintTarget | null, zone: { x: number; d: number; r: number } | null = null): void {
    this.glowOff();
    const so = createChildSceneObjectWithParentLayer(`Glow_${target.id}`, this.root);
    const r = Math.min(target.radius, GLOW_MAX_RADIUS);
    const objRmv = target.so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (this.hullMat && objRmv && objRmv.mesh) {
      // Design system Glow, on the object itself: it shines (its own mesh drawn again on top,
      // adding warm light that breathes) and its silhouette is traced in light (the same mesh a
      // little larger, inside out, so only a rim shows). Both are children, so they follow it.
      if (!this.shineMat) {
        this.shineMat = this.hullMat.clone();
        this.shineMat.mainPass.cullMode = CullMode.Back; // the front faces, exactly over the object's own
      }
      this.setShine(this.shineMat); // its first frame breathes like the rest, not at full strength
      const shine = this.childMesh(target.so, "GlowShine", objRmv.mesh, this.shineMat, 1);
      const hull = this.childMesh(target.so, "GlowHull", objRmv.mesh, this.hullMat, HULL_SCALE);
      this.glow = { so, target, rect: null, shine, shineMat: this.shineMat, hull };
    } else {
      const rect = so.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      rect.initialize();
      rect.blendMode = RoundedRectBlendMode.Normal;
      const d = r * 2 * GLOW_SCALE;
      rect.size = new vec2(d, d);
      rect.cornerRadius = d / 2;
      rect.backgroundColor = new vec4(GLOW_BEAN.r, GLOW_BEAN.g, GLOW_BEAN.b, 1);
      this.glow = { so, target, rect, shine: null, shineMat: null, hull: null };
    }

    if (ringTarget) {
      const rso = createChildSceneObjectWithParentLayer(`Ring_${ringTarget.id}`, this.root);
      // Lies flat on the table under the container (positioned each frame in update()).
      this.ring = { so: rso, rect: this.flatRing(rso, ringTarget.radius * 2 + 3), target: ringTarget };
    } else if (zone) {
      const rso = createChildSceneObjectWithParentLayer("Ring_zone", this.root);
      const rect = this.flatRing(rso, zone.r * 2);
      const p = tableToLocal(zone.x, zone.d, 0.15);
      rso.getTransform().setLocalPosition(new vec3(p.x, p.y, p.z));
      rect.materialVariantsEnabled = false; // keep the material set below
      const rmv = rect.renderMeshVisual;
      if (rmv && rmv.mainMaterial) {
        rmv.mainMaterial.mainPass.depthTest = false;
        rmv.mainMaterial.mainPass.depthWrite = false;
        rmv.renderOrder = ZONE_RENDER_ORDER;
      }
      this.ring = { so: rso, rect, target: null };
      rso.enabled = !this.spotRingHidden;
    }
  }

  // A spot ring draws over everything, the open panel included: hide it while the panel is up.
  setSpotRingVisible(on: boolean): void {
    this.spotRingHidden = !on;
    if (this.ring && !this.ring.target) this.ring.so.enabled = on;
  }

  // The active ring: cream, brighter than the faint ground rings, flat on the table.
  private flatRing(so: SceneObject, diameter: number): RoundedRectangle {
    const ring = so.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    ring.initialize();
    ring.blendMode = RoundedRectBlendMode.Normal;
    ring.size = new vec2(diameter, diameter);
    ring.cornerRadius = diameter / 2;
    ring.backgroundColor = new vec4(0, 0, 0, 0);
    ring.border = true;
    ring.borderSize = 0.6;
    ring.borderColor = new vec4(CREAM.r, CREAM.g, CREAM.b, OPACITY_RING * 2.5); // brighter while active
    so.getTransform().setLocalRotation(quat.angleAxis(-Math.PI / 2, vec3.right()));
    return ring;
  }

  // The object's mesh again, as a child at identity (scaled), with another material.
  private childMesh(parent: SceneObject, name: string, mesh: RenderMesh, mat: Material, scale: number): SceneObject {
    const so = global.scene.createSceneObject(name);
    so.setParent(parent);
    so.layer = parent.layer;
    const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = mesh;
    rmv.mainMaterial = mat;
    so.getTransform().setLocalScale(vec3.one().uniformScale(scale));
    return so;
  }

  glowOff(): void {
    if (this.glow) {
      if (this.glow.shine && !isNull(this.glow.shine)) this.glow.shine.destroy();
      if (this.glow.hull && !isNull(this.glow.hull)) this.glow.hull.destroy();
      this.glow.so.destroy();
    }
    if (this.ring) this.ring.so.destroy();
    this.glow = null;
    this.ring = null;
  }

  clear(): void {
    this.hideTags();
    this.glowOff();
  }

  // Once per frame: follow targets, face the eye, animate.
  update(dt: number): void {
    this.clock += dt;
    const rootT = this.root.getTransform();
    const camLocal = rootT.getInvertedWorldTransform().multiplyPoint(this.camera.getTransform().getWorldPosition());

    for (const tag of this.tags) {
      tag.t = Math.min(1, tag.t + dt / 0.25);
      const s = Math.max(0.6, 0.6 + 0.4 * easeOutBack(tag.t));
      const p = tag.target.so.getTransform().getLocalPosition();
      const y = p.y + tag.target.top + TAG_GAP + TAG_H / 2;
      const x = this.clampX(p.x, y, p.z, tag.width);
      const t = tag.root.getTransform();
      t.setLocalPosition(new vec3(x, y, p.z));
      t.setLocalRotation(this.yawToward(camLocal, x, p.z));
      t.setLocalScale(vec3.one().uniformScale(s));
      // Tail beads: from under the pill down toward the object's top. The inward
      // shift is along the table's x; turn it into the tag's yawed frame.
      const yaw = Math.atan2(camLocal.x - x, camLocal.z - p.z);
      const sx = ((p.x - x) * Math.cos(yaw)) / s;
      const sz = ((p.x - x) * Math.sin(yaw)) / s;
      for (let b = 0; b < tag.root.getChildrenCount(); b++) {
        const c = tag.root.getChild(b);
        if (c.name.indexOf("Tail") !== 0) continue;
        const k = (Number(c.name.substring(4)) + 1) / (TAIL_BEADS + 1);
        c.getTransform().setLocalPosition(new vec3(sx * k, (-TAG_H / 2 - k * (TAG_GAP - 0.4)) / s, 0.05 + sz * k));
      }
    }

    if (this.ring && this.ring.target) {
      const rp = this.ring.target.so.getTransform().getLocalPosition();
      this.ring.so.getTransform().setLocalPosition(new vec3(rp.x, 0.15, rp.z));
    }

    if (this.glow) {
      // Breathes over 1.6 s (design system Glow).
      const k = 0.5 - 0.5 * Math.cos((this.clock / 1.6) * 2 * Math.PI);
      if (this.glow.shineMat) this.setShine(this.glow.shineMat);
      if (this.glow.rect) {
        // The flat fallback disc: behind the object as seen from the eye, facing it, raised clear of the table.
        const p = this.glow.target.so.getTransform().getLocalPosition();
        const toCam = camLocal.sub(p).normalize();
        const r = Math.min(this.glow.target.radius, GLOW_MAX_RADIUS);
        const top = this.glow.target.top;
        const lift = Math.max(top, r * GLOW_SCALE - top + 1);
        const gt = this.glow.so.getTransform();
        gt.setLocalPosition(p.add(new vec3(0, lift, 0)).sub(toCam.uniformScale(r + 0.5)));
        gt.setLocalRotation(quat.lookAt(toCam, vec3.up()));
        this.glow.rect.opacity = GLOW_MIN + (GLOW_MAX - GLOW_MIN) * k;
      }
    }
  }

  // Breathes over 1.6 s (design system Glow). Additive: the intensity scales the colour.
  private setShine(mat: Material): void {
    const k = 0.5 - 0.5 * Math.cos((this.clock / 1.6) * 2 * Math.PI);
    const a = SHINE_MIN + (SHINE_MAX - SHINE_MIN) * k;
    mat.mainPass.baseColor = new vec4(GLOW_BEAN.r * a, GLOW_BEAN.g * a, GLOW_BEAN.b * a, 1);
  }

  // Yaw only: the tag stays upright and turns to face the eye.
  private yawToward(camLocal: vec3, x: number, z: number): quat {
    return quat.angleAxis(Math.atan2(camLocal.x - x, camLocal.z - z), vec3.up());
  }

  // Shift a tag inward (toward the table's centre line) until it is in view, at most MAX_CLAMP cm.
  private clampX(x: number, y: number, z: number, width: number): number {
    const rootT = this.root.getTransform();
    const inView = (cx: number): boolean => {
      for (const sx of [-1, 1]) {
        const w = rootT.getWorldTransform().multiplyPoint(new vec3(cx + (sx * width) / 2, y, z));
        const s = this.camera.worldSpaceToScreenSpace(w);
        if (s.x < VIEW_MARGIN / 2 || s.x > 1 - VIEW_MARGIN / 2) return false;
      }
      return true;
    };
    if (inView(x)) return x;
    const dir = x > 0 ? -1 : 1;
    for (let shift = 0.5; shift <= MAX_CLAMP; shift += 0.5) {
      if (inView(x + dir * shift)) return x + dir * shift;
    }
    return x + dir * MAX_CLAMP;
  }
}
