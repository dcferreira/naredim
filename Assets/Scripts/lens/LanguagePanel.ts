// The language panel (design.md §2, §3 step 8; placed where it fits the device view), text-free
// and in two groups (core/panelIcons.ts): a row of four UI Kit language buttons, each a flag on a
// cream plate; a thin cream divider; then a centred row of two level pills, each a cocoa bar icon.
// Over a rounded backing, joined to the gear by a thread of cream beads. The hosts are authored in
// the scene; this script attaches the UI Kit components and reports picks. It holds no rules: the
// director decides when it opens and what a pick does.
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { GridLayout } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridLayout";
import { GridItem } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridItem";
import { GridAlign } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridTypes";
import { CanvasController } from "UIKit.lspkg/Scripts/Utility/CanvasController";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { RoundedRectangleVisual } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleVisual";
import type { Lang, Level } from "../core/orders";
import { ACTIVE_SCALE, FLAG_PLATE, flagSize, LANG_H, LANG_W, LEVEL_H, LEVEL_PLATE, LEVEL_W, levelBars, PANEL, RING_CM } from "../core/panelIcons";
import { unitQuad } from "./art/quad";
import { easeOutBack } from "./Tween";

const LANG_ORDER: Lang[] = ["en", "sl", "pt", "de"];
const LEVELS: Level[] = [1, 2];

// One loader per flag (core/panelIcons.ts FLAGS). requireAsset needs a literal path to package the file.
const FLAG_TEXTURES: Record<Lang, () => Texture> = {
  en: () => requireAsset("../../Textures/Flag_of_the_United_States_256x135.png") as Texture,
  sl: () => requireAsset("../../Textures/Flag_of_Slovenia_256x128.png") as Texture,
  pt: () => requireAsset("../../Textures/Flag_of_Portugal_256x171.png") as Texture,
  de: () => requireAsset("../../Textures/Flag_of_Germany_256x154.png") as Texture,
};

