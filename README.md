# AFTERHOUR / 2002 — GitHub Pages edition

This is a complete static Three.js project. All application code, procedural city textures, Three.js, and four original instrumental music loops are included. No server, npm installation, API key, CDN, or build step is needed.

## Publish with GitHub Pages
1. Create a GitHub repository named `afterhour-2002`.
2. Upload the contents of this ZIP (not the ZIP itself) to the repository's root. Keep the `assets` and `audio` folders intact.
3. Commit the changes to `main`.
4. In repository Settings → Pages, under Build and deployment set Source to Deploy from a branch.
5. Select the main branch and /(root), then Save. GitHub displays the resulting URL after deployment.

The URL will typically look like https://YOUR-USERNAME.github.io/afterhour-2002/.

## Run locally
Inside the extracted folder:
```sh
python -m http.server 8000
```
Open http://localhost:8000. Opening index.html as a file may fail due to browser module restrictions.

## Controls
WASD move, mouse/drag look, Shift accelerate, F toggle float, Space rise, Ctrl descend, E interact, T rooftop overlook, V cinematic UI, M mute, R reset. The Places menu travels to clubs and Blue Hour Park.

## Project files
- index.html: interface and entry point
- style.css: styling and responsive controls
- world.js: Three.js scene, world generation, rendering, navigation and audio
- assets/: vendored Three.js 0.160.1 and MIT license
- audio/: original four instrumental music loops (MP3)

The reference screenshots were used only for visual direction and are not included in the project.
