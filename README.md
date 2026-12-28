# AFTERHOUR / 2002

**[Play AFTERHOUR / 2002](https://dylanagyemang.github.io/afterhour-2002/)**

Explore a 63-block city on foot or fly above the skyline. Visit six clubs, ride the lift to the rooftop, or head to the south pier for a view of the city from the waterfront.

The city now stretches seven blocks north to south and nine east to west. The 14 new blocks extend the east and west shores. Taller towers, cyan office windows, illuminated billboards, and blue fog give the streets a new look after dark.

New visitors start in **Midnight Rain**. The game remembers your last sky choice on this browser.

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

## Run locally

The project includes Three.js, procedural textures, and audio. No npm install or build step is required.

On Windows, double-click `RUN-LOCAL.bat`. You can also start a local server from the repository root with Python.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). Loading `index.html` directly from disk can prevent browser modules from loading.

## Deploy with GitHub Pages

Keep `index.html`, `.nojekyll`, and the `js/`, `vendor/`, and `audio/` directories at the repository root. In **Settings ? Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then save.
