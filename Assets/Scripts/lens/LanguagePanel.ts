// The language panel (design.md §2, §3 step 8; placed where it fits the device view):
// four UI Kit language buttons in a 2 x 2 grid with a narrow column of two level
// buttons on its left, over a rounded backing, joined to the gear
// by a thread of cream beads. The hosts are authored in the scene; this script
// attaches the UI Kit components and reports picks. It holds no rules: the
// director decides when it opens and what a pick does.
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import type { ElementContent } from "UIKit.lspkg/Scripts/Components/Content/ElementContent";
import { GridLayout } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridLayout";
import { GridItem } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridItem";
import { CanvasController } from "UIKit.lspkg/Scripts/Utility/CanvasController";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { RoundedRectangleVisual } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleVisual";
import type { Lang, Level } from "../core/orders";
import { easeOutBack } from "./Tween";

const LANG_ORDER: Lang[] = ["en", "sl", "pt", "de"];
// Labels are always in their own language (design system, LanguagePanel).
const LABELS: Record<Lang, string> = { en: "English", sl: "Slovenščina", pt: "Português", de: "Deutsch" };
// Levels are numbers: the same in every language.
const LEVELS: Level[] = [1, 2];

const BUTTON_W = 10;
const BUTTON_H = 6.5;
const GAP = 2;
const LEVEL_W = 5; // the level column, left of the languages: wider, not taller, so the panel fits the view
const GRID_W = LEVEL_W + 2 * BUTTON_W + 2 * GAP;
const GRID_H = 2 * BUTTON_H + GAP;
const PANEL_W = GRID_W + 2;
const PANEL_H = GRID_H + 2;
const LANG_ONLY_W = 2 * BUTTON_W + GAP + 2; // the panel before the level column: its right edge stays put
const LAYER_Z = 0.1; // depth separation: backing, then the button layer
const BEADS = 5;
const BEAD_CM = 0.8;

// Design-system colours (design/naredim-ds tokens.json).
const CREAM = new vec4(1, 0xf4 / 255, 0xdc / 255, 1);
const GEAR_MID = new vec4(0x7a / 255, 0x3c / 255, 0xdc / 255, 1);
const OPACITY_PANEL_FILL = 0.16;
const OPACITY_TAG_FILL = 0.38; // the most a fill may carry under cream text
const BEAN_MID = new vec4(1, 0x84 / 255, 0x18 / 255, 1);
const BEAN_LIGHT = new vec4(1, 0xbe / 255, 0x3a / 255, 1);
const BEAN_RIM = new vec4(1, 0xe6 / 255, 0xa0 / 255, 1);
const REPEAT_MID = new vec4(0x16 / 255, 0x62 / 255, 0xd8 / 255, 1);
const REPEAT_LIGHT = new vec4(0x38 / 255, 0x96 / 255, 0xf4 / 255, 1);
const REPEAT_RIM = new vec4(0x90 / 255, 0xd0 / 255, 1, 1);
const CLEAR = new vec4(0, 0, 0, 0);
const RING_CM = 0.5; // the thinnest stroke that holds on a lit table
const LABEL_SHARE = 0.8; // the longest language name spans this much of its button (big, arm's-length labels)

// The panel grows from the gear in 220 ms (ease-out-back) and shrinks back in 150 ms.
const OPEN_S = 0.22;
const CLOSE_S = 0.15;
const MIN_SCALE = 0.05;

const fill = (c: vec4): vec4 => new vec4(c.r, c.g, c.b, OPACITY_TAG_FILL);

// The open curve's progress that shows scale e (on its rising part), so a reversal mid-close
// carries on from the size on screen.
function openProgressFor(e: number): number {
  let k = 0;
  while (k < 1 && easeOutBack(k) < e) k += 0.01;
  return Math.min(1, k);
}

@component
export class LanguagePanel extends BaseScriptComponent {
  @input
  @hint("Shown iff the panel is open; carries the backing, grid and thread")
  surface: SceneObject;

  @input
  backing: SceneObject;

  @input
  grid: SceneObject;

  @input
  thread: SceneObject;

  @input
  @hint("The gear puck the thread runs down to")
  gear: SceneObject;

  // Set by the director.
  onPick: ((lang: Lang) => void) | null = null;
  onPickLevel: ((level: Level) => void) | null = null;

