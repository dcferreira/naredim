// The one adapter between the core session and the scene (design.md §3).
// Lens events → session inputs; session commands → scene effects.
// Rules live in core/; this file only translates and animates.
import type { ClipRef, Command } from "../core/commands";
import { FIXTURE_R, FIXTURES, HOME_ROTATION_DEG, RESTART_PUCK, homeFor } from "../core/layout";
import { NOUNS, OBJECT_IDS } from "../core/orders";
import type { Lang, Level, ObjectId } from "../core/orders";
import { createSession } from "../core/session";
import type { Input, Session, SessionState } from "../core/session";
import { tableToLocal } from "../core/tableFrame";
import { AUDIO_CLIPS } from "./audioClips";
import { GrabbableObject } from "./GrabbableObject";
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { Hints } from "./Hints";
import { Wordmark } from "./art/Wordmark";
import type { HintTarget } from "./Hints";
import { LanguagePanel } from "./LanguagePanel";
import { PuckButton } from "./PuckButton";
import { Tweens, easeOutBack, hopOffset } from "./Tween";

// Visual lift (cm) of an object resting on or in a container. Presentation
// only: core decides WHERE in x, d; this decides how high it sits. Proxy-mesh
// numbers, set from the real meshes.
// From the built meshes (art/artMath.ts): the plate's well is 1.05 cm above the
// table, the bowl's inner floor 0.9 cm.
const ON_PLATE_LIFT = 1.05;
const IN_BOWL_LIFT = 0.9;
const IN_CUP_LIFT = 9;
const CONTAINER_REACH: Partial<Record<ObjectId, number>> = { plate: 13, bowl: 7.5, cup: 3.5 };

// Pop-in: 9 items, 0.6 s in total (design §3): 8 staggers of 0.03 s + 0.36 s each.
const POP_STAGGER = 0.03;
const POP_EACH = 0.36;

