<p align="center">
  <img src="Assets/Art/naredim-wordmark.svg" alt="Naredim wordmark" width="420">
</p>

<p align="center"><b>Learn a language by acting it out: a spoken order, your hands, your kitchen table.</b></p>

Naredim is a Snap Spectacles app for learning a language by hearing commands and carrying them out yourself. For example, a small bean on your table says "Put the apple on the plate", and you pick up the apple and put it on the plate.

*This was built for the [Learn AR with SPECS hackathon](https://learn-specs.devpost.com/) (Round 2) in an experiment to see how far I could push agents to work in 3D space.*

## Screenshots

<p align="center">
  <img src="docs/images/start-view.jpg" alt="The start view: a plate, bowl, apple, cup and spoon on a wooden table, with the bean and the Repeat, Slower and gear pucks in front and the Naredim wordmark over the plate" width="32%">
  <img src="docs/images/hint-tags.jpg" alt="A hint: the word tags 'apple' and 'bowl' float above the apple and the bowl" width="32%">
  <img src="docs/images/gear-panel.jpg" alt="The gear panel: a flag for each of the four languages and two level pills" width="32%">
</p>

From left to right: the start view, the word-tag hint and the gear panel for language and level. All three come from the Lens Studio preview.

<!-- TODO: add the demo video link here once it is on YouTube. -->

## Who it is for and what it is based on

Naredim is for beginners learning a language. It uses **Total Physical Response** (TPR, after James Asher): you learn words by hearing a command and acting it out. TPR is a classic beginner method. This project makes no claim that it teaches fluency, and nobody has measured it here.

## Features

- **Hear and act:** the order is spoken, not written, and you act on it with your hands. Words appear only as a late hint.
- **Four languages:** English, Slovene, Portuguese and German. English is the default.
- **Two levels:** level 1 has take, put and two-step orders. Level 2 adds relations ("in front of", "behind", "next to") and "give me".
- **Hints that escalate:** after wrong drops the order replays slowly, then word tags appear on the objects, then the object itself shines.
- **No quiz panel and no score:** a wrong move changes nothing, and a right one earns a chime, praise and a hop of the bean.

*Naredim* is Slovene for "I do it".

## Setup

### In the Lens Studio preview

All of Naredim was built and tested in the preview.

1. Install **Lens Studio 5.25**.
2. Clone this repository and open `naredim.esproj`. The packages it needs (Interaction Kit, UI Kit, Motion, Icons and Leaf) are already in `Packages/`.
3. Open the Preview panel in **Interactive Preview**. The lens starts by itself: the table and objects pop in, and the first order plays about 1.6 s later.
4. Look down with right-drag until the front half of the table fills the view. Every object must be inside the frame for the first order.
5. Play with the mouse as your hand. Click and drag to grab an object, and release to drop it. A held object slides on the tabletop, and a ring under it shows where it will land. Click a puck to press it.

On the table:

- **Repeat** (blue) and **Slower** (green) replay the current order.
- **The gear** opens a panel with a flag for each language and two level pills. Picking a language replays the order in that language; picking the other level starts it.
- **Restart:** at the end of a level a gold Restart puck appears. Press it to play the level again, freshly shuffled.

Each preview run starts in English, on level 1. The table stands in a kitchen room in the preview; step the preview camera back after the lens starts to see it.

### On Spectacles

> [!WARNING]
> Naredim has **not been tested on a Spectacles device**. These steps follow Snap's documentation.

1. **Delete the preview room first.** The kitchen room is scenery for the preview only; on a device the table is your own. Delete the `PreviewBackdrop` object from the scene and the `Assets/Backdrop` folder.
2. Connect Lens Studio to your Spectacles, as in Snap's guide [Connecting Lens Studio to Spectacles](https://developers.snap.com/spectacles/get-started/start-building/connecting-lens-studio-to-spectacles). The project already targets Spectacles.
   - **Wired:** in the Spectacles mobile app, under Developer Settings → Lens Development, turn on *Enable Wired Connectivity*. Then connect the Spectacles to your computer with a USB cable.
   - **Wireless:** put the computer and the Spectacles on the same Wi-Fi network, with the Spectacles awake. Lens Studio must be logged in with the same account that is paired to the Spectacles.
3. Click **Preview Lens** in the Lens Studio toolbar. The first click connects to the Spectacles, and each later click sends the lens. It is kept in the Drafts folder on the device.

When it starts, the lens places the table 50 cm ahead of you and 45 cm below your eyes, so sit at a real table if you can.

## License

The project's own code and art are under the [MIT licence](LICENSE). It does not cover `Packages/`, which holds Snap's Lens Studio packages under Snap's terms. Third-party files (the kitchen photos, the flags and the Fredoka font) keep their own notices in [`LICENSES/`](LICENSES). The voice clips were made with ElevenLabs on a paid plan with a commercial licence; see [docs/audio.md](docs/audio.md).

## More docs

- [How it plays](docs/gameplay.md): every order, the reward, the hints, the recap, level 2, and how it differs from WordRoom
- [The preview](docs/preview.md): the start view and the kitchen room
- [Development](docs/development.md): the code layout, the node tests and the LEAF scenarios
- [Audio](docs/audio.md): the voices and how to regenerate the clips; the tooling is in [tools/audio/README.md](tools/audio/README.md)
- [Known limits](docs/known-limits.md): what the preview proves, and what only a device can tell
- [devpost/](devpost/): the design brief, the design and the submission draft
