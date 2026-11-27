// Registers the Naredim LEAF scenarios. Attached to the LeafIndex scene object;
// the scenarios themselves are never placed in the scene.
// Done criterion 5 (language switch through the gear panel, then the whole session and recap)
// needs the M2 panel in the scene; run it with __leaf__timeout_secs = 900.
// c9 (table drag) needs the level buttons too. c10 (restart) plays level 1 twice: run it with
// __leaf__timeout_secs = 900. c6-c8 (Level 2) need the level buttons in the gear panel; c7 takes about 2 min (inside the 600 s LEAF default).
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
import {Criterion6Scenario} from "./Criterion6Scenario"
import {Criterion7Scenario} from "./Criterion7Scenario"
import {Criterion8Scenario} from "./Criterion8Scenario"
import {Criterion9Scenario} from "./Criterion9Scenario"
import {Criterion10Scenario} from "./Criterion10Scenario"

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
    {id: "naredim-c6-level2-relations", typename: Criterion6Scenario.getTypeName()},
    {id: "naredim-c7-level2-give", typename: Criterion7Scenario.getTypeName()},
    {id: "naredim-c8-level-switch", typename: Criterion8Scenario.getTypeName()},
    {id: "naredim-c9-table-drag", typename: Criterion9Scenario.getTypeName()},
    {id: "naredim-c10-restart", typename: Criterion10Scenario.getTypeName()},
  ]
}
