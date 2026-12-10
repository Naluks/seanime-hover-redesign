# Hover Redesign (Seanime plugin)

Replaces Seanime's hover card on anime posters with a cleaner one.

## What the new card shows
- **Top left:** your watched episodes, like `5/12`.
- **Top right:** your AniList rating (hidden when you have not rated the anime).
- **Middle:** a broadcast icon when the anime is *Releasing* (purple) or *Not yet released* (grey).
- **Bottom:** romaji title, English title, then `Spring 2015 | TV Show` and, below it, the next episode like `Episode 11 in 3 days` (for unreleased anime, the start date when AniList knows it).
- **Buttons:** `+` opens Seanime's own AniList window (a pencil if the anime is already on your list), the heart is the community score, and the last button opens the anime on AniList.

Clicking anywhere else on the poster still opens the anime page.

## How it works
A small script is injected into the page, so the card appears instantly. Details of each anime come from AniList in one batch request and are saved in the browser for 3 hours. If AniList cannot be reached from the page, Seanime's own server is used instead.

## Install
Extensions, Add extension, paste:
`https://raw.githubusercontent.com/Naluks/seanime-hover-redesign/main/hover-redesign.json`

Then grant the permission in the Extensions page. It needs **dom-script-manipulation** (to run the script) and nothing else.

## Files
`hover-redesign.js`, `hover-redesign.json` and this README go in the root of the repository.