  private uiButtons: Button[] = [];
  private levelButtons: Button[] = [];
  private labels: ElementContent[] = [];
  private levelLabels: ElementContent[] = []; // set to the language labels' size
  // Buttons whose press began on a fully open panel. The pinch that opens the panel from the
  // gear can land on the panel growing under it; only a fresh press may pick.
  private armed = new Set<Button>();
  private current: Lang = "en";
  private level: Level = 1;
  private labelsSized = false;
  private labelWidths = new Map<ElementContent, number>(); // each label measured once, at the base size
  private lastWidths = new Map<ElementContent, number>(); // the previous frame's reading, for the stability check
  private built = false;
  private home = vec3.zero(); // the surface's authored local position
  private k = 0; // 0 folded into the gear, 1 fully open
  private opening = false;
  private closing = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.animate(getDeltaTime()));
  }

  // Closed as soon as it starts shrinking: the director treats it as gone.
  isOpen(): boolean {
    return this.built && this.surface.enabled && !this.closing;
  }

  show(current: Lang, level: Level): void {
    this.build();
    if (!this.built) return;
    if (!this.surface.enabled) this.k = 0;
    else if (this.closing) this.k = openProgressFor(this.k * this.k); // reverse from the size shown
    this.closing = false;
    this.opening = true;
    this.surface.enabled = true;
    this.current = current;
    this.level = level;
    this.markCurrent();
    this.sizeLabels();
    this.pose();
  }

  hide(): void {
    if (!this.surface) return;
    if (!this.built || !this.surface.enabled) {
      this.surface.enabled = false;
      return;
    }
    // Shrink from the size shown: the close curve is k², so k = sqrt(scale).
    if (this.opening) this.k = Math.sqrt(Math.min(1, Math.max(0, easeOutBack(this.k))));
    else if (!this.closing) this.k = 1;
    this.opening = false;
    this.closing = true;
  }

  private animate(dt: number): void {
    if (!this.built || !this.surface.enabled) return;
    this.sizeLabels();
    if (this.opening) {
      this.k = Math.min(1, this.k + dt / OPEN_S);
      if (this.k >= 1) this.opening = false;
    } else if (this.closing) {
      this.k = Math.max(0, this.k - dt / CLOSE_S);
      if (this.k <= 0) {
        this.closing = false;
        this.surface.enabled = false;
        return;
      }
    } else return;
    this.pose();
  }

  // Scale and slide between the gear and the authored spot: overshoot on the way out, a plain
  // shrink on the way back.
  private pose(): void {
    const e = this.closing ? this.k * this.k : easeOutBack(this.k);
    const t = this.surface.getTransform();
    const parent = this.surface.getParent();
    const gearWorld = this.gear.getTransform().getWorldPosition();
    const gear = parent ? parent.getTransform().getInvertedWorldTransform().multiplyPoint(gearWorld) : gearWorld;
    t.setLocalPosition(vec3.lerp(gear, this.home, Math.min(1, e)));
    t.setLocalScale(vec3.one().uniformScale(Math.max(MIN_SCALE, e)));
    this.placeThread();
  }

  private build(): void {
    if (this.built) return;
    if (!this.surface || !this.backing || !this.grid || !this.thread || !this.gear) {
      print("[naredim] LanguagePanel: inputs not wired; panel disabled");
      if (this.surface) this.surface.enabled = false;
      return;
    }
    // The button hosts are the grid's children Lang_en, Lang_sl, Lang_pt, Lang_de, Level_1, Level_2.
    const hostNamed = (name: string): SceneObject | null => {
      for (let i = 0; i < this.grid.getChildrenCount(); i++) if (this.grid.getChild(i).name === name) return this.grid.getChild(i);
      return null;
    };
    const names = LANG_ORDER.map((l) => `Lang_${l}`).concat(LEVELS.map((l) => `Level_${l}`));
    const missing = names.filter((n) => !hostNamed(n));
    if (missing.length > 0) {
      print(`[naredim] LanguagePanel: no ${missing.join(", ")} under Grid; panel disabled`);
      this.surface.enabled = false;
      return;
    }
    const hosts = LANG_ORDER.map((l) => hostNamed(`Lang_${l}`) as SceneObject);
    const levelHosts = LEVELS.map((l) => hostNamed(`Level_${l}`) as SceneObject);
    this.built = true;
    // The level column widens the panel to the left; the right edge (and the thread) stay put.
    const st = this.surface.getTransform();
    this.home = st.getLocalPosition().add(st.getLocalRotation().multiplyVec3(new vec3(-(PANEL_W - LANG_ONLY_W) / 2, 0, 0)));
    new CanvasController(this.surface).ensure(new vec2(PANEL_W, PANEL_H));

    const backing = this.backing.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    backing.initialize();
    backing.blendMode = RoundedRectBlendMode.Normal; // the default ignores alpha
    backing.size = new vec2(PANEL_W, PANEL_H);
    backing.cornerRadius = 5;
    backing.backgroundColor = new vec4(GEAR_MID.r, GEAR_MID.g, GEAR_MID.b, OPACITY_PANEL_FILL);
    backing.border = true;
    backing.borderSize = 0.25;
    backing.borderColor = CREAM;

    this.grid.getTransform().setLocalPosition(new vec3(0, 0, LAYER_Z));
    const layout = this.grid.createComponent(GridLayout.getTypeName()) as GridLayout;
    layout.width = GRID_W;
    layout.height = GRID_H;
    // Children in order: Level_1, Lang_en, Lang_sl, Level_2, Lang_pt, Lang_de.
    layout.templateColumns = `${LEVEL_W}fr ${BUTTON_W}fr ${BUTTON_W}fr`;
    layout.templateRows = "1fr 1fr";
    layout.columnGap = GAP;
    layout.rowGap = GAP;

    hosts.forEach((host, i) => {
      const lang = LANG_ORDER[i];
      const { button, content } = this.addButton(host, LABELS[lang], BUTTON_W); // "on" marks the current language
      this.labels.push(content);
      button.onTriggerUp.add(() => {
        if (!this.pressCounts(button)) return;
        print(`[naredim] panel pick ${lang}`);
        if (this.onPick) this.onPick(lang);
      });
      this.uiButtons.push(button);
    });
    levelHosts.forEach((host, i) => {
      const level = LEVELS[i];
      const { button, content } = this.addButton(host, `${level}`, LEVEL_W); // "on" marks the current level
      this.levelLabels.push(content);
      button.onTriggerUp.add(() => {
        if (!this.pressCounts(button)) return;
        print(`[naredim] panel pick level ${level}`);
        if (this.onPickLevel) this.onPickLevel(level);
      });
      this.levelButtons.push(button);
    });
    layout.markDirty(); // Grid has no refreshChildren(): re-run layout over the new items

    for (let i = 0; i < BEADS; i++) {
      const bead = createChildSceneObjectWithParentLayer(`Bead${i}`, this.thread);
      const r = bead.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      r.initialize();
      r.size = new vec2(BEAD_CM, BEAD_CM);
      r.cornerRadius = BEAD_CM / 2;
      r.backgroundColor = CREAM;
    }
    // Authored enabled so every component initializes on a live host; closed at start.
    this.surface.enabled = false;
  }

  private addButton(host: SceneObject, label: string, width: number): { button: Button; content: ElementContent } {
    host.createComponent(GridItem.getTypeName());
    const button = host.createComponent(Button.getTypeName()) as Button;
    button.setVariant({ theme: "System3", shape: "Rectangle", style: "Secondary" });
    button.size = new vec3(width, BUTTON_H, 1);
    button.setIsToggleable(true);
    button.initialize();
    this.style(button);
    button.onTriggerDown.add(() => {
      if (this.opening || this.closing) this.armed.delete(button);
      else this.armed.add(button);
    });
    const content = addContentToElement(host, { text: label, textSize: 36 });
    content.useTextColorOverride = true;
    content.textColorOverride = CREAM;
    return { button, content };
  }

  // A release picks only if its press began on the open panel, and not while it shrinks away.
  private pressCounts(button: Button): boolean {
    const armed = this.armed.has(button);
    this.armed.delete(button);
    if (armed && !this.closing) return true;
    print(`[naredim] panel press ignored: ${armed ? "the panel is closing" : "it began before the panel was open"}`);
    this.markCurrent(); // UI Kit has already toggled the button on this release: undo it
    return false;
  }

  // "On" marks the current language and level, and nothing else.
  private markCurrent(): void {
    this.uiButtons.forEach((b, i) => (b.isOn = LANG_ORDER[i] === this.current));
    this.levelButtons.forEach((b, i) => (b.isOn = LEVELS[i] === this.level));
  }

  // All four labels share one type size (mixed sizes in a 2 x 2 grid read as a bug), set so the
  // longest name spans LABEL_SHARE of its button; the shorter names come out narrower at the same
  // height. UI Kit builds the text only once its host is enabled, so on the first open this
  // measures each label as it appears, and sets the size when all four have steady widths.
  private sizeLabels(): void {
    if (this.labelsSized || this.labels.length === 0) return;
    for (const content of this.labels) {
      if (this.labelWidths.has(content)) continue;
      let width = 0;
      try {
        const text = content.textComponent;
        const box = text ? text.getBoundingBox() : null;
        width = box ? box.right - box.left : 0;
      } catch (e) {
        width = 0; // text measurement can be rate-limited for a frame: try again next frame
      }
      // Accept a width only once it reads the same on two frames running: the first reading can
      // come from fallback metrics before the font has loaded.
      const last = this.lastWidths.get(content);
      if (width > 0 && last !== undefined && Math.abs(width - last) < 0.001) this.labelWidths.set(content, width);
      this.lastWidths.set(content, width);
    }
    if (this.labelWidths.size < this.labels.length) return;
    let widest = 0;
    this.labelWidths.forEach((w) => (widest = Math.max(widest, w)));
    const size = this.labels[0].textSize * ((LABEL_SHARE * BUTTON_W) / widest);
    for (const content of this.labels.concat(this.levelLabels)) content.textSize = size; // the level digits too
    this.labelsSized = true;
  }

  // Design-system faces: idle is a clear fill with a cream ring, the aimed button is filled in
  // repeat, the current language in bean.
  private style(button: Button): void {
    const v = button.visual as RoundedRectangleVisual;
    if (!v) return;
    v.defaultBaseType = "Color";
    v.hoveredBaseType = "Color";
    v.triggeredBaseType = "Color";
    v.toggledDefaultBaseType = "Color";
    v.toggledHoveredBaseType = "Color";
    v.toggledTriggeredBaseType = "Color";
    v.defaultBorderType = "Color";
    v.hoveredBorderType = "Color";
    v.triggeredBorderType = "Color";
    v.toggledDefaultBorderType = "Color";
    v.toggledHoveredBorderType = "Color";
    v.toggledTriggeredBorderType = "Color";
    v.defaultBorderSize = RING_CM;
    v.hoveredBorderSize = RING_CM;
    v.triggeredBorderSize = RING_CM;
    v.toggledDefaultBorderSize = RING_CM;
    v.toggledHoveredBorderSize = RING_CM;
    v.toggledTriggeredBorderSize = RING_CM;

    v.baseDefaultColor = CLEAR;
    v.borderDefaultColor = CREAM;
    v.baseHoveredColor = fill(REPEAT_MID);
    v.borderHoveredColor = REPEAT_LIGHT;
    v.baseTriggeredColor = fill(REPEAT_MID);
    v.borderTriggeredColor = REPEAT_RIM;
    v.baseToggledDefaultColor = fill(BEAN_MID);
    v.borderToggledDefaultColor = BEAN_MID;
    v.baseToggledHoveredColor = fill(BEAN_MID);
    v.borderToggledHoveredColor = BEAN_LIGHT;
    v.baseToggledTriggeredColor = fill(BEAN_MID);
    v.borderToggledTriggeredColor = BEAN_RIM;
  }

  // Beads run from the panel's bottom-right corner down to the top of the gear.
  private placeThread(): void {
    const t = this.thread.getTransform();
    const surfaceT = this.surface.getTransform();
    const from = surfaceT.getWorldTransform().multiplyPoint(new vec3(PANEL_W / 2 - 3, -PANEL_H / 2, 0));
    const to = this.gear.getTransform().getWorldPosition().add(new vec3(0, 1, 0));
    const inv = t.getInvertedWorldTransform();
    for (let i = 0; i < this.thread.getChildrenCount(); i++) {
      const k = (i + 1) / (BEADS + 1);
      const p = vec3.lerp(from, to, k);
      this.thread.getChild(i).getTransform().setLocalPosition(inv.multiplyPoint(p));
    }
  }
}
