// Registers the Naredim LEAF scenarios. Attached to a scene object by naredim-scene
// (the Lens Studio lane); the scenarios themselves are never placed in the scene.
// Done criterion 5 (language switch through the gear panel, then the whole session and recap)
// needs the M2 panel in the scene; run it with __leaf__timeout_secs = 900.
// RUN ONE SCENARIO AT A TIME: each assumes a fresh lens, and LEAF resets the preview before an
// isolated run but not between scenarios run as one session (each fails fast with "not a fresh
// lens" otherwise).
import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {Criterion1Scenario} from "./Criterion1Scenario"
import {Criterion2Scenario} from "./Criterion2Scenario"
import {Criterion2bScenario} from "./Criterion2bScenario"
import {Criterion3Scenario} from "./Criterion3Scenario"
import {Criterion4Scenario} from "./Criterion4Scenario"
import {Criterion5Scenario} from "./Criterion5Scenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "naredim-c1-first-order", typename: Criterion1Scenario.getTypeName()},
    {id: "naredim-c2-wrong-drop", typename: Criterion2Scenario.getTypeName()},
    {id: "naredim-c2b-wrong-object-right-container", typename: Criterion2bScenario.getTypeName()},
    {id: "naredim-c3-hint-ladder", typename: Criterion3Scenario.getTypeName()},
    {id: "naredim-c4-repeat-slower", typename: Criterion4Scenario.getTypeName()},
    {id: "naredim-c5-slovene-session", typename: Criterion5Scenario.getTypeName()},
  ]
}
