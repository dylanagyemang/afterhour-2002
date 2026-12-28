# AFTERHOUR / PS2 CITY

A single static Three.js island with a daytime Y2K city and a rainy midnight counterpart. The original PS2 City flight mechanics, city geometry, traffic, sky, avatar and six walk-in/rooftop clubs are retained. AFTERHOUR adds blue neon midnight light, wet reflections, four original recorded music loops and a direct Day/Night switch. The original city score is available by day and as a fallback if a night recording cannot load.

## Run locally (Windows)

Extract all files first. In the ZIP's extracted folder, double-click RUN-LOCAL.bat if Python is installed, or open a terminal in that folder and run:

    py -m http.server 8000

Open http://localhost:8000 in Chrome or Edge. Keep the terminal open; Ctrl+C stops the server. Opening index.html directly via file:// won't work because JavaScript modules and audio fetches need HTTP. If port 8000 is busy, choose another port, e.g. 8001.

macOS/Linux: use `python3 -m http.server 8000` from the extracted folder. A recent WebGL 2-capable browser and hardware acceleration are recommended.

## GitHub Pages

Create a public GitHub repository (such as afterhour-city), then upload all **extracted contents** at its root, including index.html, js/, vendor/, audio/, and .nojekyll. Do not upload the ZIP itself. In Settings → Pages, choose Deploy from a branch, main, /(root), and Save. The site is static; no npm install, environment variables, or build step are needed. Third-party font downloads are optional; system-font fallbacks work offline.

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
