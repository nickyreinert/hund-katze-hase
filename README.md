# Pfotentrubel

A match-3 game in German for children from about 7: dogs, cats and rabbits walk to an animal party. Play it at https://hkh.nickyreinert.de. It is a sister of [Disk Fever](https://github.com/nickyreinert/diskfever) with the same rules, but its own world. The concept and the full mapping are in [KONZEPT.md](KONZEPT.md) (German).

Plain JavaScript modules, no build step, no dependencies. The game is saved in the browser and works offline. It collects no data and links to nothing.

## Run locally

    python3 -m http.server

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block modules on `file://`.

## Hidden pages

`#daily` level of the day, `#puzzles` puzzle book, `#god` test mode with any level, sticker, nap and task (also in the settings for parents, or with nine taps on the version number in the settings), `#god-puzzles` puzzle book with everything open.

## Rules from Disk Fever

File names, ids and `FROM` keys are the same as in Disk Fever, so `git fetch https://github.com/nickyreinert/diskfever main && git merge FETCH_HEAD` brings rule fixes over. Keep the own `CNAME`. What differs: texts, pictures, sounds, colours, `GENTLE`, `RELIEF` and `BACKUPS`, and one rule: three chicks (`MAIL`) in a line go to the nest from anywhere. Code names such as `heat`, `FAN` or `boss` are the ones from Disk Fever; KONZEPT.md says what they are here.

## Sounds and drawings

The dog, cat and rabbit are drawn by hand by Anne. The real sounds listed in [SOUNDS.md](SOUNDS.md) come from [elevenlabs.io](https://elevenlabs.io), the rest is calculated by `tools/klang.js`. The music is by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Saves

`localStorage` keys start with `pfotentrubel.`, save codes with `PFOTEN1.`, caches with `pfotentrubel-`. Nothing is shared with Disk Fever.

## Tests

    for t in test/*.js; do node $t; done

`node test/human.js 5,10,20` measures tries per level, `KIND=1` in front plays like a younger child. `node test/bot.js 20 40` plays whole runs.
