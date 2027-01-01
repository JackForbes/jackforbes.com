# jackforbes.com

A static site: no build step and no dependencies. Upload everything in this folder to any host.
`CNAME` and `.nojekyll` are there for GitHub Pages; other hosts ignore them.

To preview it, open `index.html`, or run `npx serve` in this folder.

| To change | Edit |
| --- | --- |
| Timeline stops | The `.event` list in `index.html`. The comment above it explains the attributes. |
| Timeline photos | They live in `images/timeline/` (16:9), each at 1080px and 640px (`-640`). Swap both files, or add `<img class="photo" src="..." alt="...">` as the last child of that stop's `.event-scene`. |
| Photos on the signs | Replace the `<svg>` inside each `.way` link with an `<img>`. |
| Colours and type | The variables at the top of `styles.css`. |
| The Olympic Mountains | `SKYLINE` in `script.js`. Each peak is labelled. |
| Plants | `FLORA` in `script.js`. |
| The skiing easter egg | `skiEgg` in `script.js`. Type the Konami code to see it. |

Fonts are Big Shoulders Display and Barlow, both under the SIL Open Font License.
The logos belong to their owners. They were captured from the old site, so swap in originals if you have them.
