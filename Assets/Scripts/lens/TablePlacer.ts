// Places the Naredim root relative to the head (design.md §2), then locks it.
// The maths lives in core/tableFrame.ts; this only reads the camera and
// writes the root transform.
import { rootPose } from "../core/tableFrame";

const SETTLE_SECONDS = 0.5;
const SETTLE_FRAMES = 10; // and at least this many frames: one long first frame must not lock it

@component
export class TablePlacer extends BaseScriptComponent {
  @input
  @hint("The world camera (Camera Object)")
  camera: Camera;

  private elapsed = 0;
  private frames = 0;
  private locked = false;

  onAwake(): void {
    // Follow the head for the first SETTLE_SECONDS, then lock. Placing on the very
    // first frame alone raced the preview: once it read an unconfigured camera
    // (fov 1.161) and put the table 9 m behind the viewer. Pop-in hides the follow.
    this.createEvent("UpdateEvent").bind(() => {
      if (this.locked) return;
      this.elapsed += getDeltaTime();
      this.frames++;
      const last = this.elapsed >= SETTLE_SECONDS && this.frames >= SETTLE_FRAMES;
      this.place(last);
      this.locked = last;
    });
  }

  private place(log: boolean): void {
    const camT = this.camera.getSceneObject().getTransform();
    const p = camT.getWorldPosition();
    const look = camT.back; // a camera looks down its local -Z
    const pose = rootPose({ x: p.x, y: p.y, z: p.z }, { x: look.x, y: look.y, z: look.z });
    const t = this.getSceneObject().getTransform();
    t.setWorldPosition(new vec3(pose.position.x, pose.position.y, pose.position.z));
    t.setWorldRotation(quat.angleAxis(pose.yawRad, vec3.up()));
    if (!log) return;
    print(
      `[naredim] table placed at ${pose.position.x.toFixed(1)}, ${pose.position.y.toFixed(1)}, ` +
        `${pose.position.z.toFixed(1)} yaw ${((pose.yawRad * 180) / Math.PI).toFixed(1)}; ` +
        `camera fov ${this.camera.fov.toFixed(4)} aspect ${this.camera.aspect.toFixed(4)}`,
    );
  }
}
