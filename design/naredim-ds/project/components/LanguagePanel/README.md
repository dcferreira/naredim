# Language panel

The only settings in Naredim: pick the language the bean speaks. Four big buttons in a 2 x 2 grid, floating above the gear.

## What the consumer provides
- The current language and the aimed button (Interaction Kit hover).
- The pick: choosing a language closes the panel and the bean says the next order in it.

## Placement and size
- Opens when the gear is pinched. It floats 18 cm above the button row, centred x +18 cm and 10 cm from the near edge, tilted 30° to face you, joined to the gear by a thread of `cream` beads. While it is open, the objects can't be grabbed and the bean is quiet.
- Frame: `radius-panel`, a `cream` stroke and a `gear-mid` tint at `opacity-panel-fill`.
- Panel 24 x 17 cm; buttons 11 x 7 cm, `radius-button`, `space-s` apart.

## Buttons
| Button | Look |
|---|---|
| idle | `cream` outline, a faint `cream` fill, `lang-label` text in `cream` |
| current | `bean-light` ring, `bean-mid` fill at `opacity-tag-fill`, `bean-shadow` thickness below, a `cream` check badge with a `clear` tick |
| aimed | lifts 1 cm; `repeat-light` ring and `repeat-mid` fill; `repeat-light` halo; dotted `cream` ring of light around it |

Labels, always in their own language: **English**, **Slovenščina**, **Português**, **Deutsch**.

## Don't
- No flags. No title or "Choose a language" line: the four names say it.
- Never set a label on a solid bright fill: cream on a bright fill washes to white on the glasses.
