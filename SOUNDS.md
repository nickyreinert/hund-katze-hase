# Klänge für Pfotentrubel

Bestellliste zum Abarbeiten. Jede Zeile ist eine Datei. Alles funktioniert auch, wenn nur ein Teil da ist: Was fehlt, ersetzt das Spiel durch einen leisen erzeugten Klang. Fehlt eine Musik, ist es dort still.

## So kommt eine Datei ins Spiel

1. Den englischen Text aus der Tabelle in den Klang-Generator kopieren. Bei Effekten den Satz „Für alle Effekte“ anhängen, bei Musik den Satz „Für alle Musikstücke“.
2. Die Länge einstellen, das Ergebnis als **MP3** speichern (Effekte 128 kbit/s mono, Musik 128 kbit/s stereo) und Stille am Anfang abschneiden.
3. Genau so nennen wie in der Tabelle und in den Ordner `audio/` legen.
4. `node test/audio.js liste` schreibt die Liste der vorhandenen Dateien neu (`audio/liste.json`). Ohne diesen Schritt findet das Spiel die Datei nicht.

**Testklänge:** In `audio/` liegen für alle übrigen Effekte berechnete Klänge (`tools/klang.js`). Eine echte Aufnahme mit demselben Namen ersetzt sie einfach. Gibt es mehrere Fassungen, dann alle ersetzen oder die übrigen Testklänge löschen, sonst mischen sich echt und berechnet.

**Für alle Effekte:** `Style for all: warm, playful, real animals, close and natural, soft attack, no reverb tail, no speech, not scary, not shrill.`

**Für alle Musikstücke:** `Instrumental only, no vocals, original melody, no imitation of any existing song or artist, even volume, no big intro, no ending, seamless loop, leaves room for sound effects.`

**Größe:** zusammen etwa 1 MB Effekte und 16 MB Musik. Effekte lädt das Spiel nach dem ersten Tippen, Musik erst, wenn sie gebraucht wird.

**Varianten:** Dateien mit `-1`, `-2`, `-3` gehören zusammen. Das Spiel nimmt jedes Mal eine andere, nie zweimal dieselbe hintereinander. Eine reicht zum Anfangen.

**Lautstärke:** 1 ist laut, 0,3 ist leise. Das regelt das Spiel selbst (`js/sounds.js`). Die Dateien dürfen alle gleich laut sein.

**Echt sind schon** (von elevenlabs.io): alle Effekte außer `treffer-1` bis `-3`, `pause` und `klette`, die sind noch berechnet. Vorsicht: `tools/klang.js` würde sie wieder berechnen.

**Musik:** von Kevin MacLeod (incompetech.com), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ganze Stücke, mono, 96 kbit/s, Stille am Ende entfernt, Lautstärke angeglichen. Die Titel müssen im Spiel stehen (`TUNES` in `js/main.js`). Wer ein Stück tauscht, ändert auch dort den Titel.

| Datei | Titel |
| --- | --- |
| `musik-wiese.mp3` | Carefree |
| `musik-start.mp3` | Teddy Bear Waltz |
| `musik-boss.mp3` | Sneaky Adventure |
| `musik-fest.mp3` | Del Rio Bravo |
| `musik-traum.mp3` | Melodie Victoria |
| `musik-hof.mp3` | Cattails |
| `musik-ende.mp3` | Glitter Blast |

## Paket 1: Damit klingt das Spiel schon gut