const GRID_W = PANEL.langRowW;
const GRID_H = PANEL.rows.reduce((a, b) => a + b, 0);
const PANEL_W = GRID_W + 2;
const PANEL_H = GRID_H + 2;
const HOME_SHIFT = 6; // cm left of the authored spot: centred in the device view over the table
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
// The level bars' cocoa: dark on the cream plate (on the glasses a dark mark lets the room through).
const COCOA = new vec4(0x3b / 255, 0x24 / 255, 0x14 / 255, 1);
const ICON_Z = 0.15; // a button's plate sits just in front of its face, its flag or bars on that
const ICON_RENDER_ORDER = 10; // drawn after the button's translucent face, so no fill tints them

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
  private flagBase: Material | null = null;
  // Buttons whose press began on a fully open panel. The pinch that opens the panel from the
  // gear can land on the panel growing under it; only a fresh press may pick.
  private armed = new Set<Button>();
  private current: Lang = "en";
  private level: Level = 1;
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
    try {
      this.flagBase = requireAsset("../../Wordmark.mat") as Material; // unlit, textured, alpha-blended
    } catch {
      print("[naredim] WARNING flag material not found; language buttons show no flag");
    }
    const st = this.surface.getTransform();
    this.home = st.getLocalPosition().add(st.getLocalRotation().multiplyVec3(new vec3(-HOME_SHIFT, 0, 0)));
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
    // Two groups: the four languages in the top row, a divider in the middle row, the two levels
    // centred in the bottom row. Every item is placed explicitly, whatever the hosts' order.
    layout.templateColumns = `repeat(${PANEL.columns}, 1fr)`;
    layout.templateRows = PANEL.rows.map((r) => `${r}fr`).join(" ");
    layout.columnGap = PANEL.gap;
    layout.rowGap = 0;

    hosts.forEach((host, i) => {
      const lang = LANG_ORDER[i];
      const button = this.addButton(host, LANG_W, LANG_H, "Rectangle", 0, i); // "on" marks the current language
      this.addFlag(host, lang);
      button.onTriggerUp.add(() => {
        if (!this.pressCounts(button)) return;
        print(`[naredim] panel pick ${lang}`);
        if (this.onPick) this.onPick(lang);
      });
      this.uiButtons.push(button);
    });
    levelHosts.forEach((host, i) => {
      const level = LEVELS[i];
      const button = this.addButton(host, LEVEL_W, LEVEL_H, "Capsule", 2, PANEL.levelColumns[i]); // "on" marks the current level
      this.addBars(host, level);
      button.onTriggerUp.add(() => {
        if (!this.pressCounts(button)) return;
        print(`[naredim] panel pick level ${level}`);
        if (this.onPickLevel) this.onPickLevel(level);
      });
      this.levelButtons.push(button);
    });
    this.addDivider();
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

  private addButton(host: SceneObject, width: number, height: number, shape: "Rectangle" | "Capsule", row: number, column: number): Button {
    this.place(host, row, column, 1);
    const button = host.createComponent(Button.getTypeName()) as Button;
    button.setVariant({ theme: "System3", shape, style: "Secondary" });
    button.size = new vec3(width, height, 1);
    button.setIsToggleable(true);
    button.initialize();
    this.style(button);
    button.onTriggerDown.add(() => {
      if (this.opening || this.closing) this.armed.delete(button);
      else this.armed.add(button);
    });
    return button;
  }

  // An explicit grid cell. A stretched item takes the cell's size; the divider keeps its own.
  private place(so: SceneObject, row: number, column: number, span: number, stretch = true): void {
    const item = so.createComponent(GridItem.getTypeName()) as GridItem;
    if (!stretch) {
      item.justifySelf = GridAlign.Center;
      item.alignSelf = GridAlign.Center;
    }
    item.autoPlacement = false;
    item.gridRow = row;
    item.gridColumn = column;
    item.gridColumnSpan = span;
  }

  // A cream round-rect just in front of a button's face, for its flag or bars to sit on.
  private addPlate(host: SceneObject, name: string, size: { w: number; h: number; radius: number }): SceneObject {
    const so = createChildSceneObjectWithParentLayer(name, host);
    so.getTransform().setLocalPosition(new vec3(0, 0, ICON_Z));
    const r = so.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    r.initialize();
    r.size = new vec2(size.w, size.h);
    r.cornerRadius = size.radius;
    r.backgroundColor = CREAM;
    this.drawAbove(so, 0);
    return so;
  }

  private drawAbove(so: SceneObject, step: number): void {
    const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual | null;
    if (rmv) rmv.setRenderOrder(ICON_RENDER_ORDER + step);
  }

  // The language's flag on a flat quad, 60% of the button's width, on its cream plate.
  private addFlag(host: SceneObject, lang: Lang): void {
    const plate = this.addPlate(host, "FlagPlate", FLAG_PLATE);
    let tex: Texture | null = null;
    try {
      tex = FLAG_TEXTURES[lang]();
    } catch {
      tex = null;
    }
    if (!tex || !this.flagBase) {
      print(`[naredim] WARNING no flag for ${lang}; its button shows none`);
      return;
    }
    const so = createChildSceneObjectWithParentLayer("Flag", plate);
    const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = unitQuad();
    const mat = this.flagBase.clone();
    mat.mainPass.baseTex = tex;
    mat.mainPass.baseColor = new vec4(1, 1, 1, 1);
    rmv.mainMaterial = mat;
    this.drawAbove(so, 1);
    const s = flagSize(lang);
    const t = so.getTransform();
    t.setLocalPosition(new vec3(0, 0, ICON_Z / 3));
    t.setLocalScale(new vec3(s.w, s.h, 1));
  }

  // The level's "1 of 2 / 2 of 2" icon: two ascending cocoa bars on a cream plate, the first
  // filled at Level 1 and the second an outline, both filled at Level 2.
  private addBars(host: SceneObject, level: Level): void {
    const plate = this.addPlate(host, "LevelPlate", LEVEL_PLATE);
    levelBars(level).forEach((b, i) => {
      const bar = createChildSceneObjectWithParentLayer(`Bar${i + 1}`, plate);
      bar.getTransform().setLocalPosition(new vec3(b.x, b.y, ICON_Z / 3));
      const r = bar.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
      r.initialize();
      r.size = new vec2(b.w, b.h);
      r.cornerRadius = 0.15;
      r.backgroundColor = b.filled ? COCOA : CREAM;
      r.border = true;
      r.borderSize = 0.18;
      r.borderColor = COCOA;
      this.drawAbove(bar, 1);
    });
  }

  // A thin cream line between the languages and the levels, in the grid's middle row.
  private addDivider(): void {
    const so = createChildSceneObjectWithParentLayer("Divider", this.grid);
    this.place(so, 1, 0, PANEL.columns, false);
    const r = so.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    r.initialize();
    r.size = new vec2(PANEL.dividerW, PANEL.dividerCm);
    r.cornerRadius = PANEL.dividerCm / 2;
    r.backgroundColor = CREAM;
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

  // "On" (the bean-orange ring) marks the current language and level, and nothing else; they
  // also grow a tenth.
  private markCurrent(): void {
    const mark = (b: Button, on: boolean) => {
      b.isOn = on;
      b.getSceneObject().getTransform().setLocalScale(vec3.one().uniformScale(on ? ACTIVE_SCALE : 1));
    };
    this.uiButtons.forEach((b, i) => mark(b, LANG_ORDER[i] === this.current));
    this.levelButtons.forEach((b, i) => mark(b, LEVELS[i] === this.level));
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