// Sparkle (design system): a burst of star, cream and pink dots, 0.9 s, outward with a lift.
const SPARKLE_COLOURS = [new vec4(1, 0xd2 / 255, 0x3a / 255, 1), new vec4(1, 0xf4 / 255, 0xdc / 255, 1), new vec4(1, 0x4e / 255, 0x98 / 255, 1)];
const SPARKLE_DOTS = 10;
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

  @input
  @hint("The language panel (Naredim/LanguagePanel)")
  panel: LanguagePanel;

  @input
  @hint("Parent for word tags, glow and ring (Naredim/Hints)")
  hintsRoot: SceneObject;

  @input
  camera: Camera;

  private session: Session;
  private objects: Partial<Record<ObjectId, GrabbableObject>> = {};
  private pucks: PuckButton[] = [];
  private restartPuck: PuckButton | null = null; // shown only after the end
  private endPucks = false; // the end set is showing: Restart in, Repeat and Slower out
  private tweens = new Tweens();
  private hints: Hints;
  private wordmark: Wordmark | null = null;
  private commandLog: Command[] = []; // every command run, in order (LEAF probe)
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

  // Read-only view for the LEAF scenarios: the core state and
  // a copy of every command run so far. No input pass-through.
  getProbe(): { state(): SessionState; log(): readonly Command[] } {
    return {
      state: () => this.session.state(),
      log: () => this.commandLog.slice(),
    };
  }

  onAwake(): void {
    this.session = createSession({ random: Math.random }); // the orders of each tier come shuffled
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  private onStart(): void {
    // Objects, from the level's home (core/layout.ts is the one source of positions).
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
      const home = homeFor(this.session.state().level)[id];
      g.setHome(home.x, home.d, HOME_ROTATION_DEG[id] ?? 0);
      g.onGrab = (o) => this.send({ type: "grab", object: o as ObjectId });
      // A release while the gear is locking objects is the panel's doing, not a drop
      // the player chose, so core settles it without scoring it as a wrong drop.
      g.onRelease = (o, x, d) => {
        if (this.lockingForPanel) print(`[naredim] release ${o} forced by the panel`);
        this.send(
          this.lockingForPanel
            ? { type: "release", object: o as ObjectId, x, d, forced: true }
            : { type: "release", object: o as ObjectId, x, d },
        );
      };
    }
    for (const id of OBJECT_IDS) if (!this.objects[id]) print(`[naredim] WARNING no GrabbableObject for ${id}`);

    // Fixtures: bean and pucks.
    this.placeFixture(this.bean, FIXTURES.bean.x, FIXTURES.bean.d);
    this.beanRestY = this.bean.getTransform().getLocalPosition().y;
    this.beanBaseScale = this.bean.getTransform().getLocalScale();
    // The face PropMeshes put on the bean (absent with the plain proxy bean: then nothing animates).
    for (let i = 0; i < this.bean.getChildrenCount(); i++) {
      const c = this.bean.getChild(i);
      if (c.name === "BeanMouth") this.beanMouth = { t: c.getTransform(), base: c.getTransform().getLocalScale() };
      if (c.name === "BeanEyeL" || c.name === "BeanEyeR") this.beanEyes.push({ t: c.getTransform(), base: c.getTransform().getLocalScale() });
    }
    for (let i = 0; i < this.buttonsRoot.getChildrenCount(); i++) {
      const so = this.buttonsRoot.getChild(i);
      const p = so.getComponent(PuckButton.getTypeName()) as PuckButton;
      if (!p) continue;
      if (p.action === "restart") this.restartPuck = p;
      else this.pucks.push(p);
      const f = p.action === "restart" ? RESTART_PUCK : (FIXTURES as Record<string, { x: number; d: number }>)[p.action];
      if (f) this.placeFixture(so, f.x, f.d);
      p.onPress = (a) => this.onPuck(a);
    }

    if (this.hintsRoot && this.camera) {
      this.hints = new Hints(this.hintsRoot, this.camera);
      this.wordmark = new Wordmark(this.hintsRoot, this.camera);
    }
    else print("[naredim] WARNING hintsRoot or camera not wired; hints disabled");
    if (this.panel) {
      this.panel.onPick = (lang) => this.onPick(lang);
      this.panel.onPickLevel = (level) => this.onPickLevel(level);
    } else print("[naredim] WARNING no language panel wired");
    this.started = true;
    this.send({ type: "start" });
  }

  private onUpdate(): void {
    if (!this.started) return;
    const dt = getDeltaTime();
    this.clock += dt;
    this.tweens.step(dt);
    this.hints?.update(dt);
    this.wordmark?.update(dt);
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
    else if (action === "gear") this.onGear();
    else if (action === "restart") this.send({ type: "restart" });
  }

  // Gear toggles the panel. Core decides whether it may open (not in intro/idle).
  private onGear(): void {
    if (!this.panel) return;
    if (this.panel.isOpen()) {
      this.send({ type: "closePanel" });
      this.closePanel();
      return;
    }
    this.send({ type: "openPanel" });
    if (!this.session.state().panelOpen) return;
    // IK would still move objects that core ignores: lock them while open. A held
    // object's manipulation ends here, synchronously (verified in preview), and its
    // release goes to core flagged forced.
    this.lockingForPanel = true;
    try {
      for (const id of OBJECT_IDS) this.objects[id]?.setGrabbable(false);
    } finally {
      this.lockingForPanel = false;
    }
    this.hints?.setSpotRingVisible(false);
    this.panel.show(this.session.state().lang, this.session.state().level);
  }

  private onPick(lang: Lang): void {
    this.send({ type: "setLanguage", lang }); // core answers with a closePanel command
    if (this.panel.isOpen()) this.closePanel(); // e.g. ignored outside an open panel
  }

  private onPickLevel(level: Level): void {
    this.send({ type: "setLevel", level }); // core answers with closePanel, glideHome and the first order
    if (this.panel.isOpen()) this.closePanel();
  }

  private closePanel(): void {
    this.panel.hide();
    this.hints?.setSpotRingVisible(true);
    for (const id of OBJECT_IDS) this.objects[id]?.setGrabbable(true);
  }

  // ---- commands ----------------------------------------------------------

  private run(cmds: Command[]): void {
    for (const c of cmds) {
      this.commandLog.push(c);
      print(`[naredim] cmd ${this.describe(c)}`);
      switch (c.type) {
        case "popIn":
          this.popIn();
          break;
        case "showWordmark":
          this.wordmark?.show(homeFor(this.session.state().level).plate);
          break;
        case "hideWordmark":
          this.wordmark?.hide();
          break;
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
          this.burst(c.object);
          break;
        case "beanHop":
          this.beanHopUntil = this.clock + 1.2;
          this.squint(1.2);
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
            if (!g) continue;
            // Home is per level: after a level change this glides to the new spot.
            const home = homeFor(this.session.state().level)[id];
            g.setHome(home.x, home.d, HOME_ROTATION_DEG[id] ?? 0, false);
            g.glideHome();
          }
          break;
        case "place":
          this.place(c.object, c.x, c.d, c.tiltDeg);
          break;
        case "showTags":
          this.hints?.showTags(
            c.objects.map((id) => this.hintTarget(id)).filter((t): t is HintTarget => t !== null),
            c.objects.filter((id) => this.objects[id]).map((id) => NOUNS[c.lang][id]),
          );
          break;
        case "hideTags":
          this.hints?.hideTags();
          break;
        case "glow": {
          const t = this.hintTarget(c.object);
          const ring = c.ring === "bean" ? this.beanTarget() : c.ring ? this.hintTarget(c.ring) : null;
          if (t) this.hints?.glowOn(t, ring, c.zone ?? null);
          break;
        }
        case "clearHints":
          this.hints?.clear();
          break;
        case "closePanel":
          if (this.panel && this.panel.isOpen()) this.closePanel();
          break;
        case "end":
          this.showEndPucks(true);
          break;
      }
    }
    // Any way out of the end (Restart, a level or a language pick) brings the play pucks back.
    if (this.endPucks && this.session.state().phase !== "ended") this.showEndPucks(false);
  }

  // At the end Repeat and Slower do nothing, so they go and Restart pops in on their spot.
  private showEndPucks(end: boolean): void {
    this.endPucks = end;
    for (const p of this.pucks) if (p.action === "repeat" || p.action === "slower") p.setShown(!end);
    const r = this.restartPuck;
    if (!r) return;
    r.setShown(end);
    if (end) {
      const t = r.getSceneObject().getTransform();
      t.setLocalScale(vec3.zero());
      this.tweens.run(POP_EACH, (k) => t.setLocalScale(vec3.one().uniformScale(Math.max(0, easeOutBack(k)))));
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
      case "showTags":
        return `showTags ${c.objects.join(",")} ${c.lang}`;
      case "glow":
        return `glow ${c.object}${c.ring ? ` ring ${c.ring}` : ""}${c.zone ? ` zone ${c.zone.x.toFixed(1)},${c.zone.d.toFixed(1)} r${c.zone.r}` : ""}`;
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
      this.tweens.run(POP_EACH, (k) => t.setLocalScale(s.uniformScale(Math.max(0, easeOutBack(k)))), i * POP_STAGGER);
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

  // The bean pulses exactly while the speech audio plays (done criterion 1):
  // a 4% squash and a 1 cm bounce, stopping the moment the audio ends.
  private animateBeanTalk(): void {
    if (!this.beanBaseScale) return;
    const talking = this.speech.isPlaying();
    if (!talking && !this.wasTalking) return; // leave scale and height to pop-in and hops
    this.wasTalking = talking;
    const t = this.bean.getTransform();
    const w = talking ? Math.abs(Math.sin(this.clock * 9)) : 0;
    // The mouth opens with each bounce and closes the moment the audio ends (design system).
    if (this.beanMouth) {
      const b = this.beanMouth.base;
      this.beanMouth.t.setLocalScale(new vec3(b.x, b.y * (1 + 2.4 * w), b.z));
    }
    const k = 1 + 0.04 * (1 - 2 * w); // squashed at the ground, stretched in the air
    t.setLocalScale(new vec3(this.beanBaseScale.x / Math.sqrt(k), this.beanBaseScale.y * k, this.beanBaseScale.z / Math.sqrt(k)));
    if (this.clock < this.beanHopUntil) return; // the hop owns the height
    const p = t.getLocalPosition();
    t.setLocalPosition(new vec3(p.x, this.beanRestY + w * 1, p.z));
  }

  private beanHopUntil = -1;

  // Footprint radius and top height of an object, from its mesh bounds and scale.
  private hintTarget(id: ObjectId): HintTarget | null {
    const g = this.objects[id];
    if (!g) return null;
    const so = g.getSceneObject();
    const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    const sc = so.getTransform().getLocalScale();
    const half = rmv ? rmv.mesh.aabbMax.sub(rmv.mesh.aabbMin).mult(sc).uniformScale(0.5) : new vec3(3, 3, 3);
    return { id, so, radius: Math.max(half.x, half.z), top: half.y };
  }

  // The bean as a ring target for "give me the X": its footprint, not the acceptance radius.
  private beanTarget(): HintTarget | null {
    if (!this.bean) return null;
    return { id: "bean", so: this.bean, radius: FIXTURE_R, top: 4 };
  }

  private wasTalking = false;
  private beanMouth: { t: Transform; base: vec3 } | null = null;
  private beanEyes: Array<{ t: Transform; base: vec3 }> = [];

  // Praise: the dot eyes squint into happy slits for a moment.
  private squint(dur: number): void {
    for (const e of this.beanEyes) {
      this.tweens.run(dur, (k) => {
        const happy = k < 0.85 ? 0.3 : 1;
        e.t.setLocalScale(new vec3(e.base.x * (happy < 1 ? 1.2 : 1), e.base.y * happy, e.base.z));
      });
    }
  }

  private burst(id: ObjectId): void {
    const g = this.objects[id];
    if (!g) return;
    const so = g.getSceneObject();
    const parent = so.getParent();
    if (!parent) return;
    const p = so.getTransform().getLocalPosition();
    const top = this.hintTarget(id)?.top ?? 3;
    for (let i = 0; i < SPARKLE_DOTS; i++) {
      const dot = createChildSceneObjectWithParentLayer("Sparkle", parent);
      const r = dot.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      r.initialize();
      r.blendMode = RoundedRectBlendMode.Normal;
      const size = i % 3 === 0 ? 1.1 : 0.7;
      r.size = new vec2(size, size);
      r.cornerRadius = size / 2;
      r.backgroundColor = SPARKLE_COLOURS[i % SPARKLE_COLOURS.length];
      const a = (i / SPARKLE_DOTS) * 2 * Math.PI + (i % 2) * 0.3;
      const reach = 5 + (i % 3) * 1.5;
      const t = dot.getTransform();
      this.tweens.run(
        0.9,
        (k) => {
          const e = 1 - Math.pow(1 - k, 2); // ease out
          t.setLocalPosition(new vec3(p.x + Math.cos(a) * reach * e, p.y + top + 1 + 4 * e, p.z + Math.sin(a) * reach * e * 0.5));
          r.opacity = 1 - k;
        },
        0,
        () => dot.destroy(),
      );
    }
  }
  private lockingForPanel = false;
}
