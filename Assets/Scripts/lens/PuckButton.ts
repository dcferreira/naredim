// A puck on the table (Repeat, Slower, gear, Restart). Forwards a press to the director.
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import { Highlight, fitBoxCollider } from "./Highlight";

@component
export class PuckButton extends BaseScriptComponent {
  @input
  @hint("repeat | slower | gear | restart")
  action: string;

  onPress: ((action: string) => void) | null = null;

  private interactable: Interactable;
  private highlight: Highlight;

  onAwake(): void {
    const so = this.getSceneObject();
    fitBoxCollider(so, 1);
    this.interactable =
      (so.getComponent(Interactable.getTypeName()) as Interactable) ||
      (so.createComponent(Interactable.getTypeName()) as Interactable);
    this.interactable.targetingMode = 3;
    this.highlight = new Highlight(so);
    this.createEvent("OnStartEvent").bind(() => {
      this.interactable.onHoverEnter.add(() => this.highlight.set(true));
      this.interactable.onHoverExit.add(() => this.highlight.set(false));
      this.interactable.onTriggerEnd.add(() => {
        print(`[naredim] press ${this.action}`);
        if (this.onPress) this.onPress(this.action);
      });
    });
  }

  // Shown or hidden as a whole: a hidden puck has no collider and no hover. A puck that starts
  // disabled in the scene wakes (collider, Interactable) the first time it is shown.
  setShown(on: boolean): void {
    if (!on && this.highlight) this.highlight.set(false);
    this.getSceneObject().enabled = on;
  }

  setEnabled(on: boolean): void {
    this.interactable.enabled = on;
    if (!on) this.highlight.set(false);
  }
}
