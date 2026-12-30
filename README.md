# SLOP BOY

A handheld console for FiveM. Your character pulls it out of their pocket, everyone sees it in their hands, and you play on it without leaving the server.

[עברית](README.he.md)

![SLOP BOY](docs/img/console.jpg)

| In the hand | Playing a game |
| --- | --- |
| ![In the hand](docs/img/in-hand.jpg) | ![In a game](docs/img/in-game.jpg) |

## What is in it

- **SLOP games.** The browser games from [slop.grapeseedstudios.com](https://slop.grapeseedstudios.com/), opened full screen over FiveM. Invite somebody standing next to you into your room.
- **Retro arcade.** Four games that run inside the resource, with no website: Philip Runs, Burger Stack, Long Dog and Jailbreak.
- **One leaderboard per server.** Get into the top ten, type your name, and a new record is announced to everyone online. Scores are stored in resource KVP, no database.
- **Shows.** In Freestyle King you can go live: people close by hear the beat, read the words over your head and cheer.
- **Only with free hands.** No weapon, no phone, nothing being carried.
- **English and Hebrew** console text. Most SLOP games are in Hebrew.

![Retro games](docs/img/retro.jpg)

| Leaderboard | Record announcement |
| --- | --- |
| ![Leaderboard](docs/img/leaderboard.jpg) | ![Record](docs/img/record.jpg) |

## Requirements

Qbox, QBCore or no framework. Legacy and GTAV Enhanced files are included. It has been run on a Qbox server on Enhanced; QBCore and Legacy have had less testing.

## Install

1. Put the folder in `resources` and name it `slop_gameboy`.
2. Add `ensure slop_gameboy` to `server.cfg`, after your framework and inventory.
3. To use it as an item, paste `install/ox_inventory.lua` (ox_inventory) or `install/qb-core.lua` (QBCore) into your items, and copy `install/slop_gameboy.png` into your inventory images.

Take it out by using the item, pressing F9 or typing `/gameboy`. You need the item on you unless `Config.NeedItem = false`.

## Controls

| Action | Keyboard | Controller |
| --- | --- | --- |
| Pick a game | Arrows or mouse wheel | D-pad |
| Switch shelf (SLOP / retro) | Up, Down | D-pad |
| Start | Enter or left click | X |
| Put it away | Backspace | B |
| Leave a game | Hold ESC | Hold View |

## Config

Everything is in `config.lua`, with a note next to each line: language, item, which games show, your own games (`Config.Extra`), invites, shows, retro games and announcements.

Server console: `gameboyscores` lists the tables and who is behind each name, `gameboyscores philip 1` removes a row.

## Exports

`exports.slop_gameboy:open()`, `:close()`, `:isOpen()`, `:isPlaying()`, and the client event `slop_gameboy:playing`.

## Good to know

- The SLOP games are loaded from their live websites, so they need the player's internet and can change at any time.
- SeedWars, Elementa and Bars are listed in the code but switched off, because they do not work inside FiveM yet.

## Credits and license

See [LICENSE](LICENSE). In Philip Runs the jump and 100-point sounds come from Chromium (BSD license), the other sounds and music were made with ElevenLabs. Fredoka and Rubik fonts are under the SIL Open Font License.
