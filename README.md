# Builds de Horizon Forbidden West (Java, sin base de datos)

🌐 **Web online:** [Abrir la web](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/) · [Español](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/es/) · [English](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/en/) · [日本語](https://guillemmarin072-dev.github.io/Prueba-Horizon-FW/ja/)

Web que recomienda **clase y build** de Horizon Forbidden West según la fase del juego que elijas.
Los datos salen de la guía *Best Builds Guide* de Game8 y viven en un archivo JSON dentro de la aplicación:
**no hace falta base de datos, ni Maven, ni descargar librerías**. Solo el JDK.

- 6 clases (Hunter, Warrior, Survivor, Machine Master, Infiltrator, Trapper) × 5 fases (inicio, mitad, final, post-juego, NG+ y DLC) = **30 builds**
- Catálogo de **164 objetos** (115 armas y 49 armaduras) con filtros por tipo, rareza y origen (juego base, Arena, New Game+, Burning Shores, reserva)
- La fase «NG+ y DLC» son builds propias hechas con mis stats; las otras cuatro salen de Game8
- Eliges fase y clase, y la página te lleva paso a paso a la build completa.

## Requisitos
JDK 17 o superior (`java -version` y `javac -version` deben mostrar 17+).

## Arrancar
```bash
./run.sh            # Linux / macOS     (Windows: run.bat)
```
Abre http://localhost:3000. Para otro puerto: `PORT=8080 ./run.sh` (en Windows: `set PORT=8080` antes de `run.bat`).

Los scripts compilan en la carpeta `out/` y arrancan. Si prefieres un único archivo:
```bash
mkdir out && javac --release 17 -d out $(find src/main/java -name '*.java')
cp -r src/main/resources/. out/
jar --create --file hfw-builds.jar --main-class com.hfw.builds.Main -C out .
java -jar hfw-builds.jar
```

## Pruebas
```bash
./test.sh           # Windows: test.bat
```
Comprueban el lector de JSON, la validación de los datos, el recomendador y la API completa (arrancan el servidor y lo consultan por HTTP).

## Estructura
```
run.sh / run.bat / test.sh / test.bat
src/main/java/com/hfw/builds/
  Main.java          servidor HTTP del JDK: API REST + archivos estáticos
  Catalog.java       carga hfw-data.json en memoria y valida todas las referencias
  Recommender.java   puntuación de clases
  Model.java         objetos de la API
  Json.java          lector y escritor JSON mínimo (sin librerías)
src/main/resources/
  hfw-data.json      todos los datos (builds, objetos, habilidades, Valor Surges)
  static/            index.html, styles.css, app.js
src/test/java/com/hfw/builds/SelfTest.java
```

## API
- `GET /api/meta` · fases, clases y estilos
- `GET /api/recommend?phase=late&styles=stealth,ranged` · clases ordenadas por encaje y su build para esa fase
- `GET /api/builds/{clase}/{fase}` · detalle de una build
- `GET /api/items?category=&rarity=&origin=&q=` · catálogo de equipo (filtros opcionales; `q` busca en el nombre)
- `GET /api/valor-surges` · los 12 Valor Surges con su nivel

Códigos: fases `early`, `mid`, `late`, `post`, `ngplus`; estilos `ranged`, `melee`, `stealth`, `traps`, `machines`, `defensive`;
clases `hunter`, `warrior`, `survivor`, `machine-master`, `infiltrator`, `trapper`.

## Modificar los datos
Edita `src/main/resources/hfw-data.json` y reinicia. Estructura:
- `items`: nombre → objeto con `category` (`Outfit` para armaduras), `rarity`, `origin` (`base`, `arena`, `ngplus`, `dlc`, `preorder`),
  `armorType` (solo armaduras), `howToGet`, y opcionalmente `statsLevel` (`max` = nivel 5, `base` = sin mejorar), `stats` (lista de líneas) y `note`.
  Al cargar se valida que rareza, origen y tipo de armadura sean válidos
- `skills`: habilidades de cada clase; `valorSurges`: nombre, clase, nivel (SS, S, A, B) y descripción
- `builds`: una por clase y fase, con `items`, `weaponMods`, `outfitMods`, `skills`, `follow` (habilidades a priorizar después),
  `skillNote` (opcional) y `valor` como lista de `[nombre, esPrincipal]`
- `classStyles`: afinidad 0-3 de cada clase con cada estilo. Es criterio propio, no de Game8.

Al arrancar se valida el archivo; si falta un objeto o una habilidad, el error dice cuál (por ejemplo
`hfw-data.json: late: objeto desconocido 'Nombre mal escrito'`). Ejecuta `./test.sh` después de editar.

## Notas
- La guía de Game8 es de marzo de 2022: no recoge cambios posteriores ni el DLC Burning Shores.
- Textos descriptivos reescritos en español; nombres de objetos, habilidades y mejoras en inglés, salvo los datos extraídos del juego (materiales y habilidades de armaduras), que están en español.
- Los tipos de las armas legendarias (p. ej. *Forgefall* = Sharpshot Bow) se contrastaron con PowerPyx, porque en la página de legendarios de Game8 no aparecían sus stats.

## Fondo con arte del artbook

La página es solo oscura. El fondo cambia con un fundido según la fase elegida, y la cabecera de cada build usa la ilustración de su clase. Las 13 imágenes WebP (~2,3 MB) están en `src/main/resources/static/img/`:

- Fases: `phase-early|mid|late|post|ngplus.webp`
- Clases: `class-hunter|warrior|survivor|machine-master|infiltrator|trapper.webp`
- Bandas: `band-surges.webp`, `band-gear.webp`

Para cambiar una imagen, sustituye el archivo por otro WebP con el mismo nombre. `SelfTest` comprueba que cada `img/*.webp` referenciado existe y se sirve como `image/webp`.

Las ilustraciones pertenecen a Guerrilla y Sony Interactive Entertainment y se usan solo con fines de fan/uso personal.

## Datos extraídos del juego

Los stats de las armas a distancia (96 armas) salen de los archivos del juego, leídos con Odradek (`odradek export`), no de wikis:

- `stats`: perks del arma al nivel 5; `baseStats`: perks al comprarla (nivel 0).
- `upgrades`: por cada nivel de mejora, los perks nuevos, si desbloquea el disparo potenciado y la lista de materiales (`cost`).
- `buyCost`: precio base de compra en materiales, cuando el juego lo indica.
- `sellValue`: valor de venta en fragmentos de metal.

Se comprobó contra capturas del juego (La Forja Explosiva e Ira de Iriv al nivel 5): los porcentajes coinciden.
No hay datos del juego para 16 armas de la lista de Game8 cuyo nombre no aparece en los archivos exportados
(`Wings of the Ten`, `Regalla's Wrath`, `Cleaving Sharpshot Bow`…); conservan lo que ya tenían.
Las armas cuerpo a cuerpo (lanzas) se ignoran a propósito.

## Lista de equipo y ficha del objeto

La lista final se agrupa por clase de arma o de armadura y, dentro de cada clase, de menos a más rareza. Al pulsar un objeto se abre su ficha:
selector de nivel (0 a 5), perks de ese nivel con barras y gráfico del daño relativo por nivel (campo `chart` del JSON).
La imagen es el icono del arma extraído del juego (`image` en el JSON, `img/items/icono-*.webp`); las variantes de una misma arma comparten icono. Las armaduras tienen icono salvo 4 (Oseram Artificer, Tenakth High Marshal, Tenakth Reaver y Tenakth Vindicator).

## Carrito

Cada objeto tiene una estrella (y un botón «Añadir al carrito» en su ficha) para fijarlo. El botón «Carrito» de la esquina abre la lista, agrupada por clase,
con un selector de «Mejorar hasta» el nivel que se quiera, la suma de materiales necesarios (compra + mejoras) y un botón para copiar la lista como texto.
Se guarda en el navegador (`localStorage`); si el navegador no lo permite, el carrito funciona hasta recargar la página.

## Armaduras (datos del juego)
Las armaduras mejorables (45) traen mejoras por nivel (habilidades y materiales) y una gráfica de niveles de habilidad extraídos del juego (`chart.unit = "level"`). Las resistencias siguen viniendo de Game8/capturas (`baseStats`/`stats`).

## Actualizaciones

Version con todos los ojetos añadidos o almenos todos los exportables con Odradek.

## Mi partida (lector de guardados)

También puedes indicar tu **nivel** y la página te sugiere la fase que te toca: 1-10 Inicio, 11-20 Mitad, 21-30 Final, 31-40 Post-juego y 41 o más NG+ y DLC. Con el guardado cargado, el ranking prioriza las builds de esa fase según el equipo que tienes. El nivel se escribe a mano (el guardado no permite leerlo todavía) y se recuerda en tu navegador.

La página puede leer tu guardado de Horizon Forbidden West y marcar qué armas y armaduras tienes, qué build puedes montar ya y qué te falta.

- **Cómo funciona:** el guardado (`.dat`) no está cifrado y guarda el UUID de cada objeto que la partida conoce. `static/hfw-uuids.json` enlaza cada objeto del catálogo con sus UUID y la página los busca dentro del archivo.
- **Versión Java (en tu PC):** al abrir la web lee sola el guardado más reciente de `Documentos\Horizon Forbidden West Complete Edition\<id>\` (o `Horizon Forbidden West`). Otra carpeta: `HFW_SAVE_DIR=ruta`. Endpoint: `GET /api/save`.
- **Versión estática (GitHub Pages):** botón «Subir mi guardado (.dat)». El archivo se lee en tu navegador y no se sube a ningún servidor.
- Usa `quicksave`, `autosave`, `courtesysave` o `manualsave`, nunca `profile.dat`.
- Límites: detecta qué objetos aparecen en el guardado, no su nivel de mejora. «Aparece» puede incluir objetos que tuviste. Quedan fuera los 17 objetos sin datos del juego.

## Web estática (GitHub Pages)

La carpeta `docs/` contiene la misma web sin servidor Java: `static-api.js` responde en el navegador a lo que antes respondía `/api/*`, a partir de `hfw-data.json`. Cada versión está en `docs/es/` y `docs/en/`.

## Créditos

- Los datos del juego (stats, mejoras, costes e iconos) se extrajeron con [Odradek](https://github.com/ShadelessFox/odradek), de **ShadelessFox**.
- Horizon Forbidden West, sus datos, nombres e ilustraciones pertenecen a Guerrilla y Sony Interactive Entertainment. Proyecto de aficionado sin relación con ellos.


## Imágenes

13 armas que no tienen icono propio en los datos del juego usan el icono de otra arma de su mismo tipo y calidad (por ejemplo, Perimeter Tripcaster usa el de Delver Tripcaster). Las armaduras Oseram Artificer y Tenakth Reaver, Vindicator y High Marshal se localizaron en los datos del juego (objetos `[1:4322]`, `[1:2273]`, `[1:2274]` y `[1:1585]`) y ya tienen icono y mejoras.
