# TDEE & Macro

A clean, offline-first TDEE and macronutrient calculator using the **Mifflin-St Jeor** equation (with optional **Katch-McArdle** lean-mass calculation when body fat % is entered). Zero login, zero ads, zero external runtime dependencies.

- Live site (pending GH release): `https://peterkuo.github.io/tdee-macro/`
- Shared directory: `https://peterkuo.github.io/webApps/`

## Features

- Instant BMR, TDEE, weekly weight-change estimate, and daily calorie target.
- Metric (`cm / kg`) and Imperial (`ft·in / lb`) unit switching with lossless conversion.
- Goal presets (`-20%`, `-15%`, Maintain, `+10%`, `+15%`) plus a fine-tune daily offset slider (`-750` to `+750` kcal).
- Auto-balancing Protein / Carbs / Fat ratio sliders (always sum to `100%`), preset buttons, gram/kcal/%/ratio (`g/kg` or `g/lb`) readouts, and 3/4/5 meal splits.
- Gentle non-blocking guidance if a target drops below typical minimums (`1,200` / `1,500` kcal) or estimated BMR.
- Readable shareable plan summary (with URL hash parameters) and clipboard copy.
- Local snapshot history with one-click JSON backup export/import and 4-second Undo on reset/delete/clear.
- 18-language UI with automatic primary browser language detection (defaults to English if unsupported) and RTL support for Arabic.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/tdee-macro/` with a fixed title and random cache buster. URL parameters, fragments, user inputs, and saved snapshots are never sent. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

- **Browser tabs** check for updates when opened or reloaded.
- **Installed app (Home Screen / standalone)** keeps a separate copy and only updates when you open **? → Check for updates and install**. Changes apply next time you open the app.
- **Offline single HTML** (`Ctrl+S`, `⌘S`, or **? → Download offline HTML**) works directly via `file://` and never updates itself, even online. Download a fresh copy for newer releases.
- **Add to Home Screen**: on iPhone/iPad Safari use Share → Add to Home Screen; on Android Chrome open the `⋮` menu → Install or Add to Home screen.

## Version history

Open **?** and expand **Version history** while online to open or download archived releases with isolated local storage.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

All 18 localized directory names are maintained in `tools/directory-names.json`.

## Disclaimer

All numbers are general fitness planning estimates and do not constitute medical advice.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
