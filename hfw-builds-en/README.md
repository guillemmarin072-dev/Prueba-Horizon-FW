# Horizon Forbidden West Builds (Java, no database) — English version

🌐 **Live site:** [Open the site](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/) · [Español](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/es/) · [English](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/en/) · [日本語](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/ja/)

A website that recommends a **class and build** for Horizon Forbidden West depending on the game phase you pick.
The data comes from Game8's *Best Builds Guide* and lives in a JSON file inside the application:
**no database, no Maven, no libraries to download.** Just the JDK.

- 6 classes (Hunter, Warrior, Survivor, Machine Master, Infiltrator, Trapper) × 5 phases (early, mid, late, post-game, NG+ & DLC) = **30 builds**
- Catalog of **164 items** (115 weapons and 49 outfits) with filters by type, rarity and origin (base game, Arena, New Game+, Burning Shores, pre-order)
- The "NG+ & DLC" phase contains custom builds made from my own stats; the other four come from Game8
- You pick a phase and a class, and the page walks you step by step to the full build.

## Requirements
JDK 17 or later (`java -version` and `javac -version` must show 17+).

## Run
```bash
./run.sh            # Linux / macOS     (Windows: run.bat)
```
Open http://localhost:3000. For another port: `PORT=8080 ./run.sh` (on Windows: `set PORT=8080` before `run.bat`).

The scripts compile into the `out/` folder and start the server. If you prefer a single file:
```bash
mkdir out && javac --release 17 -d out $(find src/main/java -name '*.java')
cp -r src/main/resources/. out/
jar --create --file hfw-builds.jar --main-class com.hfw.builds.Main -C out .
java -jar hfw-builds.jar
```

## Tests
```bash
./test.sh           # Windows: test.bat
```
They check the JSON reader, data validation, the recommender, the save reader and the whole API (they start the server and query it over HTTP).
The test descriptions are still written in Spanish; the data and the UI are in English.

## Structure
```
run.sh / run.bat / test.sh / test.bat
src/main/java/com/hfw/builds/
  Main.java          JDK HTTP server: REST API + static files
  Catalog.java       loads hfw-data.json into memory and validates every reference
  Recommender.java   class scoring
  SaveReader.java    reads a game save (.dat) and finds which catalog items it contains
  Model.java         API objects
  Json.java          minimal JSON reader and writer (no libraries)
src/main/resources/
  hfw-data.json      all the data (builds, items, skills, Valor Surges)
  static/            index.html, styles.css, app.js, save.js, hfw-uuids.json, img/
src/test/java/com/hfw/builds/SelfTest.java
```

## API
- `GET /api/meta` · phases, classes and styles
- `GET /api/recommend?phase=late&styles=stealth,ranged` · classes ranked by fit, with their build for that phase
- `GET /api/builds/{class}/{phase}` · build detail
- `GET /api/items?category=&rarity=&origin=&q=` · gear catalog (optional filters; `q` searches the name)
- `GET /api/valor-surges` · the 12 Valor Surges with their tier
- `GET /api/save` · reads the latest game save on this PC and returns the names of the catalog items it contains (404 `no-save` if none)

Codes: phases `early`, `mid`, `late`, `post`, `ngplus`; styles `ranged`, `melee`, `stealth`, `traps`, `machines`, `defensive`;
classes `hunter`, `warrior`, `survivor`, `machine-master`, `infiltrator`, `trapper`.

## Editing the data
Edit `src/main/resources/hfw-data.json` and restart. Structure:
- `items`: name → object with `category` (`Outfit` for armor), `rarity`, `origin` (`base`, `arena`, `ngplus`, `dlc`, `preorder`),
  `armorType` (outfits only), `howToGet`, and optionally `statsLevel` (`max` = level 5, `base` = not upgraded), `stats` (list of lines) and `note`.
  On load, rarity, origin and armor type are validated
- `skills`: each class's skills; `valorSurges`: name, class, tier (SS, S, A, B) and description
- `builds`: one per class and phase, with `items`, `weaponMods`, `outfitMods`, `skills`, `follow` (skills to prioritize afterwards),
  `skillNote` (optional) and `valor` as a list of `[name, isPrimary]`
- `classStyles`: each class's 0-3 affinity with each style. This is my own judgement, not Game8's.

The file is validated on startup; if an item or a skill is missing, the error says which one. Run `./test.sh` after editing.
If you add an item that exists in the game, also add its UUIDs to `static/hfw-uuids.json` so the save reader can find it.

## My save (save-file reader)

You can also enter your **level** and the page suggests the phase you are in: 1-10 Early, 11-20 Mid, 21-30 Late, 31-40 Post-game and 41 or more NG+ and DLC. With a save loaded, the ranking puts the builds of that phase first according to the gear you own. The level is typed in by hand (it cannot be read from the save yet) and is remembered in your browser.

The page can read your Horizon Forbidden West save and mark which weapons and outfits you own, which build you can assemble now and what is missing.

