// Hover highlight for anything you can aim at (brief: "targets are big and
// highlight when aimed at"). Clones the object's material so tinting one
// object never recolours another that shares the asset.

const LIFT = 0.18; // how far the colour moves toward white on hover

export class Highlight {
  private material: Material | null = null;
  private base: vec4 | null = null;
  private on = false;

  constructor(so: SceneObject) {
    const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!rmv || !rmv.mainMaterial) return;
    this.material = rmv.mainMaterial.clone();
    rmv.mainMaterial = this.material;
    this.base = this.material.mainPass.baseColor;
  }

  set(on: boolean): void {
    if (on === this.on || !this.material || !this.base) return;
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
  const shape = Shape.createBoxShape();
  shape.size = new vec3(
    mx.x - mn.x + (2 * padCm) / s.x,
    mx.y - mn.y + (2 * padCm) / s.y,
    mx.z - mn.z + (2 * padCm) / s.z,
  );
  collider.shape = shape;
  return collider;
}
