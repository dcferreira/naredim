// The one adapter between the core session and the scene (design.md §3).
// Lens events → session inputs; session commands → scene effects.
// Rules live in core/; this file only translates and animates.
import type { ClipRef, Command } from "../core/commands";
import { FIXTURES, HOME } from "../core/layout";
import { OBJECT_IDS } from "../core/orders";
import type { ObjectId } from "../core/orders";
import { createSession } from "../core/session";
import type { Input, Session } from "../core/session";
import { tableToLocal } from "../core/tableFrame";
import { AUDIO_CLIPS } from "./audioClips";
import { GrabbableObject } from "./GrabbableObject";
import { PuckButton } from "./PuckButton";
import { Tweens, easeOutBack, hopOffset } from "./Tween";

// Visual lift (cm) of an object resting on or in a container. Presentation
// only: core decides WHERE in x, d; this decides how high it sits. Proxy-mesh
// numbers (solid primitives), revisited with the real meshes at M3.
const ON_PLATE_LIFT = 1.5;
const IN_BOWL_LIFT = 3;
const IN_CUP_LIFT = 9;
const CONTAINER_REACH: Partial<Record<ObjectId, number>> = { plate: 13, bowl: 7.5, cup: 3.5 };

const POP_STAGGER = 0.08;
const BEAN_HOP_CM = 3;
const OBJECT_HOP_CM = 2;

@component
export class NaredimDirector extends BaseScriptComponent {
  @input
  @hint("Parent of the grabbable objects")
  objectsRoot: SceneObject;

  @input
  @hint("Parent of the Repeat / Slower / gear pucks")
  buttonsRoot: SceneObject;

  @input
  bean: SceneObject;

  @input
  @hint("Speech, spatial, on the bean")
  speech: AudioComponent;

  @input
  @hint("Chime / step chime / pop, on the bean")
  sfx: AudioComponent;

  private session: Session;
  private objects: Partial<Record<ObjectId, GrabbableObject>> = {};
  private pucks: PuckButton[] = [];
  private tweens = new Tweens();
  private beanRestY = 0;
  private beanBaseScale: vec3;
  // Speech bookkeeping, so only a natural finish of the current clip reaches core
  // (contract a). A finish is detected by polling, not setOnFinish: that callback
  // also fires when we stop or replace a clip ourselves.
  private speechClip: ClipRef | null = null;
  private speechSeenPlaying = false;
  private speechEndBy = -1; // backstop if a clip ends between two frames
  private fakeFinishAt = -1; // for clips not yet in AUDIO_CLIPS
  private clock = 0;
  private started = false;

