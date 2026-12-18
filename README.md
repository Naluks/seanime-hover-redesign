# Hover Redesign

> A cleaner, more useful hover card for every poster.

Hover Redesign replaces Seanime's hover card on anime posters with one that shows what matters at a glance.

| | |
| --- | --- |
| **ID** | `hover-redesign` |
| **Author** | Naluks |
| **Language** | Multi-language, written in JavaScript |
| **Manifest URL** | `https://raw.githubusercontent.com/Naluks/seanime-hover-redesign/main/hover-redesign.json` |
| **Website** | https://github.com/Naluks/seanime-hover-redesign |

## Features

- **Top left:** your watched episodes, like `5/12`.
- **Top right:** your AniList rating.
- **Middle:** a broadcast icon when the anime is *Releasing* (purple) or *Not yet released* (grey).
- **Bottom:** romaji title, English title, `Spring 2015 | TV Show`, and the next episode like `Episode 11 in 3 days` (or the start date).
- **Buttons:** **+** or pencil opens the AniList editor, the heart shows the community score, the last button opens AniList.
- Clicking the poster still opens the anime page.
- The card appears instantly: details are fetched in one batch and kept for 3 hours.

## Requirements

- **Seanime 3.x** with plugin support (developed and tested on 3.10).
- An **AniList account** logged in to Seanime for the editor.

## Recommended companions

- [Exclude Anime on List](https://github.com/Naluks/Remove-anime-already-on-list): replacement cards get this hover card, and the **+** makes an anime leave the row at once.
- [Recently Watched](https://github.com/Naluks/Recently-watched-seanime).

## Installation

1. In Seanime, open **Extensions**.
2. Click **Add extension** and paste this manifest URL:

   ```
   https://raw.githubusercontent.com/Naluks/seanime-hover-redesign/main/hover-redesign.json
   ```

3. Click **Find**, then **Install**.
4. Open the plugin's permission prompt and **grant every permission** it lists (see [Permissions](#permissions) for why each one is needed).
5. Reload the page (**Ctrl+R**) so the plugin starts.

**Updating:** Seanime may not update plugins that use the script permission by itself. If a new version is not picked up, remove the plugin and add it again with the same URL, then reload and grant the permissions again.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `storage`, `anilist` | Reads your list and anime details. |
| `database`, `anilist-token` | The editor saves entries and custom lists to AniList. |
| `dom-script-manipulation` (unsafe flag) | Runs a small script inside Seanime's page. This is how the plugin draws the hover card. Seanime shows a warning for this flag and turns off auto-update for the plugin. |

## How to use it

Hover any poster. That is all.

## Good to know

- If AniList cannot be reached from the page, Seanime's own server is used instead.

## More plugins by Naluks

| Plugin | What it does |
| --- | --- |
| [Entry Page Tools](https://github.com/Naluks/seanime-entry-page-tools) | Watch/Continue button, AniList editor, episode tools and skip buttons on every anime page |
| [Sequel Alert](https://github.com/Naluks/seanime-sequel-alert) | Never miss the sequel of an anime you finished |
| [Planning Watch](https://github.com/Naluks/seanime-planning-watch) | A page that reminds you what to start and what to resume |
| [Studio Follow](https://github.com/Naluks/seanime-studio-follow) | Follow studios and staff, browse everything they made |
| [For You](https://github.com/Naluks/seanime-for-you) | Personal recommendations from your highest rated anime |
| [Check Watched Episodes](https://github.com/Naluks/check-watched-episodes) | Green "Watched" marks on the episodes you finished |
| [Exclude Anime on List](https://github.com/Naluks/Remove-anime-already-on-list) | Hide anime you already have from Home carousels |
| [Recently Watched](https://github.com/Naluks/Recently-watched-seanime) | A "Recently watched" row on your Home screen |

---
Made by [Naluks](https://github.com/Naluks). Found a bug or have an idea? [Open an issue](https://github.com/Naluks/seanime-hover-redesign/issues).