| Datei | Wann man es hört | Länge | Schleife | Laut | Text für den Generator |
| --- | --- | --- | --- | --- | --- |
| `bellen-1.mp3` | Ein Flitzer oder Wirbler ist entstanden. Kurzes, fröhliches Bellen. Drei verschiedene Hunde. | 0,6 s | nein | 0,9 | Small friendly dog, one short happy bark, close and clear |
| `bellen-2.mp3` | wie oben, andere Fassung | 0,6 s | nein | 0,9 | Medium dog, one short joyful bark, playful, warm |
| `bellen-3.mp3` | wie oben, andere Fassung | 0,6 s | nein | 0,9 | Puppy, one tiny excited yip, cute and soft |
| `treffer-1.mp3` | Drei Gleiche gefunden. Der häufigste Klang, darum sehr weich. Die Tonhöhe steigt in einer Kette von selbst. | 0,4 s | nein | 0,7 | Soft wooden marimba note with a light pop, bright and round, single hit |
| `treffer-2.mp3` | wie oben, andere Fassung | 0,4 s | nein | 0,7 | Soft wooden xylophone note with a tiny bubble pop, single hit |
| `treffer-3.mp3` | wie oben, andere Fassung | 0,4 s | nein | 0,7 | Soft kalimba note with a gentle pluck, single hit |
| `holz-1.mp3` | Holz ist in der Dreierreihe. Klingt zusammen mit dem Treffer. | 0,45 s | nein | 0,6 | Wooden plank lifted and put down, single soft wooden knock |
| `holz-2.mp3` | wie oben, andere Fassung | 0,45 s | nein | 0,6 | Wooden plank dropped softly on wood, single |
| `holz-3.mp3` | wie oben, andere Fassung | 0,45 s | nein | 0,6 | Small log set down on wood, single |
| `tausch-1.mp3` | Zwei Nachbarn tauschen den Platz. | 0,3 s | nein | 0,5 | Quick light paw shuffle on grass, two soft steps |
| `tausch-2.mp3` | wie oben, andere Fassung | 0,3 s | nein | 0,5 | Quick soft swish with two tiny paw taps |
| `tausch-3.mp3` | wie oben, andere Fassung | 0,3 s | nein | 0,5 | Soft brush through grass, single |
| `richtig-1.mp3` | Eine Lernaufgabe ist richtig gelöst. Kommt oft, darum tief, warm und kurz. | 0,5 s | nein | 0,6 | Two soft low marimba notes going up, warm and round, short, not bright |
| `richtig-2.mp3` | wie oben, andere Fassung | 0,5 s | nein | 0,6 | Gentle soft chime, short and calm |
| `bello-1.mp3` | Bello sagt etwas. Klingt wie ein freundlicher Hund, der redet, ohne Worte. | 0,8 s | nein | 0,7 | Friendly dog talking softly, short happy grumble and tiny woof, no words |
| `bello-2.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Friendly dog, curious little whine that ends in a soft woof |
| `bello-3.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Friendly dog, two very soft cheerful woofs |
| `bello-4.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Puppy, short curious sniffing |
| `bello-5.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Puppy, one soft friendly whine |
| `bello-6.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Playful puppy, short happy panting |
| `bello-7.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Puppy, tiny whimper and a soft woof |
| `bello-8.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Small dog, quick excited sniffing |
| `geschafft.mp3` | Das Level ist geschafft. | 2,5 s | nein | 1 | Short happy fanfare with ukulele, glockenspiel and hand claps, one joyful dog bark at the end |
| `pause.mp3` | Zu viel Trubel, alle machen eine Pause. Gemütlich, nicht traurig. | 2 s | nein | 0,8 | Cozy sleepy melody going down, soft music box, ends with a gentle dog yawn |
| `sticker.mp3` | Du bekommst einen Sticker. | 0,8 s | nein | 0,8 | Paper sticker peel and soft pat, followed by a small sparkling chime |
| `flitzer-1.mp3` | Ein Flitzer rennt durch die Reihe. | 0,7 s | nein | 0,8 | Small dog running fast from left to right on grass, light quick paws with a soft whoosh |
| `flitzer-2.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,8 | Rabbit dashing by, quick light hops with a soft whoosh |
| `wirbler-1.mp3` | Ein Wirbler wirbelt alle ringsum auf. | 0,9 s | nein | 0,9 | Playful cartoon twirl whoosh ending in a soft confetti pop, warm |
| `wirbler-2.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,9 | Playful swirling wind with tiny bells and a soft confetti burst |
| `tippen.mp3` | Ein Tier ist ausgewählt. | 0,15 s | nein | 0,35 | Tiny soft paw tap on wood, single, very short |
| `musik-wiese.mp3` | Gartentor, Blumenwiese und Hundewiese. Das hört man am meisten. | 90 s | ja | 0,45 | Cheerful calm instrumental for a children’s game in a sunny garden, ukulele, soft whistling, light hand percussion, walking tempo 100 bpm |
| `musik-start.mp3` | Startseite und Karte. | 60 s | ja | 0,5 | Warm friendly instrumental, acoustic guitar, glockenspiel, morning in a garden, easy walking tempo 95 bpm |

## Paket 2: Mehr Leben

| Datei | Wann man es hört | Länge | Schleife | Laut | Text für den Generator |
| --- | --- | --- | --- | --- | --- |
| `nein-1.mp3` | Das geht hier nicht. Freundlich, kein Fehlerton. | 0,4 s | nein | 0,5 | Small dog, short puzzled whimper, cute, gentle |
| `nein-2.mp3` | wie oben, andere Fassung | 0,4 s | nein | 0,5 | Dog, one soft short whine |
| `nein-3.mp3` | wie oben, andere Fassung | 0,4 s | nein | 0,5 | Puppy, one gentle short whine |
| `pfeife-1.mp3` | Die Hundepfeife ruft alle einer Sorte. | 0,8 s | nein | 0,7 | Soft wooden toy whistle, two friendly notes going up, not shrill |
| `pfeife-2.mp3` | wie oben, andere Fassung | 0,8 s | nein | 0,7 | Low soft whistle with a strong trill |
| `kissen-1.mp3` | Kissen machen alle ruhig. | 0,6 s | nein | 0,5 | Soft fluffy pillow pat with a small relaxed sigh of a puppy |
| `kissen-2.mp3` | wie oben, andere Fassung | 0,6 s | nein | 0,5 | Plump cushion squeeze, soft and fluffy, tiny content hum |
| `landen-1.mp3` | Tiere landen auf der Wiese. Sehr leise. | 0,25 s | nein | 0,35 | Very soft small paws landing on grass, single |
| `landen-2.mp3` | wie oben, andere Fassung | 0,25 s | nein | 0,35 | Very soft tiny thud on a meadow, single |
| `schlaflied-1.mp3` | Das Schlaflied macht alle ruhig. | 2 s | nein | 0,8 | Short gentle lullaby on a music box, warm and slow, calm ending |
| `schlaflied-2.mp3` | wie oben, andere Fassung | 2 s | nein | 0,8 | Short gentle lullaby on an acoustic guitar |
| `frechdachs-1.mp3` | Der Frechdachs spielt einen Streich. Frech, nicht gruselig. | 1 s | nein | 0,9 | Cheeky small animal grumble, funny and grumpy, cartoon like, not scary |
| `frechdachs-2.mp3` | wie oben, andere Fassung | 1 s | nein | 0,9 | Cheeky giggling badger grunt, funny, mischievous |
| `frechdachs-3.mp3` | wie oben, andere Fassung | 1 s | nein | 0,9 | Small pig, one deep content grunt |
| `lachen-1.mp3` | Der Frechdachs muss lachen. | 0,9 s | nein | 0,7 | Small animal, short squeaky giggle, happy |
| `lachen-2.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,7 | Bear cub, short soft chuckle, happy |
| `lachen-3.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,7 | Goose, short funny laughing honk, soft |
| `lachen-4.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,7 | Puppy, one joyful squeal |
| `lachen-5.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,7 | Duck, soft happy quacking |
| `bauen.mp3` | Ein Haus auf dem Bauplatz ist fertig. | 2,2 s | nein | 0,9 | Three wooden hammer knocks, a small saw, then a proud bright chime and a happy bark |
| `abzeichen.mp3` | Ein Abzeichen, oder ein neuer Ort beginnt. | 1,5 s | nein | 0,8 | Bright small glockenspiel flourish going up with soft sparkles |
| `huepfer-1.mp3` | Ein Kaninchen hüpft oder buddelt. | 0,5 s | nein | 0,7 | Springy soft boing of a hopping rabbit, small and cute |
| `huepfer-2.mp3` | wie oben, andere Fassung | 0,5 s | nein | 0,7 | Two quick bouncy hops with a bit of soft digging in soil |
| `huepfer-3.mp3` | wie oben, andere Fassung | 0,5 s | nein | 0,7 | Trampoline, one quick springy bounce |
| `miau-1.mp3` | Eine Katze ruft oder putzt. | 0,7 s | nein | 0,7 | Kitten, one short friendly meow |
| `miau-2.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,7 | Cat, soft happy trill |
| `miau-3.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,7 | Cat, short purr with a tiny meow |
| `miau-4.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,7 | Male cat, one short friendly meow |
| `miau-5.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,7 | Playful kitten purring |
| `musik-boss.mp3` | Ein Frechdachs sitzt auf dem Weg. Lustig schleichend, nicht bedrohlich. | 60 s | ja | 0,5 | Playful sneaky instrumental, pizzicato strings, bassoon, wood block, mischievous and funny, never threatening, 110 bpm |
| `musik-fest.mp3` | Möhrengarten, Spielplatz und Festhügel. | 90 s | ja | 0,45 | Happy village garden party instrumental, small accordion, ukulele, whistling, light snare, bouncy, not too fast, 108 bpm |

## Paket 3: Besondere Orte und Helfer

| Datei | Wann man es hört | Länge | Schleife | Laut | Text für den Generator |
| --- | --- | --- | --- | --- | --- |
| `aufwachen-1.mp3` | Eine Schlafmütze wacht auf. | 0,9 s | nein | 0,7 | Old dog waking up, short yawn, then one surprised happy woof |
| `aufwachen-2.mp3` | wie oben, andere Fassung | 0,9 s | nein | 0,7 | Relaxed soft yawn |
| `napf.mp3` | Ein Napf füllt sich. | 0,6 s | nein | 0,7 | Dry dog food poured briefly into a ceramic bowl |
| `fressen-1.mp3` | Volle Näpfe werden geleert. Es schmeckt. | 1 s | nein | 0,7 | Small dog eating crunchy dry food, short, close |
| `fressen-2.mp3` | wie oben, andere Fassung | 1 s | nein | 0,7 | Dog licking a bowl, short, close |
| `fressen-3.mp3` | wie oben, andere Fassung | 1 s | nein | 0,7 | Dog eating and smacking, funny, short, close |
| `fressen-4.mp3` | wie oben, andere Fassung | 1 s | nein | 0,7 | Squirrel, quick nibbling |
| `ball.mp3` | Ein Ball springt mit. | 0,4 s | nein | 0,6 | Rubber ball, two light bounces, toy squeak at the end |
| `wind.mp3` | Der Wind dreht sich, ein Windrad dreht los. | 1,2 s | nein | 0,7 | Gentle breeze with a paper pinwheel spinning, soft rattle |
| `klette.mp3` | Eine Klette klebt sich fest. | 0,5 s | nein | 0,5 | Tiny soft sticky pop, like a burr on fur, funny |
| `kueken-1.mp3` | Ein Küken kommt an oder ruft ein neues. | 0,7 s | nein | 0,7 | Baby chick, two soft happy peeps |
| `kueken-2.mp3` | wie oben, andere Fassung | 0,7 s | nein | 0,7 | Two baby chicks peeping softly together |
| `regen.mp3` | Eine Regenwolke kommt oder geht. | 1 s | nein | 0,5 | Light friendly rain shower on leaves, short, with a soft fade out |
| `leine.mp3` | Ein Pfosten der Leine steht oder fällt um. | 0,4 s | nein | 0,6 | Dog leash with a small metal clip, one soft click and jingle |
| `fegen.mp3` | Es wird aufgeräumt. | 0,8 s | nein | 0,6 | Straw broom, two quick light sweeps on a wooden floor |
| `krebs.mp3` | Der Krebs läuft drei Züge zurück. | 0,9 s | nein | 0,7 | Little crab scuttling backwards on sand, tiny quick clicks with a funny reversed swoosh |
| `flitz.mp3` | Der Hütehund Flitz hilft. | 0,8 s | nein | 0,8 | Border collie, one bright eager bark, then quick paws running away |
| `fest.mp3` | Auf dem Festplatz geht es los, oder Rabatz lacht mehr. | 1,5 s | nein | 0,9 | Small village fair, short party horn, happy hand claps and a tambourine |
| `ende.mp3` | Das große Tierfest am Ende. | 5 s | nein | 1 | Joyful party moment, many animals together: happy barks, meows, chirps, warm accordion chord and confetti pops |
| `musik-traum.mp3` | Heuboden und Dächer. | 90 s | ja | 0,45 | Dreamy evening instrumental, kalimba, soft clarinet, brushed drums, quiet and cozy, 80 bpm |
| `musik-hof.mp3` | Hühnerhof und Windmühle. | 90 s | ja | 0,45 | Light country instrumental, soft banjo, fiddle, spoons, sunny farm, relaxed 100 bpm |
| `musik-ende.mp3` | Das Fest nach Level 100. | 45 s | ja | 0,5 | Warm happy evening party instrumental, accordion, ukulele, hand claps, everybody is friends, 100 bpm |

## Schleifen

Musik muss nicht auf die Sekunde passen. Das Spiel blendet das Ende eines Stücks 1,5 Sekunden lang in seinen Anfang über. Darum bitte ohne Schlussakkord und ohne langes Ausklingen.
