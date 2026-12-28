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

- WASD / mouse: walk and look
- F: fly, Space: rise, C: descend, Shift: boost
- V: toggle first/third person
- T: cycle blue hour, midnight rain, sunrise, and clear noon; direct Day/Night buttons select noon or midnight
- P: drift camera (hands-off)
- M: map, quick-travel to venues and landmarks
- E: dance or operate roof lift
- R: radio station, N: mute, H: menu, G: picture quality

The music starts after you enter with sound. Day/night changes preserve your location and flight state. Adjust picture mode for slower devices.
