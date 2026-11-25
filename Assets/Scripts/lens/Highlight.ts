// Hover highlight for anything you can aim at (brief: "targets are big and
// highlight when aimed at"). Clones the object's material so tinting one
// object never recolours another that shares the asset.

const LIFT = 0.18; // how far the colour moves toward white on hover
const GROW = 1.06; // hover for vertex-coloured art, whose material has no base colour

export class Highlight {
  private material: Material | null = null;
  private base: vec4 | null = null;
  private transform: Transform | null = null;
  private baseScale: vec3 | null = null;
  private on = false;

  constructor(so: SceneObject) {
    const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!rmv || !rmv.mainMaterial) return;
    const tint = rmv.mainMaterial.mainPass.baseColor;
    if (tint) {
      this.material = rmv.mainMaterial.clone();
      rmv.mainMaterial = this.material;
      this.base = this.material.mainPass.baseColor;
    } else {
      // The baked cel art carries its colour in the vertices: grow a little instead.
      this.transform = so.getTransform();
      this.baseScale = this.transform.getLocalScale();
    }
  }

  set(on: boolean): void {
    if (on === this.on) return;
    if (this.transform && this.baseScale) {
      this.on = on;
      this.transform.setLocalScale(on ? this.baseScale.uniformScale(GROW) : this.baseScale);
      return;
    }
    if (!this.material || !this.base) return;
    this.on = on;
    const b = this.base;
    this.material.mainPass.baseColor = on
      ? new vec4(b.x + (1 - b.x) * LIFT, b.y + (1 - b.y) * LIFT, b.z + (1 - b.z) * LIFT, b.w)
      : b;
  }
}

// A box collider fitted to a unit-size primitive mesh, padded by padCm on
// every side. The collider lives in the object's local (scaled) space, so the
// padding is divided by the object's scale.
export function fitBoxCollider(so: SceneObject, padCm: number): ColliderComponent {
  let collider = so.getComponent("Physics.ColliderComponent") as ColliderComponent;
  if (!collider) collider = so.createComponent("Physics.ColliderComponent") as ColliderComponent;
  const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  const s = so.getTransform().getLocalScale();
  const mn = rmv ? rmv.localAabbMin() : new vec3(-0.5, -0.5, -0.5);
  const mx = rmv ? rmv.localAabbMax() : new vec3(0.5, 0.5, 0.5);
  // The box is centred on the object's origin, so size it by the furthest extent
  // on each axis: an off-centre part (the cup's handle) stays inside it.
  const half = (a: number, b: number) => Math.max(Math.abs(a), Math.abs(b));
  const shape = Shape.createBoxShape();
  shape.size = new vec3(
    2 * half(mn.x, mx.x) + (2 * padCm) / s.x,
    2 * half(mn.y, mx.y) + (2 * padCm) / s.y,
    2 * half(mn.z, mx.z) + (2 * padCm) / s.z,
  );
  collider.shape = shape;
  return collider;
}