- **How it works:** the save (`.dat`) is not encrypted and stores the UUID of every object the game knows about. `static/hfw-uuids.json` links each catalog item to its UUIDs and the page searches for them inside the file.
- **Java version (on your PC):** when the web opens it reads the most recent save from `Documents\Horizon Forbidden West Complete Edition\<id>\` (or `Horizon Forbidden West`) by itself. Another folder: `HFW_SAVE_DIR=path`.
- **Static version (GitHub Pages):** "Upload my save (.dat)" button. The file is read in your browser and is never uploaded to a server.
- Use `quicksave`, `autosave`, `courtesysave` or `manualsave`, never `profile.dat`.
- Limits: it detects which items appear in the save, not their upgrade level. The 17 items without game data are left out.

## Notes
- The Game8 guide dates from March 2022: it does not cover later changes or the Burning Shores DLC.
- Descriptive texts are translated into English; item, skill and upgrade names are the game's English names. A few material and skill names could not be resolved from the files and were translated by hand, so verify them in-game: Sturdy Plate, Tracking Burrower Circulator, Hunting Medal, Champion's Gift, Food Duration, Mounted Defense, Resilient Trapper, Elemental Spear, Drop Shield Capacity.
- The types of the legendary weapons (e.g. *Forgefall* = Sharpshot Bow) were cross-checked with PowerPyx, because Game8's legendaries page did not show their stats.

## Background with artbook art

The page is dark only. The background cross-fades according to the chosen phase, and each build's header uses its class illustration. The 13 WebP images are in `src/main/resources/static/img/`:

- Phases: `phase-early|mid|late|post|ngplus.webp`
- Classes: `class-hunter|warrior|survivor|machine-master|infiltrator|trapper.webp`
- Bands: `band-surges.webp`, `band-gear.webp`

To change an image, replace the file with another WebP of the same name. `SelfTest` checks that every referenced `img/*.webp` exists and is served as `image/webp`.
The illustrations belong to Guerrilla and Sony Interactive Entertainment and are used for fan / personal use only.

## Data extracted from the game

The stats of the ranged weapons come from the game files, read with Odradek (`odradek export`), not from wikis:

- `stats`: the weapon's perks at level 5; `baseStats`: perks when bought (level 0).
- `upgrades`: for each upgrade level, the new perks, whether it unlocks the powered shot, and the list of materials (`cost`).
- `buyCost`: base purchase price in materials, when the game states it.
- `sellValue`: sell value in metal shards.

Checked against in-game screenshots (The Blast Forge and Iriv's Downfall at level 5): the percentages match.
There is no game data for 17 weapons of the Game8 list whose name does not appear in the exported files
(`Wings of the Ten`, `Regalla's Wrath`, `Cleaving Sharpshot Bow`…); they keep what they already had.
Melee weapons (spears) are deliberately ignored.

## Gear list and item sheet

The final list is grouped by weapon or outfit class and, within each class, from lowest to highest rarity. Clicking an item opens its sheet:
level selector (0 to 5), perks of that level with bars, and a chart of relative damage per level (the `chart` field in the JSON).
The image is the weapon icon extracted from the game (`image` in the JSON); variants of the same weapon share an icon. Outfits have an icon except 4 (Oseram Artificer, Tenakth High Marshal, Tenakth Reaver and Tenakth Vindicator).

## Cart

Every item has a star (and an "Add to cart" button on its sheet) to pin it. The "Cart" button in the corner opens the list, grouped by class,
with an "Upgrade to" level selector, the sum of the materials needed (purchase + upgrades) and a button to copy the list as text.
It is saved in the browser (`localStorage`); if the browser does not allow it, the cart works until the page is reloaded.

## Outfits (game data)
The 45 upgradeable outfits include per-level upgrades (skills and materials) and a skill-level chart extracted from the game (`chart.unit = "level"`). Resistances still come from Game8 / screenshots (`baseStats` / `stats`).

## Static web (GitHub Pages)

The `docs/` folder holds the same web without the Java server: `static-api.js` answers in the browser what `/api/*` used to answer, from `hfw-data.json`. Each version lives in `docs/es/` and `docs/en/`.

## Credits

- The game data (stats, upgrades, costs and icons) was extracted with [Odradek](https://github.com/ShadelessFox/odradek), by **ShadelessFox**.
- Horizon Forbidden West, its data, names and artwork belong to Guerrilla and Sony Interactive Entertainment. Fan project, not affiliated with them.

## Images

13 weapons that have no icon of their own in the game data use the icon of another weapon of the same type and rarity (for example, Perimeter Tripcaster uses the Delver Tripcaster icon). The Oseram Artificer and Tenakth Reaver, Vindicator and High Marshal outfits were located in the game data (objects `[1:4322]`, `[1:2273]`, `[1:2274]` and `[1:1585]`) and now have icons and upgrades.
