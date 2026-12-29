# Novan Aditya — portfolio

Run `npm start` with Node.js 22+ for a loopback preview at http://127.0.0.1:4173. The command builds the site at startup. Rebuild with `npm run build` after editing. There are no runtime package dependencies.

## Publishing

Set the `SITE_URL` environment variable to the final public URL, including the folder if this is a subdirectory deployment. Run `npm run build` and publish only the contents of `dist/`. With a public URL, the build adds the canonical link, absolute Open Graph URLs and sitemap. Without it, the build produces a local preview using relative paths. Use HTTP for ES modules and local font loading.

## Content and controls

- Edit the profile, project entries, outbound URLs and structured data in index.html. The contact link opens LinkedIn.
- The three illustrated scenes are original AI artwork. The character is fictional. Switch scenes using arrows or a horizontal swipe. Move over the illustration to steer the particles, tap for sparks, or tap the headphones in the first scene for sound. Music is synthesized locally after a click.
- Each page load starts with visual motion on and sound off, including when the system requests reduced motion. The motion button pauses effects for the current visit. The animation clock stops when the hero is offscreen, the tab is hidden, or a dialog is open. The drawing code is in atmosphere.js. The standalone motion-preview.mp4 renders just the three effects and is not needed for deployment.
- The reel is a 20-second HTML motion sequence driven by the timeline in app.js. There is no streaming video dependency.
- Public project screenshots come from the supplied sites and Google Play. The original language of those captures is preserved. The English study panels use example data. NextShop is listed as an archive until its domain is reachable.
- Night Run is an original software-rendered 3D game in arcade.js. Steer with left and right arrows or taps. Pause with P or Escape. The site stores the best score, achievements, recent public commit metadata, and theme preference locally.
- The Manrope and Anton web fonts are self-hosted. Their licenses and the license for the Taste Skill motion modules are included.

## GitHub City and Dev Lab

Explore uses a dated contribution calendar from https://github.com/users/frostextreme11/contributions. One lot represents a day. The height uses a square-root scale so smaller contribution counts are legible. An inactive day is a flat lot. Click or touch a lot, scrub the date or focus the map and use arrow keys. Rotate by dragging, zoom using +/− or pinch, then choose Drive from here. Night Run projects successive days along the left and right sides of the road, wrapping after the final date. Switching back parks the game.

Calendar counts are contributions as shown on the public GitHub profile. They do not measure code volume. The snapshot in github-snapshot.json is refreshed at build time when stale. Run npm run sync:github followed by npm run build to refresh it manually. The local server and Vercel source builds additionally use api/calendar.mjs with a one-hour cache when the city comes into view. An exported static site has no server function, so its skyline updates on rebuild. If GitHub changes its calendar markup, the validated last snapshot stays in use.

Activity fetches two recent public commits each from Digital Squad, NovaNext and Qafa when opened, with a 30-minute local cache and bundled fallback. The Stack Galaxy links to those project panels and their Behind the Code details. Technology icons are from Simple Icons v14 (https://simpleicons.org/), stored locally. Their trademarks belong to their respective owners.

Type help in the terminal. It is a local command palette with an allowlist, never a system shell. Enter dev, press ~ outside an input or tap the NA mark five times in 2.5 seconds to enable developer mode. Exit via Escape or the HUD. The badges command lists unlocked achievements.

## AI Studio

The Blue Hour hero uses muted inline playback. The Hidden Heir episodes use /studio/#episode-1 through /studio/#episode-5 with optional start times such as /studio/#episode-4?t=17. Play full series starts at episode 1 and stops after episode 5. The vertical ad collection at /studio/#ugc plays 20 ads in the order of the .short links in studio/index.html. Each fragment matches the MP4 and WebP basename. Cards with data-captioned have embedded English captions and skip the external VTT track. Their English WebVTT files sit alongside the MP4s. Serve VTT as text/vtt and enable MP4 range requests. The portrait buttons, preview strips and captions are timed to the current edits.

Open /studio/ from the AI Studio link. The three initial entries are fictional concepts with AI stills. Edit studio/films.js to change the published copy and shot lists. Keep production prompts and private briefs outside studio/ because the build publishes the entire folder.

To publish a film, put the optimized MP4 in studio/ and set the matching video field to its filename, or use a direct HTTPS MP4 URL. Check the shot list and format against the final edit. Empty video fields display a concept still. Each entry uses its id plus 320.webp, 800.webp and 1672.webp as poster variants. Run npm run build and publish dist. Use /studio/#train, /studio/#rouge and /studio/#coffee for direct links.
