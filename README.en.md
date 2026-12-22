# Silk & Starlight Cursors

[简体中文](README.md) · [Download 48 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-48px.zip) · [Offline preview](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-Preview.html) · [SVG collection](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-SVG.zip)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/overview.png">
  <img src="docs/motion.webp" alt="Five Windows cursor sets in jade, rose and ice blue. Each column shows the pointer, link, wait, precision and zoom icons." width="100%">
</picture>

Use the centre of a star or the tip of a faceted arrow to point and click. Each theme includes 17 Windows cursor roles, two additional magnifiers, 120-frame loops lasting two seconds and a complete static set.

**Coiled dragons** mark the Busy and Working in Background states. The jade dragon in 01 and 02 and the blue dragon in 08 each clasp their tail and circle a stationary square gem clockwise. Themes 04 and 05 keep their petal animations.

<details>
<summary>Compare the jade and blue dragons in both states</summary>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/dragons.png">
  <img src="docs/dragons.webp" alt="Jade and blue dragons circling square gems. Each pair shows Busy on the left and Working in Background with an arrow on the right." width="100%">
</picture>

</details>

## Pick a size

[32 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-32px.zip) · [40 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-40px.zip) · **[48 px (default)](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-48px.zip)** · [60 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-60px.zip) · [64 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-64px.zip) · [72 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-72px.zip) · [96 px](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-96px.zip)

Every ZIP contains all five themes at one size. Each size is rendered separately from vector geometry with its own hotspots. Display scaling, accessibility settings and app-specific cursors can affect the final size.

To compare before installing, open the [offline preview](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/Silk-Starlight-Preview.html) (about 71.5 MiB) in Edge or Chrome. Choose a theme, move over the test area and click a target. Select the large illustration to compare actual frames on dark and light backgrounds. The preview runs locally and makes no system changes.

## Install or restore

Extract the entire ZIP. Run `Apply-or-Restore.cmd`, type one of the commands below and press Enter. For example, `2` selects the animated jade arrow and `S2` selects its static version. The menu is in Chinese. The commands work in any display language.

| Theme | Animated | Static | Normal pointer | Artwork |
| --- | --- | --- | --- | --- |
| 01 翠星 | `1` | `S1` | Jade star, centre | [SVG](svg/01-Firefly-Center) |
| 02 青珀翼 | `2` | `S2` | Jade arrow, tip | [SVG](svg/02-Firefly-Pure) |
| 04 绮星 | `4` | `S4` | Rose star, centre | [SVG](svg/04-Cyrene-Center) |
| 05 琉璃花信 | `5` | `S5` | Rose arrow, tip | [SVG](svg/05-Cyrene-Pure) |
| 08 霜羽 | `8` | `S8` | Frost arrow, tip | [SVG](svg/08-Frost-Pure) |

- **C** checks the files and exits without changing your settings.
- **R** restores the pointer settings and size backed up on first use. Keep `previous.json` and `previous-size.json` in `%LOCALAPPDATA%\AstralCursors\Silk-and-Starlight-V4`.
- The installer copies the selected files to this per-user folder. To install manually, open Mouse Properties → Pointers and browse for the `.ani` or `Static/*.cur` files.
- `ZoomIn` and `ZoomOut` are optional cursors for apps that support custom zoom controls. They are also used in the offline preview.

If a cursor breaks up during a click or drag, [open an issue](https://github.com/ffdm12138/silk-starlight-cursors/issues) with the theme, size, display scale, application and steps to reproduce.

## Build

Use Node.js 22.15 or newer. The [SVG files](svg) are editable stills. Edit the drawing functions under [src](src) to change the animations, then regenerate the stills and native files.

```bash
npm ci
npm test
npm run svg
npm run build
npm run package
python -B tests/release.py
```

For a single native set, run `npm run build -- --theme 08 --size 48`. [Build notes](docs/BUILD.md) cover the rendering pipeline and checks. Download Windows packages and [checksums](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest/download/SHA256SUMS.txt) from [Releases](https://github.com/ffdm12138/silk-starlight-cursors/releases/latest).

## License

The code and the five included vector sets are distributed under the [MIT License](LICENSE). Numbering is preserved. Portrait artwork, portrait builds (03, 06, 07) and external references are excluded. The optional local rendering code accepts separately supplied artwork you have permission to use.
