// The Naredim wordmark (design.md §3 start and end): it floats above the plate,
// fades in, bobs gently, and fades out. Its texture is made from
// Assets/Art/naredim-wordmark.svg (the design system's logo).
import { HOME } from "../../core/layout";
import { tableToLocal } from "../../core/tableFrame";
import { fadeStep } from "../../art/artMath";
import { unitQuad } from "./quad";

const WIDTH = 24; // cm
const ASPECT = 194 / 512; // the texture's height / width
const BASE_ABOVE_TABLE = 3; // cm, its lower edge over the plate (fits the device view)
const FADE_IN = 0.4;
const FADE_OUT = 0.5;
const BOB_CM = 0.4;
const BOB_SECONDS = 2.4;

export class Wordmark {
  private so: SceneObject | null = null;
  private material: Material | null = null;
  private target = 0; // 0 hidden, 1 shown
  private alpha = 0;
  private clock = 0;
  private home = vec3.zero(); // root-local, the wordmark's centre over the plate

  constructor(
    private root: SceneObject,
    private camera: Camera,
  ) {
    let mat: Material | null = null;
    try {
      mat = requireAsset("../../../Wordmark.mat") as Material;
    } catch {
      print(`[naredim] WARNING wordmark material not found; no wordmark`);
      return;
    }
    const so = global.scene.createSceneObject("Wordmark");
    so.setParent(root);
    so.layer = root.layer;
    const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = unitQuad();
    this.material = mat.clone();
    rmv.mainMaterial = this.material;
    const h = WIDTH * ASPECT;
    const p = tableToLocal(HOME.plate.x, HOME.plate.d, BASE_ABOVE_TABLE + h / 2);
    this.home = new vec3(p.x, p.y, p.z);
    const t = so.getTransform();
    t.setLocalPosition(this.home);
    t.setLocalScale(new vec3(WIDTH, h, 1));
    so.enabled = false;
    this.so = so;
    this.apply();
  }

  show(): void {
    this.target = 1;
    if (this.so) this.so.enabled = true;
  }

  hide(): void {
    this.target = 0;
  }

  update(dt: number): void {
    if (!this.so || !this.so.enabled) return;
    this.clock += dt;
    this.alpha = fadeStep(this.alpha, this.target, dt, FADE_IN, FADE_OUT);
    if (this.alpha <= 0 && this.target === 0) {
      this.so.enabled = false;
      return;
    }
    const t = this.so.getTransform();
    const home = this.home;
    const bob = BOB_CM * Math.sin((this.clock / BOB_SECONDS) * 2 * Math.PI);
    t.setLocalPosition(new vec3(home.x, home.y + bob, home.z));
    // Face the eye (the root's frame is the table's).
    const eye = this.root.getTransform().getInvertedWorldTransform().multiplyPoint(this.camera.getTransform().getWorldPosition());
    t.setLocalRotation(quat.lookAt(eye.sub(home).normalize(), vec3.up()));
    this.apply();
  }

  private apply(): void {
    if (this.material) this.material.mainPass.baseColor = new vec4(1, 1, 1, this.alpha);
  }
}
