// Places the Naredim root once, relative to the head (design.md §2).
// The maths lives in core/tableFrame.ts; this only reads the camera and
// writes the root transform.
import { rootPose } from "../core/tableFrame";

@component
export class TablePlacer extends BaseScriptComponent {
  @input
  @hint("The world camera (Camera Object)")
  camera: Camera;

  private placed = false;

  onAwake(): void {
    // Place on the first frame, so device tracking has written a head pose.
    this.createEvent("UpdateEvent").bind(() => {
      if (this.placed) return;
      this.placed = true;
      this.place();
    });
  }

  private place(): void {
    const camT = this.camera.getSceneObject().getTransform();
    const p = camT.getWorldPosition();
    const look = camT.back; // a camera looks down its local -Z
    const pose = rootPose({ x: p.x, y: p.y, z: p.z }, { x: look.x, y: look.y, z: look.z });
    const t = this.getSceneObject().getTransform();
    t.setWorldPosition(new vec3(pose.position.x, pose.position.y, pose.position.z));
    t.setWorldRotation(quat.angleAxis(pose.yawRad, vec3.up()));
    print(
      `[naredim] table placed at ${pose.position.x.toFixed(1)}, ${pose.position.y.toFixed(1)}, ` +
        `${pose.position.z.toFixed(1)} yaw ${((pose.yawRad * 180) / Math.PI).toFixed(1)}; ` +
        `camera fov ${this.camera.fov.toFixed(4)} aspect ${this.camera.aspect.toFixed(4)}`,
    );
  }
}