  onAwake(): void {
    this.session = createSession();
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  private onStart(): void {
    // Objects, from HOME (core/layout.ts is the one source of positions).
    for (let i = 0; i < this.objectsRoot.getChildrenCount(); i++) {
      const so = this.objectsRoot.getChild(i);
      const g = so.getComponent(GrabbableObject.getTypeName()) as GrabbableObject;
      if (!g) continue;
      const id = g.objectId as ObjectId;
      if (OBJECT_IDS.indexOf(id) < 0) {
        print(`[naredim] WARNING unknown object id "${g.objectId}" on ${so.name}`);
        continue;
      }
      this.objects[id] = g;
      g.setHome(HOME[id].x, HOME[id].d);
      g.onGrab = (o) => this.send({ type: "grab", object: o as ObjectId });
      g.onRelease = (o, x, d) => this.send({ type: "release", object: o as ObjectId, x, d });
    }
    for (const id of OBJECT_IDS) if (!this.objects[id]) print(`[naredim] WARNING no GrabbableObject for ${id}`);

    // Fixtures: bean and pucks.
    this.placeFixture(this.bean, FIXTURES.bean.x, FIXTURES.bean.d);
    this.beanRestY = this.bean.getTransform().getLocalPosition().y;
    this.beanBaseScale = this.bean.getTransform().getLocalScale();
    for (let i = 0; i < this.buttonsRoot.getChildrenCount(); i++) {
      const so = this.buttonsRoot.getChild(i);
      const p = so.getComponent(PuckButton.getTypeName()) as PuckButton;
      if (!p) continue;
      this.pucks.push(p);
      const f = (FIXTURES as Record<string, { x: number; d: number }>)[p.action];
      if (f) this.placeFixture(so, f.x, f.d);
      p.onPress = (a) => this.onPuck(a);
    }

    this.started = true;
    this.send({ type: "start" });
  }

  private onUpdate(): void {
    if (!this.started) return;
    const dt = getDeltaTime();
    this.clock += dt;
    this.tweens.step(dt);
    this.animateBeanTalk();
    this.pollSpeech();
    this.run(this.session.tick(dt));
  }

  private send(ev: Input): void {
    this.run(this.session.input(ev));
  }

  private onPuck(action: string): void {
    if (action === "repeat") this.send({ type: "pressRepeat" });
    else if (action === "slower") this.send({ type: "pressSlower" });
    else if (action === "gear") print("[naredim] gear: language panel arrives at M2"); // no panel yet: openPanel would lock grabs
  }

  // ---- commands ----------------------------------------------------------

  private run(cmds: Command[]): void {
    for (const c of cmds) {
      print(`[naredim] cmd ${this.describe(c)}`);
      switch (c.type) {
        case "popIn":
          this.popIn();
          break;
        case "showWordmark":
        case "hideWordmark":
          break; // wordmark arrives at M3
        case "playClip":
          this.playSpeech(c.clip);
          break;
        case "playSfx":
          this.playSfx(c.sfx);
          break;
        case "stopSpeech":
          this.stopSpeech();
          break;
        case "sparkle":
          this.pulse(c.object);
          break;
        case "beanHop":
          this.hop(this.bean, this.beanRestY, BEAN_HOP_CM, 1.2);
          break;
        case "hopAll":
          for (const id of OBJECT_IDS) {
            const g = this.objects[id];
            if (g && !g.isHeld()) {
              const so = g.getSceneObject();
              // never fight the hand (contract c): a grab ends the hop for good
              this.hop(so, so.getTransform().getLocalPosition().y, OBJECT_HOP_CM, 0.6, () => g.isHeld());
            }
          }
          break;
        case "glideHome":
          for (const id of c.objects) {
            const g = this.objects[id];
            if (g) g.glideHome();
          }
          break;
        case "place":
          this.place(c.object, c.x, c.d, c.tiltDeg);
          break;
        case "showTags":
        case "hideTags":
        case "glow":
        case "clearHints":
        case "closePanel":
          break; // hint visuals and the panel arrive at M2
        case "end":
          break;
      }
    }
  }

  private describe(c: Command): string {
    switch (c.type) {
      case "playClip":
        return `playClip ${c.clip.lang}/${c.clip.id}`;
      case "playSfx":
        return `playSfx ${c.sfx}`;
      case "place":
        return `place ${c.object} ${c.x.toFixed(1)},${c.d.toFixed(1)}${c.tiltDeg !== undefined ? ` tilt ${c.tiltDeg}` : ""}`;
      case "glideHome":
        return `glideHome ${c.objects.join(",")}`;
      case "sparkle":
        return `sparkle ${c.object}`;
      default:
        return c.type;
    }
  }

  // ---- audio -------------------------------------------------------------

  private playSpeech(clip: ClipRef): void {
    this.stopSpeech();
    this.speechClip = clip;
    const track = AUDIO_CLIPS[`${clip.lang}/${clip.id}`];
    if (!track) {
      print(`[naredim] WARNING missing clip ${clip.lang}/${clip.id}; faking a 2 s clip`);
      this.fakeFinishAt = this.clock + 2;
      return;
    }
    this.speech.audioTrack = track;
    this.speech.play(1);
    this.speechEndBy = this.clock + Math.max(this.speech.duration, 2) + 0.5;
  }

  private stopSpeech(): void {
    this.speechClip = null;
    this.speechSeenPlaying = false;
    this.speechEndBy = -1;
    this.fakeFinishAt = -1;
    if (this.speech.isPlaying()) this.speech.stop(false);
  }

  // Once per frame: the current clip has finished naturally when it was seen
  // playing and no longer is (we never stop it without clearing speechClip).
  private pollSpeech(): void {
    if (!this.speechClip) return;
    if (this.fakeFinishAt >= 0) {
      if (this.clock >= this.fakeFinishAt) this.onSpeechFinished();
      return;
    }
    if (this.speech.isPlaying()) {
      this.speechSeenPlaying = true;
      return;
    }
    if (this.speechSeenPlaying || this.clock >= this.speechEndBy) this.onSpeechFinished();
  }

  private onSpeechFinished(): void {
    const clip = this.speechClip;
    this.speechClip = null;
    print(`[naredim] clipFinished ${clip.lang}/${clip.id}`);
    this.send({ type: "clipFinished", clip });
  }

  private playSfx(id: string): void {
    const track = AUDIO_CLIPS[`sfx/${id}`];
    if (!track) {
      print(`[naredim] WARNING missing sfx ${id}`);
      return;
    }
    this.sfx.audioTrack = track;
    this.sfx.play(1);
  }

  // ---- presentation ------------------------------------------------------

  private placeFixture(so: SceneObject, x: number, d: number): void {
    const t = so.getTransform();
    const l = tableToLocal(x, d, t.getLocalPosition().y);
    t.setLocalPosition(new vec3(l.x, l.y, l.z));
  }

  private place(id: ObjectId, x: number, d: number, tiltDeg?: number): void {
    const g = this.objects[id];
    if (!g) return;
    let lift = 0;
    for (const cid of ["cup", "bowl", "plate"] as ObjectId[]) {
      const reach = CONTAINER_REACH[cid];
      const c = this.objects[cid];
      if (cid === id || !reach || !c) continue;
      const p = c.tablePos();
      if (Math.hypot(x - p.x, d - p.d) <= reach) {
        lift = cid === "plate" ? ON_PLATE_LIFT : cid === "bowl" ? IN_BOWL_LIFT : IN_CUP_LIFT;
        break;
      }
    }
    g.placeAt(x, d, lift, tiltDeg);
  }

  private popIn(): void {
    const all: SceneObject[] = [];
    for (const id of OBJECT_IDS) {
      const g = this.objects[id];
      if (g) all.push(g.getSceneObject());
    }
    all.push(this.bean);
    for (const p of this.pucks) all.push(p.getSceneObject());
    all.forEach((so, i) => {
      const t = so.getTransform();
      const s = t.getLocalScale();
      t.setLocalScale(vec3.zero());
      this.tweens.run(0.6 - POP_STAGGER * 2, (k) => t.setLocalScale(s.uniformScale(Math.max(0, easeOutBack(k)))), i * POP_STAGGER);
    });
  }

  private hop(so: SceneObject, baseY: number, height: number, dur: number, cancel?: () => boolean): void {
    const t = so.getTransform();
    let cancelled = false;
    this.tweens.run(dur, (k) => {
      if (cancelled || (cancel && cancel())) {
        cancelled = true;
        return;
      }
      const p = t.getLocalPosition();
      t.setLocalPosition(new vec3(p.x, baseY + hopOffset(k, height), p.z));
    });
  }

  private pulse(id: ObjectId): void {
    const g = this.objects[id];
    if (!g) return;
    const t = g.getSceneObject().getTransform();
    const s = t.getLocalScale();
    this.tweens.run(0.5, (k) => t.setLocalScale(s.uniformScale(1 + 0.15 * Math.sin(k * Math.PI))));
  }

  // Bean bounces gently while speech is playing (design §1).
  private animateBeanTalk(): void {
    if (!this.beanBaseScale) return;
    const talking = this.speechClip !== null;
    if (!talking && !this.wasTalking) return; // leave the scale to pop-in and hops
    this.wasTalking = talking;
    const t = this.bean.getTransform();
    const k = talking ? 1 + 0.06 * Math.sin(this.clock * 14) : 1;
    t.setLocalScale(new vec3(this.beanBaseScale.x / Math.sqrt(k), this.beanBaseScale.y * k, this.beanBaseScale.z / Math.sqrt(k)));
  }

  private wasTalking = false;
}
