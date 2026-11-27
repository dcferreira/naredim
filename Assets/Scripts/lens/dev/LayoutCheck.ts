// Dev-only: logs how much of each table item is inside the camera's view.
// For each RenderMeshVisual under the root it projects the 8 corners of the
// world AABB and prints the worst-case margin to the screen edge, in percent
// of the screen and in cm at that corner's distance. Negative = clipped.
// Runs a few frames after start (after TablePlacer). Not part of the lens flow.

@component
export class LayoutCheck extends BaseScriptComponent {
  @input
  camera: Camera;

  @input
  @hint("Seconds after start before measuring")
  delay: number = 0.5;

  onAwake(): void {
    const ev = this.createEvent("DelayedCallbackEvent");
    ev.bind(() => this.measure());
    this.createEvent("OnStartEvent").bind(() => ev.reset(this.delay));
  }

  private measure(): void {
    const camT = this.camera.getSceneObject().getTransform();
    const camPos = camT.getWorldPosition();
    const halfV = this.camera.fov / 2;
    const halfH = Math.atan(Math.tan(halfV) * this.camera.aspect);
    const lines: string[] = [];
    this.walk(this.getSceneObject(), (so) => {
      const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      const skip = ["Table", "GroundRing", "GlowHull", "GlowShine"]; // the table itself, faint rings, hint glow
      if (!rmv || skip.indexOf(so.name) >= 0 || !so.isEnabledInHierarchy) return; // hidden pieces don't count either
      const mn = rmv.worldAabbMin();
      const mx = rmv.worldAabbMax();
      let worst = 1;
      let worstCm = 1e9;
      for (const x of [mn.x, mx.x])
        for (const y of [mn.y, mx.y])
          for (const z of [mn.z, mx.z]) {
            const w = new vec3(x, y, z);
            const s = this.camera.worldSpaceToScreenSpace(w); // 0..1, (0,0) top-left
            const m = Math.min(s.x, 1 - s.x, s.y, 1 - s.y);
            const dist = w.distance(camPos);
            // margin in screen fraction → approximate cm at that depth
            const cm = m * 2 * dist * Math.tan(m === s.x || m === 1 - s.x ? halfH : halfV);
            if (m < worst) worst = m;
            if (cm < worstCm) worstCm = cm;
          }
      const c = this.camera.worldSpaceToScreenSpace(so.getTransform().getWorldPosition());
      lines.push(
        `${so.name}=${(worst * 100).toFixed(1)}%/${worstCm.toFixed(1)}cm@(${c.x.toFixed(3)},${c.y.toFixed(3)})`,
      );
    });
    print(`[naredim] layout margins: ${lines.join(" ")}`);
  }

  private walk(so: SceneObject, fn: (so: SceneObject) => void): void {
    fn(so);
    for (let i = 0; i < so.getChildrenCount(); i++) this.walk(so.getChild(i), fn);
  }
}
