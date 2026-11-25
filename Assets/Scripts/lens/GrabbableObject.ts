// One grabbable table object (design.md §4). Translates IK grab/release into
// session inputs and carries out the session's movement commands. No rules here:
// which drop counts, and where an object ends up, is the session's call.
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { InteractableManipulation } from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation";
import { localToTable, tableToLocal } from "../core/tableFrame";
import { Highlight, fitBoxCollider } from "./Highlight";

const GLIDE_SECONDS = 0.8;

@component
export class GrabbableObject extends BaseScriptComponent {
  @input
  @hint("Object id: apple | cup | spoon | plate | bowl")
  objectId: string;

  @input
  @hint("Collider padding beyond the mesh, cm (design §4: 1, more for apple and spoon)")
  colliderPad: number = 1;

  // Set by the director.
  onGrab: ((id: string) => void) | null = null;
  onRelease: ((id: string, x: number, d: number) => void) | null = null;

  private restY = 0;
  private homeX = 0;
  private homeD = 0;
  private homeRot: quat;
  private authoredRot: quat; // the mesh's own authored rotation, kept under the home yaw
  private interactable: Interactable;
  private manipulation: InteractableManipulation;
  private highlight: Highlight;
  private held = false;
  private groundRing: SceneObject | null = null; // grounds the object at rest; hidden in the hand or standing
  private glideFrom: vec3 | null = null;
  private glideTo: vec3 | null = null;
  private glideT = 0;

  onAwake(): void {
    const so = this.getSceneObject();
    const t = so.getTransform();
    const p = t.getLocalPosition();
    this.restY = p.y;
    const home = localToTable({ x: p.x, y: p.y, z: p.z });
    this.homeX = home.x;
    this.homeD = home.d;
    this.homeRot = t.getLocalRotation();
    this.authoredRot = this.homeRot;

    fitBoxCollider(so, this.colliderPad);
    this.interactable =
      (so.getComponent(Interactable.getTypeName()) as Interactable) ||
      (so.createComponent(Interactable.getTypeName()) as Interactable);
    this.interactable.targetingMode = 3; // direct + indirect (ray / mouse)
    this.interactable.enableInstantDrag = true; // a manipulation host needs it, or it never moves
    this.manipulation =
      (so.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation) ||
      (so.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation);
    this.highlight = new Highlight(so);

    this.createEvent("OnStartEvent").bind(() => {
      this.manipulation.setCanRotate(false);
      this.manipulation.setCanScale(false);
      this.interactable.onHoverEnter.add(() => this.highlight.set(true));
      this.interactable.onHoverExit.add(() => this.highlight.set(this.held));
      this.manipulation.onManipulationStart.add(() => {
        this.held = true;
        this.showRing(false);
        this.glideFrom = null;
        this.highlight.set(true);
        print(`[naredim] grab ${this.objectId}`);
        if (this.onGrab) this.onGrab(this.objectId);
      });
      this.manipulation.onManipulationEnd.add(() => this.release());
    });
    this.createEvent("UpdateEvent").bind(() => this.update());
  }

  // Home pose in the table frame. The director sets it from core's layout
  // (homeFor(level) and HOME_ROTATION_DEG: yaw about the table's up axis, degrees).
  // place: false only records it, for the next glideHome (a level change glides there).
  setHome(x: number, d: number, yawDeg: number = 0, place: boolean = true): void {
    this.homeX = x;
    this.homeD = d;
    this.homeRot = quat.angleAxis((yawDeg * Math.PI) / 180, vec3.up()).multiply(this.authoredRot);
    if (place) this.placeAt(x, d);
  }

  // Instantly place on the table at (x, d), at rest height plus lift (e.g. on the plate).
  // standTiltDeg: stand the object up on its long (local X) axis, leaning that
  // many degrees from vertical (the spoon in the cup, design §4).
  placeAt(x: number, d: number, lift: number = 0, standTiltDeg?: number): void {
    if (this.held) return;
    this.glideFrom = null;
    const t = this.getSceneObject().getTransform();
    const l = tableToLocal(x, d, this.restY + lift);
    t.setLocalPosition(new vec3(l.x, l.y, l.z));
    this.showRing(standTiltDeg === undefined);
    t.setLocalRotation(
      standTiltDeg === undefined
        ? this.homeRot
        : this.homeRot.multiply(quat.angleAxis(((90 - standTiltDeg) * Math.PI) / 180, vec3.forward())),
    );
  }

  isHeld(): boolean {
    return this.held;
  }

  // Current position in the table frame.
  tablePos(): { x: number; d: number } {
    const p = this.getSceneObject().getTransform().getLocalPosition();
    return localToTable({ x: p.x, y: p.y, z: p.z });
  }

  getRestY(): number {
    return this.restY;
  }

  private showRing(on: boolean): void {
    if (!this.groundRing) {
      const so = this.getSceneObject();
      for (let i = 0; i < so.getChildrenCount(); i++) if (so.getChild(i).name === "GroundRing") this.groundRing = so.getChild(i);
    }
    if (this.groundRing) this.groundRing.enabled = on;
  }

  glideHome(): void {
    if (this.held) return; // never fight IK while the object is in the hand
    const t = this.getSceneObject().getTransform();
    const l = tableToLocal(this.homeX, this.homeD, this.restY);
    this.glideFrom = t.getLocalPosition();
    this.glideTo = new vec3(l.x, l.y, l.z);
    this.glideT = 0;
    t.setLocalRotation(this.homeRot);
    this.showRing(true); // back to lying flat at home
  }

  setGrabbable(on: boolean): void {
    this.interactable.enabled = on;
    this.manipulation.enabled = on;
    if (!on) this.highlight.set(false);
  }

  private release(): void {
    this.held = false;
    this.showRing(true);
    this.highlight.set(false);
    const t = this.getSceneObject().getTransform();
    const p = t.getLocalPosition();
    // design §4: lands straight below the release point, keeping its home rotation
    t.setLocalPosition(new vec3(p.x, this.restY, p.z));
    t.setLocalRotation(this.homeRot);
    const at = localToTable({ x: p.x, y: p.y, z: p.z });
    print(`[naredim] release ${this.objectId} x ${at.x.toFixed(1)} d ${at.d.toFixed(1)}`);
    if (this.onRelease) this.onRelease(this.objectId, at.x, at.d);
  }

  private update(): void {
    if (!this.glideFrom || !this.glideTo) return;
    if (this.held) {
      this.glideFrom = null;
      return;
    }
    this.glideT = Math.min(1, this.glideT + getDeltaTime() / GLIDE_SECONDS);
    const e = 1 - Math.pow(1 - this.glideT, 3); // ease-out cubic
    this.getSceneObject().getTransform().setLocalPosition(vec3.lerp(this.glideFrom, this.glideTo, e));
    if (this.glideT >= 1) this.glideFrom = null;
  }
}
