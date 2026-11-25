// The language panel (design.md §2, §3 step 8; placed where it fits the device view):
// four UI Kit buttons in a 2 x 2 grid over a rounded backing, joined to the gear
// by a thread of cream beads. The hosts are authored in the scene; this script
// attaches the UI Kit components and reports picks. It holds no rules: the
// director decides when it opens and what a pick does.
import { Button } from "UIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { GridLayout } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridLayout";
import { GridItem } from "UIKit.lspkg/Scripts/Components/Layout2D/Grid/GridItem";
import { CanvasController } from "UIKit.lspkg/Scripts/Utility/CanvasController";
import { createChildSceneObjectWithParentLayer } from "UIKit.lspkg/Scripts/Utility/SceneUtilities";
import { RoundedRectangle, RoundedRectBlendMode } from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import type { Lang } from "../core/orders";

const LANG_ORDER: Lang[] = ["en", "sl", "pt", "de"];
// Labels are always in their own language (design system, LanguagePanel).
const LABELS: Record<Lang, string> = { en: "English", sl: "Slovenščina", pt: "Português", de: "Deutsch" };

const PANEL_W = 24;
const PANEL_H = 17;
const BUTTON_W = 10;
const BUTTON_H = 6.5;
const GAP = 2;
const LAYER_Z = 0.1; // depth separation: backing, then the button layer
const BEADS = 5;
const BEAD_CM = 0.8;

// Design-system colours (design/naredim-ds tokens.json).
const CREAM = new vec4(1, 0xf4 / 255, 0xdc / 255, 1);
const GEAR_MID = new vec4(0x7a / 255, 0x3c / 255, 0xdc / 255, 1);
const OPACITY_PANEL_FILL = 0.16;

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

  private uiButtons: Button[] = [];
  private built = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
  }

  isOpen(): boolean {
    return this.built && this.surface.enabled;
  }

  show(current: Lang): void {
    this.build();
    if (!this.built) return;
    this.surface.enabled = true;
    this.uiButtons.forEach((b, i) => (b.isOn = LANG_ORDER[i] === current));
    this.placeThread();
  }

  hide(): void {
    if (this.surface) this.surface.enabled = false;
  }

  private build(): void {
    if (this.built) return;
    if (!this.surface || !this.backing || !this.grid || !this.thread || !this.gear) {
      print("[naredim] LanguagePanel: inputs not wired; panel disabled");
      if (this.surface) this.surface.enabled = false;
      return;
    }
    // The four button hosts are the grid's children Lang_en, Lang_sl, Lang_pt, Lang_de.
    const hosts: SceneObject[] = [];
    for (const lang of LANG_ORDER) {
      let host: SceneObject | null = null;
      for (let i = 0; i < this.grid.getChildrenCount(); i++) {
        if (this.grid.getChild(i).name === `Lang_${lang}`) host = this.grid.getChild(i);
      }
      if (!host) {
        print(`[naredim] LanguagePanel: no Lang_${lang} under Grid; panel disabled`);
        this.surface.enabled = false;
        return;
      }
      hosts.push(host);
    }
    this.built = true;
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
    layout.width = 2 * BUTTON_W + GAP;
    layout.height = 2 * BUTTON_H + GAP;
    layout.templateColumns = "1fr 1fr";
    layout.templateRows = "1fr 1fr";
    layout.columnGap = GAP;
    layout.rowGap = GAP;

    hosts.forEach((host, i) => {
      const lang = LANG_ORDER[i];
      host.createComponent(GridItem.getTypeName());
      const button = host.createComponent(Button.getTypeName()) as Button;
      button.setVariant({ theme: "System3", shape: "Rectangle", style: "Secondary" });
      button.size = new vec3(BUTTON_W, BUTTON_H, 1);
      button.setIsToggleable(true); // "on" marks the current language
      button.initialize();
      addContentToElement(host, { text: LABELS[lang], textSize: 36 });
      button.onTriggerUp.add(() => {
        print(`[naredim] panel pick ${lang}`);
        if (this.onPick) this.onPick(lang);
      });
      this.uiButtons.push(button);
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
