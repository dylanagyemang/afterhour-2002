# AFTERHOUR / 2002

**[Play AFTERHOUR / 2002](https://dylanagyemang.github.io/afterhour-2002/)**

Explore a 63-block city on foot or fly above the skyline. Visit six surface venues and a basement rave, ride the lift to the rooftop, or head to the south pier for a view of the city from the waterfront.

The city now stretches seven blocks north to south and nine east to west. The 14 new blocks extend the east and west shores. Across the water, a far skyline rings the island, with ferries circling the water and two cable-stayed bridges carrying traffic. Walk or fly up the ramps at the east and west shores. The glowing gate at the far end of each bridge brings you out on the other one, so you can keep going and loop round the city. Flying off any other edge brings you back in from the opposite side, except during a race. It is scenery drawn by code, so it adds no downloads. Taller towers, cyan office windows, illuminated billboards, and blue fog give the streets a new look after dark.

The orbs round the tower on Halo Plaza are made of thousands of beads that pour from above, stream round in bands and drip away below. Walk up to one and it bulges away from you. Along the streets there are utility poles and sagging wires, shop awnings, lanterns, parked bicycles and loose papers.

New visitors start in **Midnight Rain**. The game remembers your last sky choice on this browser.

## Where you start

To leave a game such as Tag, Manhunt or a Pit fight, open the menu and choose **Quit activity**.

You start on the roof just outside [the loft](#the-loft-heists-and-courier-shifts), in first person, looking up between the towers at the planet. **V** switches to third person, and the game remembers which one you chose. A small card has an idea for the night: one of the clubs, the Underground, the Pit, a bet, tag, a manhunt, a race or the sewers. **E** has your visor show you the way and **Q** asks for another one (**X** and **B** on a controller). It goes away by itself after 40 seconds, or when you leave the roof.

You see the way only in first person (**V**); in third person the card says so and has a button for it. The visor leads you step by step: to a hatch before the tunnels, or to the Warren and then along arrows through its alleys. It does so with the display or the visor guide switched off, too. At the Pit, the sewer runner or where a game begins, **E** starts it. **Stop** on the card forgets about it, and so does starting something else. The ideas are `ideas` in `js/main.js`, the card is `js/ideas.js`.

The menu (**H**) has five tabs: **Play**, **Settings**, **Sound**, **Controls** and **Save**. LB and RB step through them on a controller.

## Radio and soundtrack

Entering a club automatically switches to its genre. Leaving restores your outdoor station. Inside a club, R selects what plays outside.

Pick a station from the player's menu or press **R** to cycle through them: Liquid DnB, Jungle / DnB, Synthwave, Techno, House, Trance, UK garage, Chill-out and Hard techno. The arrow buttons and **[** / **]** skip between songs in the same genre. **Auto / Nearby** plays mixed city radio and whatever you hear from the clubs. Skipping a song on Auto switches to that song's genre station. Stations you pick play whole songs.

External playlists keep game music muted. Midnight Rain selects the night lineup, opening city radio with *SOLID STATE* by KNALI. City radio and club lineups crossfade over the final four seconds of each 96-second slot. By day the street leans towards chillstep, most of all at Clear noon and in 1982, day and night. Open **Menu → Sound → Music credits** to see the schedules.

City radio, SUB:LEVEL, races and fights feature four [jungle and drum & bass loops by elevchyt](MUSIC.md) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Browsers without Ogg Vorbis support fall back to the original soundtrack.

## Spotify and YouTube playlists

Open **Menu (H) → Sound**, paste a Spotify, YouTube, or YouTube Music playlist link, and select **Open in Spotify** or **Open in YouTube**. Press Play in the new tab and return to the game. The city ambience stays on if you entered with sound. The radio, club music, and race soundtrack fade out.

Control playlist playback and volume in the external tab. To switch back, pause the playlist there and press **R** in the city or select **Restore game music** in the menu. Closing the playlist tab alone leaves game music muted.

## Sit down and change time

Press **Z** to sit: on the pavement, on a roof edge with your legs hanging over, on a train, or in the air while flying. Near a bench, chair, bar stool or booth, **E / Sit** appears: press **E** to take the seat and **E** again to get up. The same works at the edge of any roof, walkway or platform with a drop below, where you sit with your legs over the side and look out. There are seats on the pavements and at bus stops, in the parks, in the clubs, in the Warren's alleys, on the Rust Line and in B1.

While you sit, **X** or the buttons on screen choose how fast time runs:

- **Slow:** cars, trains, people and rain move at a fifth of their speed.
- **Normal**
- **Fast:** the city runs nine times faster and looks like a long-exposure photo. Cars, flying traffic and trains turn into streaks of light along their routes, white coming towards you and red going away. People blur out of sight and the clouds race.

Outdoors the music keeps its own speed. Moving, jumping, flying or dancing stands you up and returns time to the speed you chose on foot. On touchscreens use the **Sit** button. On a controller, press the right stick to sit and the left stick to change time. **Softer light shows** dims the streaks.

In a club or the party train, the music changes with the time: half speed in slow or bullet time, one and a half times in fast or sloth time, and the pitch goes with it like a record under your hand. Slow time holds back the dancers, lasers and lights together. Fast time speeds up the dancers and moving beams, up to four times, but never the flashes. With **Softer light shows** on, only the people change speed.

### Bullet time and sloth time

Press **X** on your feet or in the air to change the city's speed while you move as normal:

- **Bullet time:** everyone else all but stops, so you can walk between raindrops and fly around cars that hang in the air. Falling slows down as well: step off a roof and you drift down, steering as you go.
- **After-images:** while time drags, you and everybody you fight or run from leave a soft, fading trail of themselves in the air. The city stays sharp. **Softer light shows** makes the trails fainter, and **After-images** in the menu turns them off. See `js/echo.js`.
- **Sloth time:** the city races past you in streaks of light.

Press **X** again for the next one, or use the buttons on screen to go back to normal. Races always run in normal time.

### Train roofs and shelters

Land on the roof of either train and it carries you along. Press **Z** to sit down up there, even through the tunnels of the Rust Line. The canopies over the train stops hold you too.

## People and outfits

Everyone has a face, hands and early-2000s clothes: baggy jeans, puffer jackets, tracksuits, hoodies, crop tops, skirts, fluffy boots and long coats. What people wear depends on where they are. WERK 9 is black with harnesses, ORBITAL has dyed hair and glowing bangles, PARALLELOGRAM is all colour, and the Warren wears workwear and aprons. In 1982 they are in pressed white, and in 2602 in long mended coats. They come in many heights and builds, with different faces, skin and hair, and carry their own things: glasses, scarves, hoop earrings, watches, ties, passes, cameras, belt bags, umbrellas and skateboards. The lists are `WARDROBE` and `MORE` in `js/people.js`.

Choose what you wear under **Menu → Play → Outfit**: Float suit, Hoodie and jeans, Puffer and tracksuit, Rave kit, Warehouse black, Disco or Racer. The outfitter sells fourteen more. The browser remembers it.

**Your look** (**Menu → Play → Your look**, or from the outfitter) changes the rest. Pick your skin, one of the hairstyles and a hair colour. Choose a body and a height from 160 to 195 centimetres, and shape it with sliders for build, muscle, shoulders and hips. The face has its own: jaw, chin, cheeks, nose, eyes, lips, brows and eye colour. Mix hats, tops, bottoms and extras, and dye the top, bottom, shoes, details and visor. Pieces come with the outfits you own, and the ones that belong to no bought outfit are free. Your body turns beside it, and you can drag it round. Three looks can be saved. Your body, face, skin and hair stay when you change outfits. It lives in `js/look.js`, and the shapes in `js/shape.js`. Every hairstyle button shows the style on your own head.

**Helmets:** four of them under **Hats** in your look, three of them free. They reflect the street round you. **Glitch's helmet** is black glass between two long strips of light from brow to jaw, with a thin bright rim, a squared chin and plates over the ears. The outfitter sells it for 300 credits once you have done a mission for [Glitch](#glitch). A saved look that already wore it shows the Round helmet until then. The **Modular helmet** is matt, with a pointed chin and a radio on the side, the **Carbon helmet** has a chin like a beak, and the **Round helmet** is plain and lacquered. What shines on them has the colour of your exhaust and aura, and with Rainbow it drifts through all colours.

The bodies and clothes are drawn by code in `js/people.js`, so clothes and bodies add no downloads. Your own body, and everyone else with a float pack, has shaped muscles, hands that close into fists, a face that blinks and frowns, and hair and cloth that trail behind at speed. The joints are listed at `JOINTS` in `js/core.js`.

Everyone drawn as a full character (you, SWAT, the Pit fighters, racers and other flyers) is sculpted by `js/sculptor.js` on a separate thread: one surface over shoulders and hips, folds in the cloth, and fingers. This takes a few seconds after the page loads. Until then, or if the browser does not allow it, they wear simpler bodies. Touch devices get a lighter version. The crowd keeps its own light bodies. Everyone is drawn with a small head, a narrow waist and long legs. That happens in one place, the vertex shader in `js/core.js`, after the joints have turned, so clothes and poses need no changes. Layered hairstyles are locks that the shader splits into strands. Skin, eyes, brows, hairlines and cloth get their fine detail from the shader in `js/core.js`, only close to the camera, and people outdoors pick up the light of the street around them.

The heads, the hands and four hairstyles (Buzz cut, Side parting, Loose shoulder length, Two rolled buns) come from models: [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) by Quaternius, public domain (CC0). They are fitted to the bodies and packed into `models/heads.bin`, about 850 KB. Choose Vale, Orin, Cass, Wren, Juno, Sol or Moss under **Menu → Play → Your look → Face → Head**. While you work on the face, whatever covers it comes off in the picture. Choosing a hairstyle takes your hat off. The crowd and the other flyers get one of them at random. The game starts without waiting for the file, and if it does not load, everyone keeps the drawn heads and hands. The other hairstyles are grown lock by lock on the shape of the head you chose, in `js/hair.js`.

Cass, Wren, Juno, Sol and Moss are more realistic heads, made from the [Vitruvian Project](https://withinamnesia.itch.io/vitruvian-project-cc0), public domain (CC0). They have a picture of real skin that takes on whatever skin colour you choose, a blink of their own, and teeth and a tongue. Each is a file of about 320 KB in `models/`, plus a picture of the skin of about 90 KB that Cass, Wren, Juno and Sol share. Moss is older and has a picture with wrinkles, about 130 KB. They only load when you wear them, and only you wear them. If a head does not load, you get Vale.

`js/stitch.js` does the tailoring: folds that follow the body, seams, stitches, pockets, zips, ribbed cuffs and worn edges for every garment. Four outfits, four hairstyles and the hair colours Silver and Rose are original designs in the style of early-2010s Japanese role-playing games: Vanguard, Wayfarer, Lancer and Gleaner at the outfitter. `js/shade.js` draws the sun and moon shadows.

`js/motion.js` moves your body through the air. A jump starts with the arms, a long fall tips you flat on the wind, and your legs reach for the ground just before you touch it. Your knees give with the height of the drop, and from very high up you come down on one knee and a fist. In flight you lean in as you speed up, bank into turns and swing your legs forward to stop.

Cars, buses, flying cars and drones are built by `js/vehicles.js`: four street cars, a van, a lorry, a double-decker, four flying cars, a flying patrol car, a police motorcycle, and police, hunter and courier drones. Within about 60 metres of the camera you see the full design. Further off, a simpler one takes its place.

Traffic is run by `js/traffic.js`. Cars keep their distance, brake for you and stop at the lights. Each junction lets one direction go at a time, and the lights change sooner when someone is waiting.

## Super time lapse

Press **B**, hold **T** for half a second, or pick a year on the map (**M**) or under **Menu → Play** to run the city through the centuries around you. Day and night roll over while the years count by, which takes 10 to 13 seconds. Each press or hold goes on to the far future, then back to the opening year, then home to 2002.

- **2602, the far future:** nature has the city. Concrete brutalist blocks, bridges and terraces grow over the old towers, hung with vines, moss and trees. The sea has dropped by 15 metres, so you can climb down and walk out over the dry bed to the wrecks. Cars rust in the streets and the surface clubs are dead. PRISM is a ruin with its lights off. The people who are left live in the Warren and B1, where the lamps and the music are still on. The ringed planet in the sky has broken up: its core is gone, red cracks run through what is left of the crust, and rubble drifts away from it. Midnight brings a thunderstorm with rain.
- **1982, the opening year:** the same city on the day it opened. Everything is white and spotless with a few blocks of red, yellow and blue, and red pipes and ramps cross the roofs. There is hardly anyone about. It never rains: midnight (**T**, or **Night**) brings a dry storm instead, with fog lying in the streets, forked lightning over the water and the towers, and thunder rolling in after it.

You need to be above ground, on foot or flying, to travel. Races, trains, the Warren and B1 work in every era. Reloading the page brings you back to 2002. **Softer light shows** keeps the sky steady on the way and turns the lightning into a slow, dim glow.

## Party train

Three monorail trains cross the city. The line runs beside both bridges and through its own loop gates, so a ride never ends. Press **E** at one of four yellow-green **TRAIN** rings on the pavement to go up to the platform. A train pulls in a few seconds later. When it stops, the lime platform gates and the doors of the party carriage slide open: walk in. Walk out again at any stop, or stay on when the doors close. **Menu → Play → Ride the party train** puts you on board from anywhere. The map marks the stations.

Changing the sky during a ride changes only the view outside. The carriage and its music stay as they were when you boarded, and the new sky's lineup starts when you get off.

The carriage takes its look, lights and dancers from the station you pick with **R** or the station menu:

| Station | Carriage |
| --- | --- |
| UK garage | MOTION |
| Jungle / DnB | SUB:LEVEL |
| Liquid DnB | SUMP |
| Techno, Hard techno | WERK 9 |
| House | PARALLELOGRAM |
| Trance | ORBITAL |
| Chill-out | SOFT RESET |
| Synthwave | Night Drive, its own neon look |
| Underground | CA$H ONLY: brick, boomboxes, bulbs, and the mark of the Goons over the decks |

**The Goons take the car.** Switch to Underground while you ride and three Goons come in through the back door. They pull the side doors open, boot the passengers out (their float packs catch them), send the DJ over the decks and put one of their own behind them. The lights dip, and the carriage is a slice of CA$H ONLY with a new crowd. It takes about nine seconds; Space, Enter or a tap skips it. With **films** off, or in first person, it happens round you while you walk about. They do it at most once a minute; in between, and with the Goons turned off, the carriage just changes. The scene is in `js/takeover.js`.

B1 has its own metro. It hangs from the tunnel roof beside SUMP and passes every 84 seconds, over your head, with a rumble you can hear coming. Press **E** at the **METRO / B1** ring just south of the dance floor to go up to its platform and send for a train, then walk in through the lime gates when the doors open. At the far end it climbs out and joins the city line.

On **Auto** the carriage follows the genre of the song that is playing. **E** dances, or gets off when you stand by the doors at the back. **F** gets you off anywhere: at the station if one is close, otherwise onto the street or bridge below.

### Platforms

Every stop has a furnished platform: station signs, a live departure board, a timetable, benches, vending machines, cameras and tactile paving. On the monorail and the B1 metro, the two lime gates in the middle open when the party carriage stands behind them. The Rust Line's stops are older and have no gates.

### The Rust Line

A second, much older line follows the edge of the island on a rusty viaduct. It comes out of the ground on the east shore, ducks under both bridges and climbs to the Warren. There it goes in through a hole in the sixth floor, stops inside between the flats, and comes out at the far end. Then it dives into a portal on the west shore and crosses under the whole city through B1 before climbing out in the east again. A lap takes about three and a half minutes, and you can ride all of it without changing.

The monorail stands on concrete piers, the old line on riveted iron trestles, and the bridges carry the same cars as the streets, two lanes each way with their lights on at night. The piers and the bridge deck are in `js/piers.js`. The monorail has a streamlined front and back, skirts over the beam, lit windows with passengers and machines on the roof (`js/train.js`).

The pavements have lamp posts with banners and a second small lantern, traffic lights, benches, bins, phone boxes, hydrants, meters, newspaper boxes and about fifty news stands. The small ones are in `js/clutter.js`, the rest in `js/city.js`. The letters on the stands and the police vehicles are built from bars in `js/lettering.js`.

The roofs carry stair huts, water tanks, air conditioning, skylights, washing lines and gardens. The pier has stalls, a ticket booth and bunting, and the parks have ponds, flower beds and a bandstand. All of that is in `js/dressing.js`, and what fills the hall round the Pit is in `js/pithall.js`.

Board at an orange **RUST LINE** ring with **E**: **East Shore** and **North Quay** on the street, **The Warren** on the sixth floor (take a lift), and **B1** in the tunnel south of SUMP. On the street, **E** takes you up to the platform and a train follows; in the Warren and B1, where the ring is on the platform, it puts you straight on board. You can also walk on: the back door of the middle carriage, framed in orange, opens at every stop. **Menu → Play → Ride the Rust Line** boards at the nearest stop. The map shows the line as an orange dashed trail above ground and an orange line below.

There is no club on board, just graffiti, boarded windows, failing lamps and a few passengers. Your station plays through a boombox. **F** gets you off anywhere, and so does **E** at the back doors. In B1 the train runs at floor level and pushes you aside if you stand on the track. **Softer light shows** keeps the lamps steady.

## The Warren

A walled city fills the south-west corner: 53 fused blocks of flats around an old hall in a courtyard, 24 to 62 storeys high. The tallest match the tallest skyscraper in the city. No cars get in. Alleys are 4 metres wide and mostly roofed over, so the lamps burn all day.

- **On foot:** three stairwells climb from the main alleys to roofs on the 24th floor and run down eight floors below the street. Walkways follow the main alleys on floors 6, 18, 30 and 42.
- **Lifts:** three lifts run from the lower streets to the walkways and the roof. Walk in and pick a floor on screen, or press **E** until the one you want lights up. Press **E** at a landing to call a lift.
- **Flying:** slip through the alleys, up the shafts between storeys and along passages cut straight through the buildings. Flight slows down between the walls and returns to full speed above the roofs.

Walk in from any side, or press **M** and choose **The Warren**.

The walls show their age: soot and rust runs, mould, cracks, and brick where the plaster has dropped off. Satellite dishes and aerials crowd the walls and roofs, with cable runs, electricity meters, greasy ducts, torn posters and rubbish in the alleys. The same neglect carries on in the lower Warren and through the B1 tunnels.

If you are lost, read the walls. Tailors' and dentists' posters, lane plates, noodle shop boards, notices from the residents' committee and old paint mention the nearest lift or stairs (電梯 is a lift, 樓梯 are stairs) with a small arrow, and the arrow is always right. They hang mostly at corners and crossings, on the ground, on the walkways and on all four levels of the lower Warren. The stairwells have a **樓梯 STAIRS** board of their own. What they say and where they hang is in `js/waysigns.js`.

### The lower Warren

The walled city goes on below the street: four levels of narrow streets under the main alleys, with flats, shops, lanterns and people who live there. The bottom level opens into a market hall with food stalls, tables and stools, and its doorways lead straight into the B1 tunnels. Walk down a stairwell or take a lift. There is no loading screen on the way. **M → Lower Warren** takes you there.

### The club with no sign

There is a seventh club somewhere in the Warren. It isn't on the map, and nothing outside says what it is. The bass comes through the walls and gets clearer as you get closer. Red 九 marks on the alley walls, starting at the old hall, have arrows that point the way.

Inside: a low ceiling, bare bulbs, dancers in cages, red and green light, and a mix of dark techno and jungle. Skipping a song keeps to whichever side is playing. Once you have walked in, the club stays on your map and in the travel menu.

### CA$H ONLY

The eighth club is a brick cellar in the lower Warren, and it belongs to the Goons. It plays the Underground songs. Kids in hoodies, baggy jeans, puffers and starter caps stand round a ring painted on the floor and take turns in it, between a wall of boomboxes behind chain link, shelves of records and a wall with the crew's logo. **M → CA$H ONLY** takes you to its door, and **Enter** starts a dance battle inside. The room is in `js/cash.js`.

No spirit gets into this club, but its owners do. Now and then, in every year, the music sinks, the whole crowd steps back from the ring and looks at you, and three Goons come forward to **challenge you to a fight**.

- **E** (**X** on a controller) takes the fight. After the first three more of them come through the door, and then The Collector. The crowd stays round you and cheers. All of it pays 150 credits on Normal, up to 240 on Brutal, and 9 popularity, and each win makes the next lot tougher.
- **Q** (**B**) says no. They laugh, and you lose 2 popularity. Leave them waiting and you lose 1. You can also just walk out.

Start it yourself with **The house fight** under **Fights**. The **Goons** switch in the menu turns it off as well. It lives in `js/house.js`.

### The Goons

A crew holds the Warren, above and below ground, and the tunnels. Their mark, **H R $**, is on the alley walls, the tunnel blocks, the walls of the Pit and the side of the old train.

Now and then three or four of them step out in front of you and ask for a toll. In the Warren that happens to anybody. From popularity 10 they look for you in the rest of the city too, and the better known you are, the more often they come and the less often they ask first.

- **Pay** with **Q**, and they leave you alone for a good while. It costs a little popularity.
- **Fight** with **E**. More of them come round the corner after the first lot. A win pays credits and popularity.
- **Walk away**, and they come after you anyway. Sometimes they do not ask at all.

They do not always want a toll:

- **A dare:** from popularity 30 some of them only want to beat the famous one. That pays half as much again. Walk by and you lose a little popularity.
- **Work:** they have a [package](#the-loft-heists-and-courier-shifts) for you.
- **A fixed match:** once you are on the list of the Pit they may tell you to lose your next fight one against one. Agree, go down, and they pay you. Win it, and they come for you. Refuse, and you fight them there and then; lose that and they expect you to throw the match for nothing. Walking out of the ring does not count.
- **A share of your bets:** win three in a row or about 150 credits at [the cage](#the-pit-and-the-rankings) and they want half of it.

| Who | What to watch for |
| --- | --- |
| Lookout | Quick and light, in a mask and a hood |
| Bruiser | Slow, big and hard to move |
| Bottler | Throws bottles: get off the red ring |
| Trigger | A revolver: step off the thin red line before it fires |
| The Collector | Comes himself every third time you beat them |

They also take the third wave of Pit survival and every fourth one after it. Start a fight from the games menu or **Menu → Play → The Goons**. Switch them off with **Goons** in the menu. They are there in 1982, 2002 and 2602. The crew is in `js/goons.js`, their clothes in `js/goonwear.js` and the logo in `js/goonmark.js`, from `art/goons.webp`.

## PRISM

A mega mall fills four blocks by the north-east shore: eight floors round an open atrium, with a roof garden on top. Inside it is dark on purpose, so the light comes from the shops, neon edges, a ticker that runs round every balcony and hundreds of adverts for things that don't exist. The outside is one big screen covered in billboards.

- **Getting around:** walk in from any side. 32 moving escalators and two lifts connect the floors, and the lifts go on to the roof. Stand still on an escalator and it carries you.
- **Things to find:** an arcade, an aquarium, a food court, a cinema, sleep pods, a holographic dance floor and more, two to a floor. There are more than 200 seats.
- **Visor adverts:** in first person (**V**) the mall beams small adverts onto the edges of your visor. Many are for the nearest shops, with an arrow and the distance. They stop when you leave the mall, open a menu or turn the display off (**O**). **Softer light shows** removes the glitches.
- **Roof garden:** lawns with real blades of grass and flowers, leafy trees and bushes.
- **Music:** on **Auto / Nearby** the mall plays its own synthwave and chill lineup. It starts at the doors and the street fades out.

Press **M** and choose **PRISM**, or **Roof of PRISM** to land in the garden. The mall's mirror floor needs reflections, so it looks best on High or Ultra.

## B1 underground and SUMP

Look for cyan hatches around Halo Plaza and at four outer intersections. Press **M** and select a cyan dot to travel to a street hatch. Step inside the ring and press **E** or tap **Underground** to descend. **Menu → Play → Explore underground** takes you straight to the south entrance.

Walk or fly through the tunnels 24 metres below the streets. The underground map shows eight cyan exits and the pink dance floor beneath Halo Plaza. The tunnels are dim and foggy, with failing ceiling lamps, turning red beacons, rust, rubble and spray paint. Follow the lasers and coloured strips into **SUMP**, where a DJ and crowd dance to a rotation of melodic techno, jungle and drum & bass under a full laser show and a strobe. Press **E** to dance.

CA$H ONLY has its own day and night sets. The Warren, B1 tunnels and the Pit mix Underground by H.R.$. and Raheem Lavin with the current SUMP, WERK 9 and NINE DRAGONS sets. Carlos the Fifth features on *Off Ya Dome*. Select Underground on the radio to hear full tracks. **Sewer music** controls the separate sewer run. The song buttons step through the mixed queue. SUMP bleeds in, muffled at first, as you get close and takes over on the dance floor. A station you picked on the street returns when you go back up.

**Contains flashing lights.** The strobe stays below three flashes a second. **Menu → Settings → Softer light shows** turns off the strobe, lamp flicker and beacon flashing.

The lime line on the map is the metro tunnel. It loops like the bridges do: walk or fly through the glowing lime gate at either end and you come in at the other end.

Use **E** at any cyan exit to emerge on the corresponding street. **Menu → Play → Return to street** brings you back to Halo Plaza. You can also start Channel 02 from below and return to the tunnels after the run.

## Channel 02 sewer run

Choose **Menu → Sound → Sewer music** to switch between *By Your Side* by Gwamm Music (liquid DnB, cued at 1:02), *Spillway* (original atmospheric jungle), *Tides of Existence*, *Quiet Singularity*, *Fading Orbit*, *Shape of Gravity*, *Fragments of Light*, the newer NCV and Gwamm Music tracks or *AI*. Retrying keeps the beat going. Leaving restores the city mix.

Press **U**, choose **Menu → Play → Sewer run**, or climb into the sewer runner to fly through a 1.28 km armoured service tunnel in first person. Its colour changes every 256 metres: violet, amber fog, a near-blackout in indigo, red, then teal. The plating is rusted, sooty and missing in places, with old satellite dishes, aerials, wiring, meters, weeds, rubbish, flyers and tags along the walls. **Balanced** picture quality keeps the objects and leaves out the rust and soot. Lights and barriers swell on the beat. Forward movement is automatic. The tunnel twists, climbs and dips, and each bend pushes you towards the outside wall, harder when you boost. **Softer light shows** halves the bends, stops the camera tilting and holds the lights steady. Steer up, down and sideways through the gaps in 20 scanline barriers to beat your saved high score. The gaps sit at different heights. A missed gap costs one point of the possible 20 and the run continues.

Use **A/D** to steer sideways, **W/S** to climb and dive, **Shift** to boost and **Space** to brake. The arrow keys and on-screen buttons work too. Press **Enter** to retry, **L** to switch endless on or off, or **U** or **Esc** to return to your previous city location. On touchscreens, use **Retry** or **Exit**.

### Endless run

Tick **Menu → Play → Sewer run → Endless**, press **L**, or use the **Endless** button during a run. Barriers keep coming in a new order each time and there is no finish. The score is your streak: each barrier cleared makes the run slightly faster, and a miss resets the streak and slows you down. The browser saves your best streak separately from the 20-barrier score. Changing the setting during a run starts a new one.

### The sewer runner

A hover racer is parked beside the south entrance in B1, under a lime **SEWER RUN** sign and marked with a lime dot on the underground map. Its canopy opens as you walk up. Press **E** or tap the button to get in and start the run. When you leave the run, you are back beside it.

The look is inspired by [HelloRun](https://helloenjoy.itch.io/hellorun) by HelloEnjoy. All geometry and shaders here are original.

## Skyline jetpack race

Press **J** or open **Menu → Play → Jetpack race** to start a 20-gate time trial. After the three-second countdown, aim with the mouse and hold **W** to fly. **Shift** boosts, **Space** climbs, and **C** dives. On touchscreens, steer with the stick and drag to look.

Fly through each cyan ring in order. Orange shows the following gate. Every ring has its own clock, about five seconds. Save up to two seconds for the next one by being early. Run out and the race is over. From the seventh on, every other ring drifts slowly up and down, so brake before the corners. The numbers are at the top of `js/race.js`. The arrow points toward your target and the height cue tells you when to climb or dive. Your best time stays in this browser. Opening the menu or map, or switching tabs, pauses the race. Press **J** during a run to quit or after finishing to race again.

Every race, police chase, fight, siege and rescue opens with a random fast song, about two times out of three hard techno and otherwise drum & bass or jungle. The last four openers wait their turn. Tag, manhunts and roof runs do the same. The list is `fights`, and the share of hard techno is `HARD`, in `js/radio.js`. Your previous station returns afterwards.

## With friends

**Menu → Play → With friends** opens a room for up to four. **Open a room**, then send the link or the six-letter code; friends open the link, or type the code and choose **Join**. You see each other, with names, anywhere in the city, its clubs and the underground, as long as you are in the same year.

**Finding each other.** Whoever is more than about 18 metres off has their name and the distance over them, in first and third person, and an arrow at the edge of the picture when they are out of view. It says *underground* or *on the surface* if only one of you is below. On the small map every friend is a dot in their colour, and an arrow at its edge when they are further away; on the big one (**M**) they have their names, an initial in their dot and a tip that shows which way they face. The list beside that map begins with your friends: which part of the city or the underground each of them is in, and how far off. Click one to go there. A hollow dot is on the other side of the street. Whoever is in another year, or busy, is named above the small map. **Go there** in the menu, or a click on their name or dot on the big map, takes you to a friend, also down into B1, the Pit, the lower Warren or CA$H ONLY, and back up. Not while you are in a fight or a race, and not across the years.

**Seeing each other's fights.** If a friend fights on their own, whoever is near sees the enemies too, with a health bar in the friend's colour: the possessed from the clubs, Goons, the special unit, monsters, and officers on foot or with a jetpack. It makes no difference when you joined or arrived. Choose **Fights / Help fight nearby monsters** within 85 metres to attack them. If you are already fighting nearby, your attacks can hit them too. The encounter owner resolves damage. Separate Pit matches stay isolated. Use a shared Pit mode to fight together. See `js/watch.js`.

While somebody is in the room with you, **tag** (over the city and in the Warren, flying or on foot), the **Warren manhunt** and both **casual races** start for everybody. Computer players fill the empty places, take over when somebody drops out, and play on for whoever was busy when it began. The menu does not pause a game with friends, and the short scene with the police is left out.

**Manhunt with friends.** The same hunters look for all of you, five when there are two of you and six from three on, flying or on foot. Nobody fills the empty places.

- Each of them goes after whoever they see, and the others come to help. Stay in one spot too long and two of them come for you, as on your own.
- Whoever is caught stays there on their knees. Everybody sees a green sign over them, also through walls. Stand beside them for two seconds and they are free again, with three seconds in which nobody can touch them. The one who caught them goes off to look elsewhere after a few seconds.
- It lasts two and a half minutes. If one of you is still free at the end, you have won: full pay for whoever is free, half for whoever is caught. If all of you are caught at once, it is over.
- Camouflage and fast motion work, but time runs the same for everybody, and there are no near-miss films. Your personal best only counts the manhunts on your own.

If whoever opened the room stops, the game ends for all. Anybody else can leave and the others play on.

**One playlist for all of you.** In a room everybody hears the same song at the same moment, wherever they are, clubs, races and fights included. Anybody can skip it with the player, change the station, or pick a song under **Now playing** in the menu, and the others are told who did. If two of you skip at once, it counts once. Under the people in the room:

- **Listen together** is on by default. Without it you hear your own music and the others carry on.
- **Only I change the music** is for whoever opened the room.

No music is sent. The host's game says which song is on and how far in it is, and everybody's game keeps its own recording in step: a little faster or slower when it is slightly off, a jump when it is far off. So the tracks made in the browser and a file of your own are not part of it. The clock runs on while a tab is hidden, and you are back in step when you return. See `js/jam.js`.

**Invasion** (Menu → Play → Fights) becomes a raid you fight together, in any year: three waves, more enemies the more you are, and a strength that rises with the raids you have won. The host has to be out in the open street, and everybody lands there.

- Each enemy is after one of you. Hit one that is after a friend and it turns on you, so you can pull it off them. If the friend has just hit it or holds it, it stays with them and your blow simply counts. You cannot grab it then.
- You see each other's beams, blasts, shockwaves and auras, and the health of your friends under your own. Your attacks do not hurt each other.
- Whoever has no health left stays down, and their enemies go to whoever is nearest. A green sign and a ring on the floor show where, also from far off. Stand inside the ring for two and a half seconds to help them up; the sign fills as you do. Whoever is down sees who is nearest and when they are being helped. Everybody gets up when a wave is over. When all of you are down, the raid is lost.
- Nothing slows time and the short films are left out, because the others fight on. You cannot taunt either.

**The Pit** (Menu → Play → Fights → With friends) has four fights for the room. Everybody is brought to the cage, from wherever they are:

- **Free for all together:** everybody against everybody, filled up to six with fighters who also go for each other. There is no helping up. Last one standing wins.
- **Team tournament:** all of you against as many fighters, so four against four with a full room. Quarter-final, semi-final and final, each harder. Friends can help each other up.
- **2 v 2:** friends against friends, the first team to win two rounds. Teams are drawn afresh every time. With two or three of you a fighter fills the empty place. A round is over when all the players of one side are down.

- **Survival together:** waves of the possessed, monsters, Goons and bosses without end, more of them the more you are. Friends help each other up, and everybody gets up after a wave. It is over when all of you are down. Your best together is kept apart from your own record.

The level chosen by the host counts. In the fights between friends the things you have bought make no difference to how hard you hit or how much you take, one blow can take no more than 45 of your 100, and nobody can be grabbed. You do not get better by waiting, and only blows that land keep you in the air. The fights open to everybody, however popular you are, and do not count for the ranking list.

**Siege of the city, 2602** (Menu → Play → Fights → With friends) takes the room to the future. Three rifts and one more for each of you are open all over the map. Split up or stay together: whoever comes near one wakes it, two lots of guards come out, and it shuts once they are beaten. Leave one and it stays open. After seven minutes, or when all are shut, everybody meets at the Halo for three waves and the **Rift Tyrant**, who is stronger for every rift left open. Every open rift has a violet sign with its distance, and who is there, in first and third person. On the way between them, with nobody near, you are out of the fight: the usual display is back, and the controller and touch buttons for the view and for flying work as always. Alone and down, you get up by yourself after a while, as long as somebody else is still standing. A win counts as a rift siege for everybody.

Everything else stays your own: all other fights, police, missions, broken windows, trains, weather and credits are not shared. Keep the game's window in view while you play: a hidden tab stands still, and the host's tab also moves the computer players.

There is no server. Everybody is connected straight to whoever opened the room (WebRTC), and the room closes when they leave. Two free public services help them find each other: PeerJS passes on the first greeting, and STUN servers of Google and Cloudflare tell each browser its own address. Friends in a room can therefore see each other's internet address. Some networks, mostly at schools, offices and on mobile data, block direct connections; then it says so. See `js/link.js` for the connection, `js/room.js` for the room, `js/tag.js` and `js/manhunt.js` for the games in the Warren, and `js/squad.js` for raids, the Pit and the siege.

## Casual races

Three others with jetpacks wait by a glowing pad, ready for two laps. Press **E** on the pad, or choose a race in the menu:

- **City loop:** 1.7 km, starting in Halo Plaza. It winds through the alleys inside the blocks, hardly wider than you are, and through a hall of columns, with stretches of avenue between them.
- **Warren loop:** a full kilometre with 40 bends, winding up and down through the alleys, a passage and past the courtyard, starting at the Warren's north side.

A see-through path of light shows the way. Nothing steers for you: fly where you like, and cut a corner if you can find a way. What counts is how far along the path you are, and that stands still while you are away from it. Stray too far and you are asked to come back: an arrow shows the way, and **E** quits the race instead. **Shift** boosts. Press **V** for first person and the path closes round you like the sewer run. The others race about as fast as your boost: flat out on the straights, a little slower in the bends. They go wide before a bend and cut close past the inside, use slipstreams too, and fly round whoever is in the way, so the bends are where you catch them. They make mistakes too: now and then one of them takes a bend too late and ends up in a window or wide of the path, more often when they are ahead of you. Fly close behind one of them and their slipstream makes you up to 13% faster. They ease off only a little if you fall behind. Your best time stays in this browser.

In the alleys of the City loop, let go of Boost before a sharp corner. Without it you brake for the bend by yourself; with it you fly wide and into the glass. The first two windows are warnings. After the third, two officers hang on your heels and slow you down while the others get away. On the next open stretch you share a look with two of them, peel off and shake the police: boost round a few corners and stay out of sight. Then fly back to the light and carry on. The police come once in a race at the most, and after them the others ease off and slip up more, so you can still win. **Space** skips the scene, and **Short films** off leaves it out. No police come in 2602, or with the police turned off. See `js/racelaw.js`.

In the Warren nobody calls the police. Break a window there and the Goons lean out of other windows for a while and throw beer bottles at you, more of them the more you break. A red ring shows where a bottle will be when it gets to you: swerve out of it, or you are slowed down for a moment. With the Goons turned off you only lose speed. See `js/racebottles.js`.

## Tag

Press **Y** or choose **Menu → Play → Tag** to play against three other flyers, right where you are if you are out in the open and over Halo Plaza if not. Whoever is it glows orange and has to touch someone else. After two minutes, the one who was it for the shortest time wins. Whoever is it likes to go for you and for whoever is winning, aims ahead of you, and gets faster the longer nobody is caught. Over the city whoever is it, you included, flies 10% faster than the rest (`CHASER` in `js/tag.js`).

A row at the top shows the places while you play: whoever has been it for the shortest time is first.

Names float over the others, even behind buildings, and dots on the small map show where they are. **Shift** gives a short burst that needs time to recharge. Stay in the air, within about 150 metres of the start and out of the clubs, or you become it. Press **Y** again to stop.

Whoever is tagged starts again in the middle of the area, well away from the others, so nobody can tag straight back. The other players also leave whoever has just tagged them alone for 14 seconds in the Warren, or five if that player camps there, and for nine over the city.

**Warren tag** (games menu, or **Menu → Play → Tag → Warren**) is the same game strictly inside the Warren, above ground. A net of light marks the edge when you come near it, and nobody gets out. Third place or better pays 50, 25 or 10 credits. In first person (**V**) your visor shows the others through the walls. The ways through the alleys are in `js/alleys.js`.

**Warren tag on foot** is the same without float packs, for you and for them. Everybody runs, jumps gaps, climbs walls and drops down floors. Soles do not count, so it stays fair. How they move is in `js/afoot.js`.

## Warren manhunt

Start it from the games menu or **Menu → Play → Manhunt**. Four to six flyers hunt you through the Warren. You get 12 seconds to hide, then you have to stay free for two and a half minutes.

If they get you, you see it: on your knees, or held from behind up in the air, with two others coming to look. Then you can go on.

- **Hide:** stand still out of their sight and press **X** for camouflage. Time slows down, and they fly past unless they almost touch you.
- **Run:** once they are after you, **X** is fast motion instead, for getting away when they are close. **Shift** boosts.
- **Slip away:** just before one of them grabs you a key lights up. Press it in time and you are out of reach for a moment. Each time you get less time for it.
- **See them coming:** each of them searches with a cone of light, amber while they look and red when they are after you. In first person (**V**) you also see them through walls.

**Manhunt on foot** has the same rules, but nobody flies. A run at a wall takes you up it, and they climb after you.

**The best way.** Stand still for two and a half seconds in a Warren game and your visor draws arrows along the best route: to another player when you are it, otherwise to a place you reach before whoever is after you. In first person you see them through walls. They stay while you follow them. The computer's players do the same for themselves: when they get stuck they plan a new route around the spot. **Visor guide** in the menu turns yours off. See `js/route.js`.

**No camping.** Anybody who stays in one small spot of the Warren draws attention, also when they pace up and down the same few metres. When you are it in tag, the arrows lead to whoever stands still, at once and before anybody nearer who is on the move. When it is you who stays, for about six seconds in tag and eight in a manhunt (nine and twelve where there is more room), they come straight for you at full speed: whoever is it in tag, the two nearest hunters in a manhunt, camouflage or not. In a manhunt you get a warning three seconds before. Orange arrows show the way they take. Move about ten metres on and they have to look for you again. See `js/camp.js`.

**Near misses.** Slip out of somebody's hands in tag, a manhunt or a police chase and time drags for a second while you bend, spin or roll away, shown in a short film between black bars: from the side, or from in front where walls are close, in first person too. The one who missed you lunges past. In tag, a hand that reaches you while you run sometimes closes on nothing. See `js/nearmiss.js`.

Staying free pays 25 credits and 15 more for each hunter. **Y** ends the game. It lives in `js/manhunt.js`.

## Dancing

**E** dances. The moves follow the tempo of the song that plays where you are: slow sways, rolls and waves below 106 BPM, house steps around 120, stomps and shuffles for techno and trance, and skanks, gunfingers and heel steps for drum and bass. There are seventeen, one after the other every eight beats, and never the same one twice in a row. The crowds in the clubs change theirs with the tempo too. The moves are in `js/dance.js`.

Dancing also follows what happens inside a song. In a quiet intro or a breakdown everybody moves half as fast, with the slow moves, and when the beat comes in they speed up with it. *MAIN STORY* is the clearest case: it is 150 BPM all the way, but its first 26 seconds feel like 75. The real tempo, the first beat and the quiet parts of each recording were measured from the files and are listed in `js/tempo.js`. A new song without an entry there is danced at one speed, by the `bpm` it has in `js/audio.js`. Your own discs count as 130.

## Dance battles

Ranked dancers can call you out while you spend time on a club floor. Challenges become more frequent as you climb. Press **E** to accept for 50% more credits, or **Q** to walk away at a cost of two popularity points. Beat a higher-ranked dancer to take their spot. Against a lower-ranked challenger, losing or quitting drops you to their place. The invitation expires after 18 seconds without penalty.

Press **Enter** in any club, SUMP or NINE DRAGONS. The crowd walks over and makes a ring, and someone steps up. They show a round of moves, then you repeat it: press **W A S D** or the arrow keys as each arrow reaches the line (tap the lanes on a phone; D-pad or the four buttons on a controller). Watch the ring around each target. A green ring means Perfect and restores a little focus. Early or late hits still score inside the wider timing window. Each battle lasts five rounds. Higher-ranked opponents make fewer mistakes and demand tighter timing, with busier patterns across four tiers. The number beside the opponent?s name shows their rank. **Enter** or **Esc** leaves.

A win makes you more popular: 4 for an easy rival up to 7 for the best, and 2 more if you hit nine moves out of ten. In the dance tournament every round you win gives 3 and the final 12.

## Parkour and roof runs

On foot, hold **Shift** and run at things. This works everywhere, in every era.

- **Vault and slide:** you go over boxes and pull yourself up ledges by yourself. **C** slides under bars.
- **Run along walls:** jump beside a wall. **Space** jumps off it. You stay on for almost four seconds, over doors and windows, and in a corner you run up the next wall. Hold sprint while you fall and your feet catch the wall however fast you drop: along it if you look past it, up it if you look straight at it. Each catch costs grip, which comes back on the ground.
- **Climb:** run straight at a wall and keep pushing. The run-up carries you the first few metres, then you go on hand over hand, up to about 50 metres before your arms give out. Push to the side to shift along, **Space** to jump off. You get your strength back on the ground.
- **Grab a wall:** falling past one, press **E** and you hold on. You hang there without pushing. Push towards the wall to climb, away from it to climb down. **E** lets go, or gives you a new grip when your arms are done. In a fight **E** still punches.
- **Momentum:** a sprint starts at about 10 metres a second and builds up to nearly 14 in three seconds. Vaults, wall runs, slides and rolls build it faster. Running into something or landing badly costs you most of it.
- **Roll:** press **C** just before you land and you keep your speed. Land from more than about nine metres without one and you stumble.
- **Quick turn:** **Q** or **Z** in a sprint turns you right round (the right stick on a controller, **9** at any time). On a wall you turn away from it, hold on for a second, and **Space** jumps where you look.
- **Super jump:** hold **Space**. The faster you run, the longer it lifts you: 3 metres standing still, 15 at a run, and nearly 30 with the best soles. A tap is still a small hop, and a second press in the air still takes off.

The outfitter sells **Sprung soles**: walk, run and climb up to 60% faster. With the third level a sprint builds up in about a second to 90% of the boost speed of the jetpack you wear, 56 to 76 metres a second. At full speed a faint aura in your exhaust colour trails behind you. You also vibrate, and run straight through small things: parked cars, lamp posts, trees and stalls. Walls and people still stop you. In first person you see the world through your own aura. Between the walls of the Warren and underground it stays slower, and in a chase it tires like your boost does.

### In first person

Press **V**. You see your own arms pump as you run, your hand on the wall, your hands on the edge you climb and your legs when you look down or slide. The view moves with your steps, dips when you land and widens with your speed. You hear your steps, and your breath when you have run for a while. **Head movement** in the menu turns that off, keeps it light, or adds the whole turn of a roll.

It is `js/freerun.js`: the numbers for momentum and landings are at the top. Roof runs and fights keep their fixed speed, and in the Warren games without flying the momentum is smaller, because the others do not get faster.

People in a crowd stay solid when you stand among them. **Solid crowds** in the menu turns that off, and whoever is right in front of you fades again so you can see past.

### Mach running

Buy **Mach running** from the outfitter (500 credits). On the ground, press **Shift** twice and hold it. You drop into a starting crouch, the shock wave goes off, and you run at 95 metres a second for up to 16 seconds. Steer with the mouse.

- **Buildings below about 60 metres:** you run up the front, over the roof and down the other side without slowing down. Windows burst on the way.
- **Taller ones:** straight through, and you leave a tunnel behind. The police hear about it.
- **The Warren:** nothing breaks there. You run along the walls and upside down under the floors, across the gaps between them, and in the lower Warren too. It is slower so that you can steer.
- **Water** carries you as long as you keep running.
- **Space** leaps, higher if you hold it. **Space** again in the air, or **F**, turns the run into mach flight. Touch the ground in mach flight and you run on, even without having bought the mach run.

It is `js/stride.js`, and `js/mach.js` starts and ends it. In a fight, **Shift** twice is still the mach strike.

### Roof runs

Two timed routes cross the rooftops without the float pack. Soles, long climbs, super jumps and mach running do not count there. Start from the rings on the street or the roof, or from the menu. Fall and you go back to the last mark. Your best run comes along beside you as a second runner.

- **South roofs:** 440 metres over roofs, along two facades and up a round tower. Gold: 56 seconds.
- **West side:** 385 metres, through the gap between two towers. Gold: 50 seconds.

## GOONZ ranks and gear

Reach the top three in Pit combat once to unlock ranked Goon fights under **Fights**. Street encounters remain available. Each ranked challenge has two waves. Buy promotions in order with credits. Mission totals carry forward.

| Rank | Ranked wins | Goon deliveries | Bounties | Popularity | Credits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pawn | 1 | 1 | 0 | 20 | 150 |
| Knight | 3 | 2 | 1 | 30 | 300 |
| Bishop | 5 | 4 | 2 | 45 | 550 |
| Queen | 8 | 6 | 3 | 60 | 900 |

The Outfitter sells the GOONZ Block hoodie after 9 Goon defeats or 3 deliveries and the Crown puffer after 18 defeats or 6 deliveries. Open **Change your look** to pick a Male, Female or Androgynous mesh preset and adjust its body and face.

## The loft, heists and courier shifts

The loft is your place on a roof north-east of Halo Plaza. **Enter** outside a club opens its page. To go there, pick it on the map or in the games list (**Quests** at the top, or hold **`** or LB on the ground).

- **Heists:** nine relics stand on plinths around the city, three each in 1982, 2002 and 2602. Press **E** to take one. That sets off the alarm, and three hits lose it. Relics are too fragile for flight boost or Mach boost. Run or fly at normal speed. Break line of sight or hide in a club or train. Lose the pursuit before returning to the loft.
  - **Calling for help:** at 10 popularity, open **Heists and jobs** during pursuit (default **Enter**). Once per heist, allies can distract pursuers for 12 seconds or the Goons for 9 seconds.
  - **Interception:** one in three ally calls gets intercepted. After escaping, take the relic to the marked Goon drop in 2002. Open **Heists and jobs** to track or start the three jobs in any order. Catch a bounty, win a Pit 1v1 and deliver a Goon package. The Goons return the relic to your loft after the last job.
  - **1982 and 2002:** the police come at once, with everything from [their chases](#the-police): drones, officers, motorcycles, a flying patrol car and a cyber cop. They are after the relic, so nobody books or fines you. If they get hold of you, they pull at it. Shake them off and you have about 16 seconds before they find you again.
  - **Once you have four relics or more**, and when they find you again, the 2002 police bring flying robots along.
  - **2602:** three or four armed robots. A red line shows where one takes aim: change direction before it fires. A bolt costs you speed and boost, their claws cost you a grip.
  - With **City police** off, robots answer the alarm in every year.
- **Era heists:** a relic from 1982 or 2602 has to come home through the years. Press **B** until you are back in 2002. The police there have heard about it, too.
- **Courier shifts** are jobs for the Goons: pick up a package, drop it off, and do not ask. Every delivery adds time, but less with each one, so you have to keep getting faster. From the second package on somebody has tipped off the police, with one star at first and up to three later on, and flying robots from the fifth. In 2602, or with **City police** off, armed robots come instead. Deliver it and the chase is over. Three pulls and the package is gone, the job with it, and the Goons will want a word. A good run makes you more popular. With **Goons** switched off it is an ordinary shift with thieves after you, up to four of them.
  - **In your visor** (first person) a frame shows where the package waits and where it has to go, through walls as well, with the distance. Packages carry the mark of the Goons.
- **Credits:** heists and shifts pay for furniture, plants, arcade machines and more for the loft.

Boost runs dry while you carry something, and you cannot travel by map with a relic.

It is an old workshop with brick walls, tall windows on to the real city, a kitchen, a bed, a desk, shelves for your relics and a terrace with string lights. What it looks like is in `js/loft.js`, what it is for in `js/loot.js`.

## The outfitter

Spend credits under **Equip** at the top of the screen, **Menu → Play → Outfitter**, or from the loft page. There are four tabs: **Abilities**, **Gear**, **Supplies** and **Looks**. LB and RB step through them. Abilities are a web in four coloured fields round a medallion. Every level is a ring of its own with as many beads as its level, and the last of a path has eight sides. What you have learned glows gold, what you can learn now is white, and the rest is grey. The line below says what the one you picked does, what it costs and what you have to do first. On a phone, push the web sideways. Heists, courier shifts, fights and missions in 2602 earn them.

- **Fighting styles:** you start with Street and buy Cyclone, Flurry, Titan and Mind. If you played before they were for sale, you keep the one you had chosen.
- **Fighting skills:** three lessons each. You can do all of this from the start, but not as often as you would like.

| Skill | When you start | After one, two and three lessons |
| --- | --- | --- |
| Bullet combos: quick keys light up after you finish a combo on somebody strong | 30% | 50%, 75%, 100% |
| Giant combos: a combo on a big one leaps for the knees, chest and jaw | 45% | 65%, 85%, 100% |
| Throws: getting hold of big ones, and nobody tearing loose | | 30%, 70%, 120% better grip |
| Counters: strong ones lose their balance when they miss you, and a key lets you answer their counters | | 30%, 55%, 90% more often |
| Danger sense: you feel it when somebody powers up or charges a blast | 20% | 45%, 70%, 95% |

  The police cannot take styles or skills from you.
- **Fighting:** power gloves, a plated vest, a shock coil, a throwing arm, an energy cell for blasts, a psi amplifier for tower power and a focus chip, three levels each.
- **Boost:** a bigger tank and a faster charger, three levels each, for chases and courier shifts. Relics still prevent flight boost.
- **Vitality booster shot:** health comes back slowly by itself, one point a second once nobody has hit you for six seconds, and a wave you win gives back less than it used to. Three levels make it up to three times as fast, sooner after a blow, and give back up to twice as much between waves.
- **Supplies:** Medi-gel gives back 50 health, Adrenaline fills focus and boost and makes you hit harder for 10 seconds, and a Smoke flare blinds everyone after you for 5 seconds. Carry up to five of each and use them in a fight or a chase with **1**, **2** and **3**, a tap, or left, up and right on the D-pad.
- **Jetpacks:** Kestrel wings turn faster, Twin turbines and Comet are faster. Each has its own shape and its own exhaust: two clean cones for the Float pack, fine lines off every feather for the wings, shock rings and a twisted wake for the turbines, and a broad tail full of sparks for the Comet. It comes in thirteen colours and is drawn in `js/exhaust.js`. **No pack, just aura** has you fly on your own power, with a flame round you and a trail behind you when you charge, warp or vanish. Races and tag ignore the pack, so your times stay comparable.
- **Jetpack colours:** under the jetpacks you pick a colour for the body, the stripes and fins, and the lights. They are free and stay when you change to another jetpack. **Original** brings back how it came.
- **Exhaust:** its colour is also that of your aura, your blasts and your beam. **Rainbow** runs through all of them, along the trail, the flame and the beam, slowly and without flashing.
- **Light over the city** (under Looks): **Night City**, 180 credits, makes the whole city look like the inside of PRISM, in every year. It never gets light: the nights are clear or wet, and sunrise and noon become a dark fog, so the **Day** button reads **Fog**. Walls and streets are almost black, neon tubes in crimson, pink, violet and white run along the towers and the pavements, windows glow in the same colours and the streets shine like a polished floor. In 2602 the neon is dead and only the overgrowth glows, and without a sun there is no radiation by day, only the toxic fog. Panels, buttons and maps turn violet and pink with it (`js/night.js`). The radio keeps to its night songs. Clubs and everything underground stay as they are. **City light** brings the days back.
- **Guns:** they change what a quick tap on Blast does. The Spark pistol hits harder, Twin pistols fire two bolts, the Burst rifle four, the Scatter gun eight in a cone, and a tap on the Rail cannon fires a charged beam through everyone in its path. Charged blasts still come from your bare hands and use no ammunition. While your hands recover from one you can go on shooting; only the next charged blast has to wait. Every gun runs empty: 12 taps for the Spark pistol, 10 for the Twins, 8 for the Burst rifle, 6 for the Scatter gun and 1 for the Rail cannon. When power-up is available, the Rail cannon waits for the double-tap window to close before firing. Tap and then hold Blast to power up without spending the round. The number stands on the Blast button. When it is empty, tap **B** twice to reload, which takes about one to one and a half seconds. Tap twice and keep holding, and you [power up](#powering-up-and-exploding) instead. In the Pit guns do 40% less damage, the Rail cannon 64% less. Guns kick when you fire, and in first person both hands hold them. The list is `GUNS` in `js/guns.js`.
- **On foot:** sprung soles, three levels: walk, run and climb faster and jump higher from a run.
- **Abilities:** the warp and the power drain, see [Fighting](#fighting), the explosion, see [Powering up](#powering-up-and-exploding), and [mach running](#mach-running). The first levels only cost credits. The best of them also take missions you have finished, and the card shows how far you are:

  | Ability | Also takes |
  | --- | --- |
  | Warp III | 3 bounties caught |
  | Power drain III | 1 siege of the Warren won |
  | Power drain IV | 1 rift siege won |
  | Explosion | 2 invasions beaten |
  | Mach running | 3 heists done |

  What you already own stays yours. Missions finished before there were locks count too, except bounties, which nobody counted then. The list is `LOCKS` in `js/deeds.js`.
- **Clothes:** fourteen more outfits, from a skater's shorts to a dojo gi, arena armour and a halo.

Prices, levels and what each thing does are in the lists at the top of `js/shop.js`; the other modules read the result from `gear`.

## Surviving 2602

Above ground, 2602 is out to get you. A bar at the top left shows your health and what is hurting you.

- **By day the sun burns.** Shade from a tower, a bridge or a roof stops it, so move from shadow to shadow.
- **At midnight it is acid rain.** Shade is no use then. You need a roof.
- **At dusk it is toxic fog.** It is heavy and lies in the streets: worst below five metres, gone above seventeen. Climb or fly out of it, or get under a roof.
- **You heal** out of harm's way, slowly outdoors and faster indoors. The Warren, the mall, the clubs and the tunnels are safe.
- **If your health runs out** you wake up in the Warren, up to 15 credits poorer.
- **Monsters find you.** After half a minute or so above ground something attacks, and again every half minute to minute after you beat it. The groups get bigger. Fly, or stand on a high roof, and winged ones called drifters come instead. Get far enough away, or press **Enter**, and you have left the fight.

**Dangers of 2602** in the menu turns all of this off. The scavenger mission still works.

### Guarding the scavengers

Scavengers wait by the entrance of the Warren and in the tunnels under Halo Plaza, below a green sign. Press **E** next to one, or choose **Guard the scavengers** under **Fights**. Three of them go into the ruined mall to empty nine crates while monsters come at them from all sides.

- Hit a monster that is after a scavenger and it turns on you.
- When someone goes down, stand next to them for a couple of seconds to help them up. If all three are down, the mission is lost.
- Your visor points at whoever needs you most, and they are green on the map, or yellow when down.
- You get 8 credits a crate and 25 for everyone still standing, and they patch you up.

### Fighting

- **Punch** with the mouse button or **E**, **kick** with **G** or the wheel button. Mix them into combos: which blow comes next depends on what you press. The last blow of a combo sends them flying. Hold **Space** on it to launch them and follow them up. Off the ground, a combo that ends in a punch drives them into the street.
- **Your target** has yellow brackets round it, and the camera turns to it. **4**, the mouse wheel (up for the one on the left, down for the one on the right) or a flick of the right stick picks the next one, and on a touch screen you tap them or the **Target** button. If the target is out of view, an arrow points to it. Look well away by hand and the camera lets go until you strike again, so you can still run. Hold **4** to have the camera to yourself, or switch off **Camera follows your target** in the menu.
- **Warp** is an ability from [the outfitter](#the-outfitter), with three levels for 220, 320 and 450 credits. The first lets you warp every 10 seconds, the second every 5, and the third as often as you like. Powering up gives it back at once. Without it, holding punch does nothing special, there is no vanishing after somebody who flies, and a grab never becomes a human club. Quick keys and counters keep their own way of moving you. Once you own it, hold punch and you vanish and come out behind your target with a blow. Hold **Back** as well to come out in front. With a fully charged blast in your hands, press punch to warp and let go of the blast at their back. It only works if you can see them. Whoever warps is pulled into thin slices of light and put together again at the other end, and so are enemies who do it. In first person the picture stretches and a hole opens in it that you come out of. **Softer light shows** makes that a plain fade (`js/warp.js`).
- **Vanish** comes with the warp, and the first of a row uses it up: press punch or kick again while they are flying. You disappear, come out in front of them and hit them once more, up to three times. Behind something too big to throw it works once.
- **Grab and throw:** press punch and kick together (**E** and **G**, **X** and **Y** on a controller, both buttons on a touch screen). A grab goes through dodges and guards, so use it on whoever keeps slipping away. What follows is up to you: nothing for a **Giant swing**, steer away for a **Shoulder throw**, hold **Space** for a **Sky toss**, or grab in the air for a **Meteor drop**. Whoever is thrown into others knocks them down. Big ones go over your head, but a colossus is too heavy unless you are at full power. A blow that lands while you reach stops it. Big ones are hard to get hold of: a hulk that is fresh and on its feet shakes you off about seven times in ten and pushes you back. Knock them off balance or wear them down first.
- **Getting out of a grab:** they may tear loose, or turn it round on you: press the key that lights up to hold on. Fighters, soldiers and monsters grab you too, and dodging does not help. Hit them first, press punch and kick yourself, or press the key that lights up to break free. The odds for each kind are at the top of `js/grapple.js`.
- **Grabs wear off:** every grab on the same person within about ten seconds makes the next one harder, and the strong learn fastest. Lying on the ground or reeling no longer makes them easy prey. More **Throws** from the outfitter keeps your grip good for longer.
- **How strong they are** decides more than their health: from 10th to 1st place on the list of the Pit, and from patrol robots to super soldiers and bosses, they see more of your blows coming, tear loose sooner and are back on their feet earlier when you stagger them again and again. It is one number, in `js/mettle.js`.
- **They slip you:** now and then somebody goes round your blow or out of your hands, seen from close by. A key lights up. Press it in time and you counter. Too late, and you either stagger for a moment or are thrown back. The stronger they are, the more often it happens and the less time you have. In first person and with fight films off it plays in the normal view.
- **Revenge charge:** throw somebody about or beat on them for too long and they may get up early and charge straight at you. Light blows do not stop it and you cannot grab them on the way. Dash, or hit them with a heavy blow.
- **A grab for every style:** steer forward or not at all and you do the move of the style you fight in: a suplex for Street, a whirl that ends in a slam for Cyclone, a run of quick blows at arm's length for Flurry, a powerbomb for Titan, and for Mind you never touch them: they are lifted and slammed from side to side. In the air each has another one. Throws go to the nearest enemy or the nearest wall, if one is close to the way you throw.
- **Human club** takes both the warp and at least one lesson in **Throws** from the outfitter, and uses the warp up: grab somebody who is staggered while others are near and you often warp from one to the next, swinging the one you hold into each of them, and end with a slam. **Rag doll:** with nobody else around, or when you cannot warp, you slam them into the ground several times instead.
- **The struggle:** strong ones may take your hands instead, and so does anybody you grab while they grab you. You stand hand in hand while both auras flare, seen close up from each side in turn. Press the keys as they light up to push. One miss is forgiven, the second throws you back. Win and they go over your head, for far more than a normal throw. Without quick keys the fresher of you wins, and with fight films off it plays in the normal view.
- **They step in for the big ones:** leap at something big, run quick keys against it or land a great counter with smaller enemies near, and now and then one of them jumps in between. The weak take the blow and go flying, and the big one feels only a little of it. The strong hold it off, and you are pushed back. The stronger and fresher they are, the more likely that is; at full power they rarely manage. See `js/cover.js`.
- **Power drain** is an ability from [the outfitter](#the-outfitter) with four levels, and you start without it. Once somebody has less than 30% of their health left, grab them from close by. You take hold and drink what power they have, get health back, and that finishes them. The fight panel tells you when one near you is weak enough.

  | Level | Credits | Also works on | Health back |
  | --- | --- | --- | --- |
  | I | 120 | Small ones. Quick, without a film. Steer or hold **Space** to throw them instead | 12 |
  | II | 180 | The hardest fighters, captains and super soldiers | 24 |
  | III | 280 | Big ones: hulks, wardens, rams, hybrid walkers | 35 |
  | IV | 420 | Bosses in the Pit, elders and colossi | 45 |
- **Into the next one:** when you finish somebody and another one is within 15 metres, you grab what is left of them and throw it at the next, without a key. Your target moves on with it, and if the next one is knocked off their feet you can vanish after them. Big ones and flyers are sent off by the last blow itself. Colossi stay where they fall. Your blows no longer land on anybody who is already beaten. This is `js/relay.js`.
- **Meteor stomp:** hold **Jump** in mid-air. You turn over at the top and come down feet first on your target, up to 20 metres away if you are high enough. The higher you were, the harder it lands and the further the ground breaks. Tall ones take it on the head, and flyers in the way are driven into the ground. A tap in mid-air still takes off. If you already fly, tap Jump once and then hold it. It works again after three and a half seconds. This is `js/stomp.js`.
- **They dodge too:** people lean, slip, whirl, flip and roll out of the way, and small monsters hop aside. Your own dodges look different by where you steer: a backflip away from them, a low roll to the side, and a lean, slip or duck for a weave.
- **Point Blank:** press **B** after two or more blows for a blast at arm's length.
- **R** is the shockwave: a small burst of your own aura that throws or staggers everyone around you. It does not break windows.
- **Q** dashes, and nothing hits you for a moment. Tap it twice and you shoot straight up to your target, face to face, on the ground or in the air. Press punch on the way and it lands as you arrive. It works on a controller (**B** twice) and with the **Dash** button too. **R** is a shockwave for when they crowd you.
- **Face your target:** while the camera follows your target, you keep your front to it. Walk, fly or dash backwards or sideways and you back off or circle with your guard up. To turn round and run, hold **Shift** while you move away.
- **Weave:** press **Q** just as a punch, a kick, a claw or a light shot is about to land and you slip it on the spot instead. You can weave three times in a row before Dash has to charge. Steer away from them and you dash clear as usual. Against monsters as big as a warden it works only on a swipe. It does not work against beams, acid, rams or explosions: get out of their way.
- **Signs:** **Dodged** lights up beside you when a blow has missed, with how many weaves you have left in a row. **Staggered** (amber) stands over whoever is off balance, and **Counter!** (green, with the keys) over the one you are close enough to counter. The bar under it runs out as they recover. They live in `js/signs.js`.
- **Stagger and counter:** whoever misses you may lose their balance. Weak ones do at once. Strong ones often keep coming, but each miss in a row makes it likelier. A quick-time dodge or counter staggers whoever attacked. So can landing several blows in a row (about four on weak ones, eight on the strongest) or the shockwave: anyone it does not stagger is thrown back as before. **Punch** while they stagger and they stay open for a whole combo, which ends in a great blow. **Kick** for the great blow at once: slow motion, seen from the side; light ones fly right across the street, the heaviest are only pushed back. The odds and distances are at the top of `js/counter.js`. Use the **shockwave** on somebody who staggers and it goes out through your open hand: the street goes dark and only you stay lit while you draw the air in, then a tall disc of pressed air stands at your palm, everything between you bends, and it bursts on them. The camera follows whoever flies off. Anybody behind them goes too.
- **Bodies give way:** a blow snaps the head round, whips the arms along and costs a step back. Whoever is thrown, held or knocked off their feet goes limp: arms, legs and head swing by themselves from the way the body moves, spins and falls, so no two throws look the same. People come down on their backs. It is worked out in `js/impact.js`.
- **Charged beams** have a white core in a skin that boils and streams, threads that wind round it, rings that run along it and light on the street below. Light is drawn into the ball while it grows, and when the beam is over it falls to slices. With **Softer light shows** on, it all moves slower and nothing breaks up. It is drawn in `js/blaze.js`.
- **Wall and ground splats:** throw somebody hard into a wall and they crack it and stick to it for a moment, open to anything. Throw them down hard and they lie flat in a crater. Both can happen to you. In the Pit it happens all the time: everybody is thrown further, so the cage is within reach from most of the ring, about half of all hard throws end flat on the boards, and big fighters and bosses can be taken off their feet too, best close to the cage. Only the colossus stands firm.
- **Revenge rebound:** whoever is knocked away may push off again and dash straight back at whoever did it, if their Dash is ready. For you that is about three times in ten, more at full power, when you are badly hurt or off a wall. Steer away and you stay where you are. Or press **Q** yourself while you are stuck to the wall or on the ground. When they do it, slip aside with **Q** as they arrive. The odds are at the top of `js/rebound.js`.
- **T** throws rubble at the nearest one.
- Skitters lunge, two or three at a time. The others are in the table below. Wardens raise both arms first: get off the red circle, or jump. If you stay far away or in the air, they throw shards.
- **Big ones have a temper.** Once a warden, hulk, ram, elder or colossus has begun an attack, punches and kicks still hurt it but do not stop it. That takes a counter, a shockwave, a blast, a rock or a tower. After about six to eight blows in a row on Normal, and three to five on Brutal, it has had enough and swipes at you, also in the air. A red ring shows it coming. Keep a few metres off and it charges. Dash or weave until it has missed with all of it: then it is **winded**, and open to everything for about two seconds. It lives in `js/temper.js`.
- **X** slows time for everyone but you, for about four seconds. It runs on focus, which fills with time, hits and dodges.
- **Quick dodges:** as a blow is about to land, time may drag and a key lights up in the middle. Press it before the ring closes and you slip past, leaving the attacker open to harder hits. In chases and battles, the inner ring pulses with the music. Press when it turns green for a Perfect and extra focus. The outer ring shows how long you have. Correct presses between beats still work. Short prompts can use subdivisions of the beat. With sound off or no track timing available, the ring turns green near the end instead.
- **Quick-key combos:** land the last blow of a combo on somebody strong and often (always, once you have learned it all from [the outfitter](#the-outfitter)) four to six keys light up one after the other. Each one you press in time is another blow, and the last counts most. You warp to another side of them for every key, and after the last one you stand back, gather yourself and go through them. It is seen as a short film unless you look through your own eyes. This is `js/barrage.js`.
- **Bigger than you:** against wardens, elders, rams, colossi, super soldiers and the big fighters in the Pit you leave the ground, more often the more **Giant combos** you have learned. Every blow then leaps to the knee, chest or jaw, and lands on their real skin. They fold where you hit them, dip at the knees and step back, and a heavy blow from one of them throws you off your feet. There are eight combos, the same in every style, listed at the end of **Fight combos** in the menu. The five finishers that come down on the head from above only work [at full power](#powering-up-and-exploding). Without it those combos end with a blow from the ground. The big finishers are seen from the ground by their feet, looking up, at most once every eight seconds. Untick **Short films** to turn that camera off. The combos are `FLOOR` and `GIANT` (full power) in `js/kata.js`, the leaps and the camera are in `js/giant.js`.
- **Taunt:** after three rounds won, press **U** (hold the style button on a controller) and something stronger comes, for more credits. Monsters call a warden, ram, elder or colossus, or a great ray if you are in the air. SWAT sends a **super soldier** instead, never a monster. It also works for 15 seconds after a fight.
- In first person your visor cracks as your health drops below 60, 44, 30 and 16, and mends as you recover.
- **Enter** or **Esc** leaves the fight. Every monster you beat pays credits.
- On a controller: **X** punches, **Y** kicks, holding **Y** is the shockwave, **B** dashes, **RB** throws and **View** leaves, pressing the left stick slows time, and dodges show **A**, **B** or **Y**. On a touch screen the buttons change their names for the fight.

| Monster | What it does | What to do |
| --- | --- | --- |
| Mite | Tiny, quick, comes in swarms | Shockwave |
| Brood | Carries its young on its back and bursts into three mites | Have a shockwave ready |
| Spitter | Lobs acid from far off | Leave the green circle, then close in |
| Ram | Charges in a straight line and goes through shop fronts | Step aside. When it hits a wall it is stunned |
| Stalker | Vanishes and turns up behind you | Dash as soon as it fades |
| Ray | Flies and dives at you | Dodge, then hit it as it passes |
| Drifter | Flies and shoots | Bolts, or fly up to it |
| Warden, elder | Slam the ground and throw shards | Get off the red circle |
| Colossus | As tall as a house. Slams and throws | A tower on its head |

**Where the big ones turn up:** the colossus comes in the fifth invasion you beat your way to in 1982 or 2002 and every third one after it, in the seventeenth attack you survive in one stay above ground in 2602, and in round seventeen of Training. Elders come one step earlier in 2602 and in round fifteen of Training. At three stars the second lot of SWAT is led by the captain, or sometimes by a hulk (see [Robots and turrets](#robots-and-turrets)).

Every monster has one skin over a real skeleton: joints bend without gaps, feet stay planted, and poses ease into each other. They are sculpted in code while the title is up, so monsters need no model files. `js/clay.js` is the sculpting tool. The warden, elder, skitter and stalker are in `js/beasts.js` and the other seven in `js/swarm.js`.

Defeats are in `js/fall.js`. People drop to their knees, spin round, fold up, sit down, go over backwards, or skid along the ground and try once more to get up, depending on where the last blow came from. The tall monsters reel, go down on a knee and fall like a tree. Rams roll on their side, broods swell and burst, and flying ones spiral out of the sky.

The weather, attacks and missions live in `js/wastes.js`, the creatures and moves in `js/xeno.js`, slow time and dodges in `js/focus.js`. **Quick dodge prompts** in the menu turns the prompts off. **Buttons on screen** sets the bar at the bottom of the screen: small (only the keys), with names, or hidden. Your first three fights show the names. During a fight the music player and the top menu fade, and they come back when you point at them with the mouse free. **Softer light shows** turns off the camera shake.

## The police

In 1982 and 2002, flying flat out between the buildings for about ten seconds, or going through two windows, makes you wanted. You get a warning first, unless you take out a whole front or a tower. Drones and officers with float packs come after you, and more of them the longer it lasts or the more you break. They never bother you during races, games or shifts, on a heist they only want the relic, and nobody is left to do the job in 2602. **City police** in the menu turns them off.

A few seconds into a chase they use the radio (`js/pursuit.js`):

- **Motorcycles**, from one star. They ride the streets and take off when you do. They are as fast as your best sprint, and the officer on one can grab you.
- **Flying patrol cars**, from two stars, just as fast. They hang above you and hold you in a beam that slows your boost. They take wide turns, so put a corner between you.
- **Cyber cops**, from two stars, in silver and blue armour. They run and fly at 95% of your pack's top speed. If you flee about 150 metres in a straight line, one that can see you may go mach. It crouches for a moment first, so turn a corner, or dodge when it arrives.

While any of these are after you, your own boost is no longer held back and lasts longer. In the Warren and the mall the cars and motorcycles wait outside unless they can see you.

- **Get out of sight.** Your boost runs dry during a chase, so turn corners. Once they lose you, stay hidden until the search ends. The Warren, the mall and the tunnels work best. Clubs, trains and the sea are safe, and so is dancing in a crowd.
- **Slow time and quick dodges** work here too, and against whoever chases you on a heist. A good dodge throws you clear and leaves them reeling.
- **Missing the key costs you**, however fast you run. An officer dives after you and gets hold of your pack: press the next key to tear loose, or you are caught. A police drone shocks you, which slows you and empties your boost. A robot on a heist costs you one of your three grips, and a thief on a shift six seconds. Only a wall between you at that moment saves you, or being about 20 metres away.
- **Hide in sloth time.** Once they have lost you, stop and press **X**. You turn faint, they look straight past you, and the search runs by faster. Moving gives you away, and so does someone walking right into you. It lasts about eleven seconds on full focus.
- **They search.** Officers walk the way you went, then look round with torches, underground too. Move on before they arrive.
- **If they hold on to you**, pay a bribe or go with them. A bribe starts at 8% of your credits and goes up with everything you broke in that chase: 2% for a window, 8% for a front and 24% for a tower, up to 60%. Going with them costs half as much again, up to 90%, and puts you back in Halo Plaza. With fewer than 10 credits they take something you bought instead: one supply if you broke little, or else any supply, gun or level of an upgrade. Jetpacks, clothes, colours and abilities stay yours. Some officers who find you underground would rather have the money than the arrest.
- **People talk.** Someone may walk up to your hiding place and ask for credits to keep quiet. Refuse and they might shout, and then SWAT is there about five seconds later. Move on at once and they storm an empty corner. Stay and you have a fight on your hands, in the Warren and the mall too. In the tunnels there is no room for one: three of them come to grab you. If you are in a club or on a train they wait outside. Some people just wish you luck.
- **E** pays and **Q** refuses, or **X** and **B** on a controller. Travelling through time shakes them off.

## Crashing into buildings

How much breaks depends on how hard you hit.

- **Above 20 m/s** a window goes. **Above 33 m/s** a hole breaks through the front. Blocks of wall fly out with their windows, and you see torn floors, bent steel and the rooms behind.
- **Flat out and head-on (52 m/s, or 34 on boost during a chase)** the top of the tower breaks off, leans over the street and comes down in pieces. Only one tower falls at a time, and the others lose their windows meanwhile. Towers with a club, a roof run, a delivery stop or the loft on them never fall, nor do the ones with no clear street beside them.
- The falling top breaks up into storeys, and the storeys split in half and show their rooms.
- **Landing hard** cracks the street: slabs tilt up in a ring around you. Slams, shockwaves and heavy creatures do the same in fights, and creatures you punch into a wall go through it.
- Police under a falling piece are stunned. You get thrown clear, and in a fight it costs health.
- **Repair robots** arrive about five seconds later for windows and six for a tower. They put the blocks and panes back one by one and carry the storeys back up with tractor beams.
- A tower gets you two stars at once, or three if you were already wanted. In 2602 nobody comes after you, but the robots still work.

In 2602 the bridges to the neighbouring towers snap off and drop too, and in 1982 the cranes and planks go down with the roof.

Glass breaks window by window. Cracks run out from where it was hit, the pane falls out and leaves a jagged edge in its frame, and the pieces mirror the sky, bounce and lie on the ground for a while. Repair robots put the glass back. This is `js/shatter.js`.

It lives in `js/wreck.js`, and the holes in walls in `js/breach.js`. The falling pieces are cut from the city's own meshes and given back afterwards.

## Robots and turrets

In 2002 SWAT brings machines along about seven times in ten: navy and white, with blue eyes. In 2602 the same ones still run wild, rusty and red-eyed, in the attacks above ground. **Training** has them too, in any year.

| Machine | What it does | What to do |
| --- | --- | --- |
| Blade | Runs in and strikes with its swords | Weave or dash, then hit back |
| Gunner | Walks on two legs and fires bursts | Close in, or keep moving across its line |
| Hulk | A big walker that takes a lot of damage | Heavy blows, or a tower on its head |
| Hornet | Flies and shoots | Bolts, or fly up to it |
| Turret | Stands still and fires from two barrels. A red line shows where | Step off the line, then get behind cover or close in |
| Cannon | Stands still and lobs shells from far off | Leave the circle, then close in |

Fly away from SWAT and the machines that cannot follow are recalled, with a hornet sent in their place.

They come from the [Cyberpunk Game Kit](https://quaternius.com/packs/cyberpunkgamekit.html) by Quaternius, public domain (CC0), packed into `models/robots.bin`, about 750 KB. If the file does not load, other enemies take their places. They live in `js/robots.js`.

## The special unit

At two stars or more, SWAT flyers sometimes take over from the ordinary police while you are out in the open. They also come when somebody gives your hiding place away. They fight by the rules of the fights in 2602, on the ground or in the air, with the same keys. **Space** and **C** move you up and down, and punches and dashes go wherever you look or steer.

**How they arrive.** When a chase in the open turns into this fight, the ordinary police pull back and a **super cop** comes at you from behind, faster than sound, with one hand out. A key lights up for about a second.

- **Press it, or dash,** and the super cop shoots past you and is gone. The whole team is right behind.
- **Too slow** and it tackles you, however fast you are flying: it carries you off, drives you into the ground or the nearest wall, and you get up without your flight speed. Then you fight it alone. Every few seconds it takes a run at you and follows you wherever you go, faster than you can fly. A key lights up each time: press it or dash, or you are carried off again. Stand so that it hits a wall and it lies open. Fly far away or hide and it finds you, up to four times. Beating it pays 30 credits and gives you some health back, and then the team comes.
- **The team** arrives at the same speed. In the air they run into you from all sides. On the ground they come down round you in a meteor stomp each. **Space** skips to the fight.

A mach boost does not save you: it waits about two seconds and then catches up. In first person you see it coming out of your own eyes, and watch the dodge or the catch from outside. With **Short films** off the same happens around you, and you look the super cop in the face as it carries you. In alleys and halls the team comes in close by, without any of this. It lives in `js/entrance.js`.

- **Riflemen** keep their distance. Their red aiming line stops moving just before they fire, so move then.
- **Shield bearers** charge. Three punches, the last punch of a chain, the shockwave or rubble breaks the shield.
- **The captain** comes with the second lot at three stars, unless a hulk does, and does both.
- **The super soldier** comes when you taunt SWAT. It fires bursts of six, charges in and hits hard, and it can fire a blast. Its armour takes most of the damage until you break it: heavy blows do that fastest. The next ones are Mk II and Mk III, with more health, for 60, 95 and 150 credits.
- Beaten, their packs give out and they tumble until a parachute opens. Low down there is no time for that, and they hit the street. Beat both lots for 70 credits, and the search that follows is short.
- To get away, hold boost until all of them are more than 42 metres behind you, or stay out of their sight for six seconds. The ordinary police then carry on. **Enter** does the same.
- If they beat you, it ends in the usual bribe or fine, and whatever broke in the fight counts too.

## Mach boost

Tap **Shift** twice and keep holding it the second time. You take off faster than sound for up to two and a half seconds.

- Time all but stops as you set off: a shock wave spreads out from you and the windows around you burst as it reaches them. **Short films** in the menu turns these shots off.
- Every window you pass bursts, and no building stops you: you leave a hole where you go in and another where you come out, with a way right through between them that you can see and fly along until the robots mend it. If a wall cannot take a proper hole, the tower comes down instead, where it can. Steer by looking.
- Go through the same tower again while it still has a hole, and its top comes down.
- It needs about 7 seconds to charge again. A bar shows how far it is.
- The police notice: windows or a building make you wanted, and more buildings or a tower bring more of them.
- It works under open sky, and in a police chase too. Not in races, heists, courier shifts, tunnels, clubs or under water.

**In a fight it is a strike.** It goes for the strongest enemy within 75 metres. Wardens, elders, rams, the colossus and the SWAT captain get the full treatment: you see the blow land in slow motion, then you ram them, carry them through the front of a building and out again higher up, and drive them into the street, where the big ones lie open to harder hits for two seconds. You fly straight through smaller ones and whoever else is in the way. It takes 13 seconds to charge again, and in an invasion the building counts as damage.

On a controller, tap the right trigger twice. On a phone, tap **Boost** twice, or **Mach** in the fight panel. Windows may ask about Sticky Keys after five quick taps of Shift: you can turn that off in its accessibility settings. It lives in `js/mach.js`.

## Invasions in 1982 and 2002

Every few minutes, while you are out in the open and nothing else is going on, the sky may tear open and the monsters of 2602 drop into the street. **Fights → Invasion** starts one at once, and **Random invasions in 1982 and 2002** turns the random ones off.

- **The whole battle runs in bullet time.** Everything but you moves at half speed. **X** slows it further.
- **They go for people and buildings too.** One leaps at somebody, or spits fire at a person or a front. The view turns towards it, time almost stops and a key lights up. Press it before the ring closes and you punch the monster away or shoot the fire out of the air. Look around yourself and the view lets go.
- **In the last wave something bigger may fall,** towards a tower. That one takes three keys in a row.
- You can also do it without the prompts: hit the monster before it leaps or spits, or look at the fire and shoot it with **B**.
- **What breaks, breaks in slow motion,** and it counts as damage whoever did it: their fire, a ram, a monster you knocked through a wall, or a tower you threw.
- Four people are caught in the middle, green on the map and yellow when they are down. Stand next to them to help them up before the end.
- **Afterwards comes the bill.** For each front broken, person still down or tower lost the police blame you: one to three stars, always three for a tower. If nothing is damaged you get extra credits instead.

Each invasion you beat makes the next one harder, up to a colossus in the fifth. They live in `js/invasion.js`: the waves are the list `WAVES` at the top.

## Fighting styles and powers

These work in every fight: ambushes, missions and the special unit. **Fights → Training** starts a practice fight wherever you stand, in any year. It costs nothing and pays nothing.

**Z** changes between the styles you know, also in the middle of a fight. You start with Street; [the outfitter](#the-outfitter) teaches the others. The browser remembers it.

| Style | How it fights | Combos (P punch, K kick) |
| --- | --- | --- |
| Street | Boxing and kickboxing | PPPP Straight Shot, PPPK Wall Breaker, PPKK Rising Moon, PPKP Meteor Fist, PKP Skylift, PKKK Cyclone Heel, KKKK Falling Star, KKPP Thunder Palm, KPPP Gatling Rush, KPK Storm Kicks |
| Cyclone | Spinning blows that hit everyone around you | PPP Whirlwind, PPK Rotor, PKK Updraft, PKP Eye of the Storm, KKK Tornado, KKP Shockfront, KPKK Downburst, KPP Hailstorm |
| Flurry | Up to nine fast blows, no two in a row alike, every third or fourth one harder. Power fills faster | 9 × P Final Word, 7 × K Rapid Fire. P then K: 1 × P Swallow Kick, 2 Cut Grass, 3 Swift Turn, 4 Jackknife, 5 or more Hundred Kicks. K then P: 1 × K Quick Lift, 2 Both Barrels, 3 Backlash, 4 or more Hundred Fists |
| Titan | Slow and crushing. Breaks shields and cracks the ground | PPP Earthshaker, PPK Battering Ram, PKP Volcano, PKK Rockfall, KKK Guillotine, KKP Landslide, KPP Cannon, KPK Wrecking Ball |
| Mind | Moves people from up to 15 metres without touching them | PPPP Push, PPPK Levitate, PPK Slingshot, PKP Vice, PKK Dead Weight, KKK Stone Circle, KKP Repulse, KPK Gravity Well, KPP Mind Blast |

In the Mind style you float while you fight and stones circle you. Every blow is a gesture, and whoever it takes hold of hangs in the air and is pushed, pulled, turned, squeezed or thrown by it. Nobody can be held up for more than about two and a half seconds at a time. Shields, armour and the big ones take the damage but stay on the ground. This is `js/psi.js`; what each gesture does is `psi` next to its poses in `js/kata.js`. Its light has the colour of your exhaust.

**Counters** in slow motion are different in every style, one for a punch and one for a kick. The list is `STYLE` in `js/counter.js`: the blows, how long each takes, how far round them you go, and the camera. The one for the shockwave, Open Hand, is the same for all of them; its dark, disc, burst and bent air are in `js/hush.js`.

| Style | Punch | Kick |
| --- | --- | --- |
| Street | Cross Counter: to the body, then straight through | Turning Point: a knee, then a spinning heel |
| Cyclone | Eye Wall: three blows on the way round behind them | Whiplash: sweeps them into the air and circles them while they hang there |
| Flurry | Between Seconds: eight blows | Seven Answers: seven kicks |
| Titan | Avalanche: both fists drive them into the ground | Falling Tower: a heel from above does |
| Mind | Still Point: lifted, crushed, thrown | Second Gravity: lifted high, turned, slammed down |

The same list of combos is in the menu under **Fight combos**. The combos are the list `KATA` in `js/kata.js`, and the blows themselves, with their poses, timing and damage, are `BLOWS` above it.

A blow starts in the hips and runs through the chest into the arm or leg. The fist or foot goes to the spot that is hit, your standing foot stays on the ground, and whoever is hit gives way at that spot: the head snaps round, the body folds, the knees buckle. Big ones barely move. Where people are hit, the reach, the giving way and the swing of hems and hair are in `js/impact.js`. So is `inside`, which measures how far a big one's body reaches into yours, so that it gives way instead of standing in you. What the air, the dust and the camera do as it lands is `js/crash.js`.

- **Blast (B or the right mouse button):** tap for a bolt, or for whatever [your gun](#the-outfitter) does. With bare hands, tap fast for a storm: from the third tap on every tap throws a handful of bolts from alternate palms, and the tenth is one big one from both. That uses your hands up: blasts and beams are back after six seconds, as after a full beam. Every second of a break gives back one and a half shots, so unhurried taps can go on for ever. Guns have their own limit, the magazine. **At full power** you put the gun away and blast with your bare hands, and nothing wears them out: tap or charge as often as you like until the power runs off. Your gun is back after that, with what was left in it. Hold for up to a second and let go for a beam, which goes through everyone in its way and breaks holes in walls. You can steer it while it burns. You can walk, strafe and fly while you tap and while you reload, but charging and the beam hold you in place until it is over.
- **Tower (Y):** landing blows fills your power. When it is full, you tear the top off a nearby tower. Keep holding to aim, let go to throw. It comes down on whoever is in front of you, or goes straight through flyers, and the shock never hurts you. The robots put it back afterwards. Indoors, or while another tower is down, you throw a boulder for about half the power.
- **On a controller:** left bumper for the blast, right stick for the tower, D-pad down for the style. On a phone the three are buttons in the fight panel.

#### Powering up, and exploding

When you are spent, press **B** twice and hold it. The fight panel says **Power up** when you can. You are spent when two or more moves are still coming back, for a few seconds after a fully charged blast, and after a beam struggle however it ended. It takes two seconds. Moves, mach boost and focus fill up as you hold, and tower power by half of what is missing. Let go early and you keep what you got. Light blows only slow you down, a hard one breaks it off. Once you are full a shock wave throws everyone nearby back and bursts the windows around you.

**Full power** then lasts 14 seconds, and a bar in the fight panel counts them down. Your blows, your blasts and your speed get 15% better, and combos against anything bigger than you end on its head. The flame dies down over the last three seconds.

**Overdrive blast:** [the outfitter](#the-outfitter) teaches it for 300 credits, right before the explosion. At full power a button for it lights up, and the line above the bar shows the keys. Hold **B** and press **Punch** (hold Blast and press Punch on a controller, or hold **Blast** and tap **Punch**). You cup the light in your hands while a red fire swells round you in four steps, the ground breaks and stones rise. Then it goes out as one beam. Whoever you aimed at braces against it, and strong people answer with a beam of their own, until you put in the rest: the beam doubles, carries them off and bursts. It does 230 damage to them, 150 to anybody else in its way and up to 85 to those near the burst, plus what your Energy cell adds, and a fifth less in the Pit. Nothing hurts you meanwhile. It uses up your full power, and the blast needs six seconds. **Space** skips to the shot, **Short films** off keeps the camera where it is, and with **Softer light shows** on nothing shakes. It lives in `js/overdrive.js`.

The outfitter sells the **explosion**. Below 35 health, or for 14 seconds after powering up all the way, press **6**, or **Kick** while you hold **Blast**, or tap **Explode**. It hits everyone within 17 metres, tears open the fronts around you and can bring down a tower. It uses up your tower power, and it takes 25 seconds until the next one.

Wardens, elders, colossi, SWAT captains, super soldiers and the hardest fighters in the Pit can do it as well, mostly once they are badly hurt. A red circle shows how far it reaches. Get out of it, get behind a wall, dash just as it goes off, or hit them hard enough to stop it. Afterwards they are worn out for a moment. It lives in `js/surge.js`, and the flames in `js/aura.js`. **Short films** turns the shots off.

#### When they power up

The strong ones power up as well: elders, wardens, colossi, hybrids, stalkers, captains, super soldiers, fighters in the Pit and the possessed. If you sense it, you turn to them and lock on, in a short film that Space skips. How often you do depends on your **Danger sense** from [the outfitter](#the-outfitter), one time in five to begin with. Otherwise look out for the flames round them. Then they gather for about five seconds, less on Hard and Brutal. You can power up yourself in that time, whether you are spent or not, or stop them:

| Who | What stops them |
| --- | --- |
| Possessed, stalkers, hybrid blades, ordinary fighters | Any blow |
| Wardens, captains, elders, hybrid walkers, the hardest fighters | Finishers, blasts and throws. Light blows hardly count |
| Colossi, super soldiers and bosses | Only finishers, blasts and throws |

If they get there, they are at **full power** for 13 to 17 seconds. Their blows do 35% more, yours do 38% less, and they are 20% faster. Now and then they vanish and come out behind you with a blow: dash, or, about one time in three, press the key that lights up. If you are at full power too, you may now and then catch the fist or the foot in your hand without looking, and send them back.

This is `js/menace.js`: who can do it and what it takes is the list `WHO` at the top. With **Short films** off, or in first person, there are no films, only the warning and the lock.

#### When they push back

Keep a combo going on somebody and they may let go of a **shockwave** to throw you off. From the third blow on, every one makes it likelier, and so does their strength: ordinary people rarely do it, elders, captains, super soldiers and colossi often. Being at full power, being a boss or being badly hurt adds to it. Skitters and other small ones never do.

A ring on the ground shows how far it reaches, and time drags for a moment. Dash away, press **Shockwave** (**R**) at the right moment, or take the hit. Mostly the two waves simply cancel out and push you both a step apart. About three times in ten a key lights up, and answering then starts a struggle of shock against shock. After a struggle the next one is at least 22 seconds away.

**Shock against shock:** your two waves stand against each other like two bubbles, seen from several sides. Press the keys as they light up to push yours forward: three to six, more against the strong. You may miss once. Win and yours breaks through and throws them and everybody near them. Lose and you are the one who flies. If you are both at full power, the fronts around you go as well. Without quick keys the fresher of you wins. With fight films off, or in first person, it plays in the normal view.

This is `js/backlash.js`. How likely each kind is, how far it reaches and what it takes from you is the list `WHO` at the top, and `DUEL` and `REST` say how often it becomes a struggle.

#### Their blasts, and beam against beam

Some of those you fight charge a blast too: wardens, elders, colossi, stalkers, riflemen, captains and super soldiers of the special unit, fighters in the Pit and, less often, the possessed. Only one does it at a time. A ball of light grows in front of them, then a thin line shows where it will go. From then on they no longer turn, so step or dash off the line. If it hits you, it takes you off your feet and throws you back some thirteen metres, and a wall on the way means a wall splat. Any blow stops an ordinary one, and a big one needs a heavy blow.

**Sometimes you sense it coming:** one time in five when you start out, and up to 95% with all three lessons in **Danger sense** from [the outfitter](#the-outfitter). If you do not, nothing warns you but the ball of light, the rising hum and the thin line. If you do, the fight holds still for a second or so, you turn, and the view shows who it is. When it is over you face them and they are your target, marked in orange, until the blast is gone. That works with following switched off too, and turning the view by hand does not lose them. So in a crowd all you have to do is hold **B** and let go. A blast you were already holding stays charged, and the others hold back for a moment. If you did not answer, the target goes back to whoever it was before. Space skips the film. In first person, or with **Short films** off, time slows for a moment and the view turns to them instead. Pick another target yourself and that one counts.

**Some do not wait.** About one blast in six on Normal, one in four on Hard and one in three on Brutal is a fast one: it goes off three quarters of a second after it starts. If you sense it, they fire as soon as the short film ends, so dash or hit the key that lights up. The first blast you meet is never a fast one.

- **From behind,** if you own the warp: charge your own blast all the way, press punch to warp behind them and let go. Theirs goes off in their hands and yours hits much harder. About one time in four on Normal, one in three on Hard and nearly every other time on Brutal they notice and counter.
- **Beam against beam:** let go of a beam (not a bolt) while you face them and the two meet. The view moves to the side and keys light up one after another: four, or five against the strong. You may miss once. Miss twice and you are hit. On a touch screen, tap the ring.

| Against | All keys right | Rubble (T) | Tower (Y), with full power |
| --- | --- | --- | --- |
| Ordinary ones | You win | You win | You win |
| Big or powerful ones: warden, elder, colossus, captain, super soldier, champions | A draw, and you are both thrown back | Nothing | You win |

Where no tower can be had, such as in the Pit, a boulder takes its place. With quick prompts switched off, a full charge beats an ordinary one and everything else is a draw. With **Short films** off, the view stays behind you, and in first person you see it through your own eyes.

**Both at full power:** the two beams swell until they dwarf you both. Stones rise, the ground breaks open, windows and fronts are torn away, and the view changes with every key. There are six keys, and you may miss once. Whoever wins, what is left of the beam ploughs on through the street behind the loser. Win and even the big ones go down under it. The robots repair the street afterwards.

**Help from outside.** In a beam struggle, and in one of shock against shock, neither of you has to stay alone:

- **Call for backup:** press **5**. A friend dives at them and breaks their hold, if any would [come when you call](#friends-who-come-when-you-call) and they are not on their break.
- **Your mind:** **T** throws rubble at them and **Y** a tower, if they are ready. They may knock it aside.
- **They do it too.** Another of them jumps in, a stone comes flying, or a big one lifts a tower. Press **T** in time to knock it aside. Otherwise it costs you a key, and a tower costs you the struggle.

Whenever a tower goes up, yours or theirs, the camera moves to show it over the two of you. In first person your view pans to it and back (`js/loom.js`).

The odds are at the top of `js/aid.js`.

This is `js/clash.js`. Who can do it, how often and how hard it hits is the list `WHO` at the top.

The styles are the list `STYLES` at the top of `js/xeno.js`. Holding and throwing a tower is `grab`, `carry` and `hurl` in `js/wreck.js`.

## The Pit and the rankings

A cage in B1, north-east of SUMP. Pick a fight under **Fights** (in the top bar, or first in the menu) and you go straight there, or walk up to the gate.

The bigger fights open as people get to know you:

| Popularity | Opens |
| --- | --- |
| Always | Betting, and one against one for places 10 to 6 |
| 10 | Free for all |
| 20 | Survival, and one against one for the top five |
| 35 | Tournament |
| 50 | Brutal |

One against one is the hardest fight down there. Without anything from [the outfitter](#the-outfitter) the last places can be won, but hardly the top five: those who hold a place have more than twice the health, hit harder, block more and tear loose sooner. How much is `LADDER` in `js/pit.js`. Street challengers are as strong.

A one against one you win gives 3 popularity, in the cage or in the street. Dance battles, bounties, sieges, freed clubs and flyers you help give more. What is open stays open, even if people like you less later on. If you fought in the Pit before there were locks, you keep what you had. The list is `OPENS` in `js/pit.js`.

- **One against one:** beat whoever stands one place above you and their place is yours. Ten named fighters, each with a style.
- **Free for all:** four, five or six others, who fight each other as well. The last one standing gets 50, 70 or 95 credits.
- **Tournament:** three rounds. It costs 30 credits to enter and pays 200, or 60 for second place.
- **Survival:** waves of the possessed without end. The first brings four, later ones up to ten, and each wave is tougher and hits harder than the last. Skitters, spitters, stalkers and hybrids of xenoform and machine join in as you go. A boss comes with every fifth wave, and now and then in between: an elder, a warden, a hybrid walker or blade, and from the eleventh wave a colossus. [Drain it](#fighting) when it is weak, if you have learned all four levels. A wave pays 6 credits, and each one after it 3 more. You keep what you earned when you go down, and your best wave stays on the board.
- **Bet on a fight:** two from the list go at each other while you watch from outside the cage, with everything there is: charged beams that meet and push against each other, volleys from the air, throws, dives, rapid fire, fists that meet all over the ring, dodges and counters, vanishing after whoever is flying, rebounds off the cage, and full power once one of them is nearly done for. Each style has its favourites, each fighter a colour, and the bar names the move. Put 10, 25, 50 or 100 credits on one of them, or nothing. The odds only go by the list, and the house keeps about 8%. But one of the two always has a good night and the other a bad one, and that counts for more than the list. Only their aura shows it. With no **Danger sense** both auras look the same and you are guessing. Each lesson from [the outfitter](#the-outfitter) shows more: backing the bigger aura wins about 6, 7 and then 9 times in 10, and with all three you read the exact chance. Win too much and [the Goons](#the-goons) notice. Look round to turn the camera. **E** skips to the end. This is `js/bets.js`, and the moves are in `js/spar.js`. Change a style or a move and the odds at the top of `js/bets.js` need measuring again.
- **Called out:** fighters from the list may walk up to you in the street, about one try in ten while you are unknown and more than half the time once you are number one. They try every minute and a half or so. Those above you fight on the spot (**E**), for half as much again as the Pit pays and for their place; lose and you keep yours. Once you are on the list, those right below you come as well, the more often the higher you stand. They want it in the ring: win and you keep your place, lose and you are below them. Walk away (**Q**) and you are a little less popular. Switch it off with **Fighters and dancers calling you out** in the menu. It lives in `js/rivals.js`.
- **How hard:** pick it above the fights. This is for the Pit only; for all other fights see [How hard the other fights are](#how-hard-the-other-fights-are).

| | Normal | Hard | Brutal |
| --- | --- | --- | --- |
| Pay | 1 × | 1.5 × | 2.5 × |
| Their blows | As they were | 25% stronger, quicker, less warning | 40% stronger, quicker still |
| Health back between rounds | 35 | 15 | 15 |
| Health back between waves | 28 | 18 | 12 |
| Medi-gel in the cage | Yes | No | No |
| At you at once in a free for all | 2 | 3 | 3 |

- **They read you.** Each time you start an attack there is a 40% chance that they see it coming and vanish. Mostly they come out behind you with a blow of their own.
- **Counter their counter.** About one time in three a key lights up then. Press it in time and you hit them first. Now and then that becomes a short film instead: the two of you dodge, vanish and strike until you stand apart again. **Space** or **Enter** skips it, and **Short films** in the menu turns it off. If no key lights up, dash.
- **In first person** there is no film. Somebody who warps behind you leaves your view where it is. Press the key in time and you turn round and hit them. Miss it and you go on facing the way you were, until you strike or turn yourself.
- **Same combo again?** They block it more often each time, and may hit back after a block.
- **They break free:** beat on one for too long and they shove you off and swing. On Normal that takes about three seconds, on Brutal one.
- **Second wind:** the top five get faster and angrier once they are down to a third of their health.
- Quick dodges come up only half as often down here, and there is no flying.
- Dancers have a list and a tournament of their own, danced in the clubs: 20 credits to enter, 120 for first place, 35 for second.

### How hard the other fights are

Police, xenoforms, raids, possessed clubs and the siege draw a level each time, and the panel shows which one you got. **Difficulty** in the menu fixes it instead.

| | Normal | Hard | Brutal |
| --- | --- | --- | --- |
| How often | 30% | 45% | 25% |
| Their health | + 5% | + 20% | + 40% |
| Their blows | + 10% | + 30% | + 50% |
| Between their attacks | A little shorter | Shorter | A third shorter, and one more comes at you at once |
| Credits per wave | 1 × | 1.25 × | 1.6 × |

- **At the highest wanted level** Hard and Brutal SWAT are more likely (45% and 43%). SWAT also hits harder on every level and fires longer bursts, and on Brutal the captain always comes with the second wave.
- **Milder:** the scavenger mission is Brutal only 15% of the time, the siege never, and training stays on Normal. After a defeat the next fight is a step easier.
- **They read you here too**, but less often than in the Pit: a rifle or a warden about one blow in five, a captain up to one in two. Strong ones hit back out of a red ring: press the key for a counter of your own, or dash. Skitters, spitters, drifters and rays only get out of the way.
- **They break free** if you beat on one for too long, and captains, elders, colossi and The Passenger find a second wind. The possessed can end up in a short film with you as well.

The levels are at the top of `js/xeno.js`, how often each kind reads you at the top of `js/riposte.js`.

The fighters, prizes, levels and lists are at the top of `js/pit.js`, the counters and the film in `js/riposte.js`.

## Flyers in trouble

Every few minutes somebody flies past with the police or monsters after them, below an amber light. Get close and choose. Helping the flyer pays 20 credits and makes you more popular. Helping the police pays 60 and makes you less popular. You can also let them sort it out. The more popular you are, the less people ask to keep quiet about you. Switch it off with **Flyers in trouble** in the menu. It lives in `js/trouble.js`.

## Bounties

In 1982 and 2002, somebody with something in them sometimes runs through the city. The police ask you to bring them in, or you see them go by. You can also start one with **Bounty pursuit** in the games list. It pays 140 credits, and 60 more if you need less than 75 seconds.

Nearly half of the runners are **Goons** who robbed somebody. They leave a red trail instead of a purple one and usually make for the Warren. When you catch one, their crew often turns up a few seconds later and wants them back: a fight with its own pay. With **Goons** switched off, no Goons run.

- **The chase:** they run along the streets, climb walls and leap from roof to roof, a little faster than you can go. In alleys and other tight places they run along the walls, switch sides and kick themselves up between two of them. Once up, they cross a few roofs before they come down. Now and then they go at mach speed. They leave a faint purple trail.
- **In first person** (**V**) you see them through walls, and further off they glow. A marker stays on them. Out of sight it says **Trail** and catches up every two seconds. Once they hide it shows where they were last. The map in the corner does the same. With the display off (**O**) the map goes, but the marker stays for as long as you hunt, in **Stolen cores** too.
- **Slow time** (**X**, or the button) works during the chase, from the same bar as in fights. They slow down much more than you do, so it is the way to close a gap or line up a throw.
- **Throw something at them:** **Blast** (B, LB or the button on screen) sends pressed air out of your open hand. It breaks up the ground under them: they stumble, run at half speed for a moment and come off a wall. At mach speed it trips them. **Rubble** (T, RB or the button) tears a rock out of the street and hurls it. Where it lands the ground gives way and they fall flat. It takes four seconds before you can do it again.
- **They do not carry far:** a blast reaches 50 metres and a rock 40. The buttons are dim while nobody is in reach, and trying anyway costs nothing.
- **You have three blasts.** The dots on the button show how many are left. Each comes back in about three and a half seconds. After a hit they are ready for the next one, which does little until that has passed.
- **They can dodge.** About one blast in three, never twice within six seconds: they flip, roll or spin out of the way. Time drags, the camera cuts in close, and often a key lights up. Hit it in time and a second blast bends after them and always brings them down.
- **Their shockwave:** stay within about ten metres and now and then they let one go. A ring on the ground shows how far it will reach, three quarters of a second before. Drop back out of it or put a wall in between. If it gets you, you are thrown back and cannot move for half a second, and for three seconds you can neither fly nor go at mach speed. The bounty panel counts them down.
- **Catch them:** touch them. While they have energy left they may tear loose, in a short scene of its own. Hit the key that lights up and you get hold of them again and keep them. Touch them while they are slowed and it takes more out of them.
- **When you catch up:** they may dodge a blast or twist out of your grip. About four times in ten you get keys to hit to have them after all. The first time it is three quick keys, then two, then one, and after that one with more time. Right by a hatch or the door of a club you get no key: they win that one and run inside.
- **Into the Warren:** some run into the alleys, over the walkways and up the walls, and come out again after half a minute or so. Lose sight of them for long and they lie low in there.
- **When they hide:** they dive through a hatch into B1, press themselves against a wall there or in the Warren, or put on ordinary clothes and dance in a club. The view through walls stops there, and the trail fades. The Rubble button turns into **visor vision** (T, RB or the button) for as long as they hide. Turn it on and look round: it lights them up, but only if nothing stands between you. Keep them in view for a moment and they run again. Now and then you hear how far away they are.
- **Hiding in the Warren:** arrows and a **Search here** marker lead you to the area they are in. The bounty panel says how close you are, from **Cold** to **Very hot**, and how many floors up or down. The longer it takes, the closer the arrows get, because people living there tell you what they saw. The last bit you search yourself. **Visor guide** in the menu turns the arrows and the marker off.
- **In a club:** bumping into people does nothing. Go up to one person, face them so that the ring and the arrow show, and press **E**, X / Square or **Take a look**. The visor shows who it is only from about six metres. Pick wrong four or five times and the bouncer throws you out, and the bounty is gone. He warns you before the last one.
- **The arrest:** once you have them for good, you pull them down on their knees, the smoke leaves them, and **Bounty caught** goes across the picture with your credits. If they get away, that is written there too.
- **Losing them:** they get away if you fall too far behind, do not follow them underground, or do not find them within 85 seconds.

A race, a fight or a heist ends the chase. Switch it off with **Bounties on the run** in the menu. The close-ups stay away in first person and with the finishing films switched off; the keys still come. It lives in `js/bounty.js`, what you throw in `js/fling.js`, the dodges in `js/slipaway.js` and the search in a club in `js/search.js`. The way through the Warren comes from `js/alleys.js`, and the ways over roofs and along walls from `js/routes.js`.

### Stolen cores

The same hunt in 2602, against the clock. Runners have pulled the reactor cores out of the Warren's generators, and the cores are coming apart. The Warren calls you now and then, or choose **Stolen cores** under **Fights**. From another year you travel there first.

- **Three to five runners, three to five cores.** The first time there are three. Every core has its own time left, from under two minutes to about six. Your visor lists them with the shortest on top, and each carries its time above it. The list turns yellow, then red.
- **Which one first?** Press **R**, tap one in the list, or use the style button on a controller to follow another core. The nearest is not always the one to go for. In first person a blue marker points to that core and a yellow one to the generators.
- **Catch, beat, bring back.** Slow or trip a runner and touch them. They put the core down and fight. Win, pick the core up and take it to the generators in front of the Warren. You can carry two. The generators stay dark until their core is back.
- **If you lose the fight** or walk away, they snatch the core up and run on.
- **Mind the weather while you carry one.** Sun and acid rain eat at a core in the open, and its time runs up to twice as fast. Run from shade to shade by day, and from roof to roof in the rain. Toxic fog at dusk is worst by the ground, so fly above it. The tunnels are always safe. The list turns orange and says what is getting at it, and the core smokes. The same goes for a core left lying about. With **Dangers of 2602** off, none of this happens.
- **In the fog some go underground.** About half the runners make for a hatch and carry on in B1. The marker shows the nearest way down. You can catch and fight them there too.
- **Slow time** (**X**) works here too, and the time left on the cores runs slower with it.
- **EMP:** they drop charges behind them. A ring shows the reach. Get caught in it and for three seconds you can neither fly nor boost, and the times on your visor are scrambled for five.
- **Whistling:** they can call creatures up. It takes a moment: a blast or rubble shuts them up. If they get it out, you have a fight on your hands while the cores tick on.
- **When one goes off** it breaks the street and hurts everyone near it. That includes you, if it is on your back.
- **Pay:** 70 credits for each core, and 120 more if every one comes home.

The sun and the poison leave you alone during the hunt. **Bounties on the run** switches the calls off as well. It lives in `js/cores.js`.

### Friends who come when you call

Once people like you, they help you in fights. Press **5**, tap **Call your friends**, or hold the adrenaline button on a controller.

| Popularity | Who comes | For how long |
| --- | --- | --- |
| Under 10 | Nobody yet | |
| 10 | One flyer | 28 seconds |
| 30 | Two flyers | 34 seconds |
| 60 | Three flyers, also uncalled when your health is under 35 | 42 seconds |

They dive at whoever is after you and draw some of them away. One who takes too much pulls out. You can call again after 75 seconds. The flyers you helped yourself come first. They stay away from the Pit, training and the mission in the old mall. It lives in `js/crew.js`.

## Possessed clubs

Now and then in 2002 something gets into one of the five indoor clubs. The music drowns, the lights turn red and everybody stops dancing and stares at you. A short film shows you running out faster than anyone can see, with some of them right behind. **Space**, **Enter** or a tap skips it.

Outside, knock it out of them. Five come after you, then five more, and then whatever was in them. Beaten, they are themselves again. It pays 110 credits and makes you more popular. You can also get away from them.

In 2602 the clubs have been dark for centuries, but in one of the five people are standing, facing the stage. You get a warning at the door. Go in and wait a moment, and it begins. More of them come than in 2002, the last one brings skitters, and it pays 150 credits. A few minutes later it is another club.

CA$H ONLY has [a fight of its own](#cah-only) instead. Start a possessed club yourself with **Possessed club** under **Fights**, or switch them off with **Possession in clubs**. With **Softer light shows** on, the film has no blur. It lives in `js/possessed.js`.

## Siege of the Warren

Everyone left in 2602 lives in the Warren, behind a shield that runs on three generators in the street. Now and then a red flare goes up over it: get there within 100 seconds and hold the street. If you do not, they manage without you. To start it yourself, press **E** at the siren post in front of the Warren in 2602, or choose **Siege of the Warren** under **Fights**. From another year you travel to 2602 first and it begins when you arrive.

- **From all sides.** They come down in the street, on both sides of the Warren, behind it and in the square in the middle, and find their way round the walls or out through the alleys.
- **Six waves.** The third and the sixth bring something big. You lose when all three generators are out, when you go down, or when you leave.
- **Most of them go for the generators.** Hit one and it turns on you. Between waves people patch the generators up.
- **You are not alone.** Two flyers from the Warren are always with you, three more join for each boss wave, and you can call your friends.
- **The sun and the poison** cannot hurt you there while the fight is on.
- Winning pays 345 credits and 15 popularity.

Flares only go up while **Dangers of 2602** is on. It lives in `js/siege.js`.

## Rift siege

In 2602 something large works its way through over the Halo, and five rifts elsewhere on the map feed it. Start it at the beacon in Halo Plaza with **E**, or choose **Rift siege** under **Fights** or in the games menu. From another year you travel first.

- **Find them with the visor.** In first person (**V**) it points at the nearest open rift, shows it through walls and beeps faster as you get closer. In third person you only see one within about 130 metres. A rift you have seen stays on the map.
- **Where they open:** three in the city, one somewhere on the dry sea bed, and always one at the mouth of the old sewer outfall.
- **Shut them.** Get close and its guards come out: two waves, harder with every rift you shut. If you leave, it stays open and you can come back.
- **Seven minutes.** The clock stops while you fight. When it runs out the Halo opens anyway, and every rift still open makes the last battle harder.
- **The Halo.** Three waves, then the Rift Tyrant. Twice it steps out through a rift and comes back behind you with more of them. Flyers help you from the first wave, and more join for the boss.
- The sun and the poison cannot hurt you while it lasts. All of it pays about 460 credits, more on harder fights, and up to 25 popularity.

It lives in `js/rifts.js`.

## The visor guide

In first person (**V**) your visor shows the way during deliveries, heists, roof runs, races and tag, and to the nearest hiding place in a chase. Brackets mark the goal when it is in view. Otherwise an arrow on a ring shows which way to turn: top is ahead, bottom is behind you. Drones, police and xenoforms that come close show as red arcs on the same ring, with the distance to the nearest. **Visor guide in first person** in the menu turns it off.

**Night in 2602:** after dark your visor picks up the light in living things. Moss, creepers, trees and the algae on the dry sea bed glow in teal, green and blue. You only see it in first person.

## Glitch

**King of the GOONZ** unlocks when you accept the mission Glitch offers on your third successful Dimension Crystal summon after reaching Queen. If you miss or decline it, summon him again. Random visits do not count. Buy and equip the **GOONZ Gun** for 3,000 credits in Gear. Travel to 1982, stand on an open street and select **Fights > King challenge**. You can retry from Fights without summoning Glitch again.

In the third wave, Rook and Castle each have a shield. Tap Blast to land three GOONZ Gun shots on the same shield. Once it breaks, you have six seconds to damage that guard with any attack. Watch for the shield flashing just before it recharges. Defeat both guards to earn King.


Out in the street, now and then, what you see goes bad like an old video tape. For a few seconds you look through your own eyes and stand still, then a tear opens and **Glitch** comes through: on a white and red fighter, a long grey and green one, or a broad black bike with light in its wheels. Space, Enter or **E** (A or X) skips it. He first turns up after about two minutes in the open, later every 7 to 12 minutes. You have to be on the ground with nothing else going on.

He asks one thing of you, in turn: something here in 2002, in 1982, or in 2602. **E** (X) accepts, **Q** (B) declines. If it is another year, the years go by first and the mission begins when you are there. You collect loose pieces under a violet beam, or fight what came after them. The map and the visor show where, the line at the top left shows how far you are and how much of the seven minutes is left, and **Give up** ends it. They pay 150, 200 and 250 credits, and the first one you finish unlocks his helmet.

**Calling him:** the outfitter sells a **dimension crystal** for 350 credits, under **Gear**. Every time you drain somebody it drinks along: a seventh for small ones, a quarter for the strong, a third for big ones and half for bosses. Once it is full, pick **Call Glitch** in the games menu (or **Menu → Play**) while you stand on the ground out in the open. He comes at once, and the crystal starts again from empty. It also works with **Visits from Glitch** switched off.

With **Softer light shows** on, the picture only fades into soft snow, and nothing in it jumps. **Visits from Glitch** in the menu switches him off. To call him at once, for a test, stand in the street and type `__city.glitch.come()` in the browser's console, or for one kind and mission `__city.glitch.come('bike', 'past')` (`bike`, `fighter`, `hauler`; `now`, `past`, `later`).

His story is a frame so far. The missions are the list `MISSIONS` in `js/glitch.js`, each a row of steps (`collect`, `fight`), and new kinds of step go into `STEPS` there. What he rides is in `js/rides.js`.

## Company in the air

Float in one spot above the city for 15 to 30 seconds and someone with a jetpack flies over to ask you along, to one of the six surface clubs, a casual race or a game of tag. Their clothes match the place they want to go and change every time: tracksuits and chains for MOTION, black harnesses for WERK 9, fluffy leg warmers for ORBITAL, straw hats for SOFT RESET, helmets for a race.

Press **E** to say yes and follow their trail of light. They wait if you fall behind and show as a dot on the small map. At a club they go in and dance. At a race pad the race starts, and they fly in it. Tag starts on the spot. Ignore them or fly off and they leave you alone for a while.

## Under the sea

Dive into the water anywhere around the island: fly down through the waves, or walk off the quay and hold **C**. **W** swims where you look, **Space** rises, **C** sinks and **Shift** goes faster. The place name shows how deep you are and how far it is to the bottom. Sound goes dull until you come up.

Glowing jellyfish drift everywhere and brighten when you come close. Three dolphins made of light keep you company, two rays glide lower down, and shoals of fish part around you. Kelp, wrecks and a lost Rust Line carriage lie on the seabed. The light follows the time of day.

**The outfall:** an old sewage pipe in the north wall leads back underground. Look for the lime buoy off the north quay, or the lime mark on the map, or follow the row of lime lamps along the foot of the wall. Swim through the sheet of water inside and you are in B1, with no loading. It works the other way too: in B1, the **SEA LOCK** is at the north end of the second tunnel east of SUMP.

## Prompts

Things you can do where you stand (**Enter**, **Dance battle**, **Conga line**, slow time and so on) are in one row at the bottom of the screen, in the same style as the fight controls.

## Conga line

Dance in any club, then press **K** or the **Conga line** button. Eight dancers with jetpacks line up behind you and follow wherever you walk or fly, out of the door too. Press **K** again to end it. On a controller, use up on the D-pad.

## Controls

### Changing them

Open **Menu → Controls → Change controls**. Pick a key or controller button in the list, then press the one you want there. Esc cancels.

- If it is already taken, the two trade places, so nothing is left without a key. On a controller an action can end up without a button, but never the menu. The line at the top says what else moved
- The city and fights have their own actions, so one key can dance in the city and punch in a fight, as E does from the start
- Each mouse button has its own list, including the two side buttons. The left one also turns the view, so it only takes fighting moves
- On a phone, **Stick on the right, buttons on the left** swaps the two sides
- **Undo** takes back changes one at a time, **Reset everything** brings back the keys, mouse and controller buttons below

Choices are saved in the browser. Prompts, buttons and the list in the menu always name your own keys. The arrow keys still move you, and the numbers still pick stations, unless you put something else on them. Esc, Tab, Ctrl, Alt and the F keys belong to the browser and cannot be used. In controller menus, the bottom button always chooses and the right one always goes back; answering the police, retrying or leaving the sewer run and the dance battle arrows also keep their buttons.

The rest of the game only knows the original keys: `js/binds.js` turns what you press into them and holds the list of actions, and `js/controls.js` is the page. A new action needs one line in that list.

### Keyboard and mouse

These are the keys you start with. The rest of this page uses them too.

- WASD / mouse: walk and look
- F: fly, Space: rise, C: descend, Shift: boost
- C held for half a second while you stand still on the ground: heists and deliveries, or a dance battle in a club (**Enter** does the same)
- ` (left of 1) held on the ground: a short list of the games and fights of the year you are in
- Z: sit down or stand up
- X: change how fast time runs, sitting (slow, normal, fast) or moving (bullet time, sloth time)
- B: super time lapse to the far future, the opening year or back to 2002
- Y: start or stop a game of tag
- K: start or end a conga line in a club
- V or the touch View button toggles first-person and third-person views, including during jetpack races. You can also select **Menu → Settings → First-person view**. The browser remembers your choice.
- T: cycle blue hour, midnight rain, sunrise, and clear noon, or hold it to change the era; the map (**M**) has a button for each, and for the three years
- P: drift camera (hands-off). Choose the city in its current sky, by day or by night, the underground or the sewer in **Menu → Play → Drift camera**, or press V while drifting to change place. Your own sky returns when you stop
- I: ride the Ferris wheel in a hands-free skyline view, also available from **Menu → Play → Ferris wheel view**. Press I again or tap the scene to return to your previous location.
- M: map, quick-travel to venues and landmarks
- E: dance, take a seat, use a lift or train, or start a race on its pad. Dancing works in the air too, and you can keep flying while you do it
- 1 to 9: pick a radio station by its number in the list (0 is Auto), Q and R: previous and next station
- [ and ] or , and .: previous and next song in the genre, N: mute, H: menu, G: picture quality
- O: hide or show the display. Prompts and race times still appear, and song changes are named briefly. Also in **Menu → Settings → Show the display**

### Controller

Connect an Xbox, PlayStation or similar controller by USB or Bluetooth and press any button. Browsers hide controllers until then. The game names the controller it found, and on-screen prompts switch to its buttons. If it disconnects mid-race, the race pauses.

- Left stick: move, right stick: look
- A / Cross: jump or rise, Y / Triangle: fly, RT / R2: boost, LT / L2: sink, or held while standing on the ground: heists and deliveries, or a dance battle in a club
- X / Square: dance, lift or hatch, B / Circle: change view, or go back in menus
- LB / L1 held while you stand on the ground: the games and fights of the year you are in, in five tabs (Jobs, Fights, The Pit, Races, Tag). LB and RB or left and right change the tab, up and down pick, and the panel says what it is. It opens on the last one you played. A / Cross starts, B / Circle closes
- RB / R1: station, D-pad left and right: previous and next song, D-pad up: sky (conga line in a club), held: change the era, D-pad down: drift camera
- Menu / Options: menu, View / Create: map. In menus, the stick or D-pad moves (down goes to the next row and stays in your column; on a list or slider, left and right change its value), A / Cross selects
- Sewer run: steer in all four directions with the left stick or D-pad, A or RT boosts, LT brakes, Y / Triangle retries, X / Square switches endless on or off, B / Circle leaves

If the browser holds the music back after you enter with a controller, click or press a key once.

The music starts after you enter with sound. Day/night changes preserve your location and flight state. Adjust picture mode for slower devices.

## Picture quality

On **High** and **Ultra**, glass towers, cars and chrome reflect the city around them, wet streets mirror the lights, and first person (**V**) looks through a visor: rain runs down it, the edges blur at speed and water streams off when you leave the sea. **Softer light shows** turns the speed blur off. The other settings leave these out to run faster.

Press **G** or select **Picture** to cycle through five presets. The browser saves your choice.

| Preset | Maximum render height | Best for |
| --- | ---: | --- |
| Balanced | 1080p | Laptops and touch devices |
| High | 1440p | Detailed windows, wet streets, and sharper reflections |
| Ultra | 2160p | Large displays, finer asphalt detail, and higher-resolution reflections |
| Retro | 480p | Pixelated console graphics |
| Interlaced | 448p | Scanlines and a vintage TV effect |

High and Ultra add moving headlight pools, vehicle contact shadows, rain ripples, and layered haze. They also add road cracks, repairs and manholes, worn paving, recessed windows, weathered walls, leafier trees, street furniture, window air conditioners, fire escapes, and pipes and cables in the alleys. They use HDR rendering when supported.

On High and Ultra, streets, walls, the Warren and everything below ground have surfaces with real depth, in all three years. Asphalt, paving, brick and concrete catch the light from the side, water collects in the low spots, and rain stands and runs on windows, cars, metal and clothes. It is made in code when the game loads (`js/relief.js`), so it adds no download. The other settings leave it out.

Actual resolution depends on the display and window size. The first three presets lower resolution when frames slow down and raise it again when performance recovers.

**Frame limit** in the menu is 60 a second to start with. Without one, a fast screen keeps the graphics card flat out until it gets hot and slows itself down. Every picture stays up for the same number of refreshes, so 60 means 55 on a 165 Hz screen and 72 on a 144 Hz one. The title screen, the map and the menus run at about 30.

## Your save

The game saves by itself in the browser, under names that start with `ps2city-`. Nothing is sent anywhere. A save belongs to one browser on one device, and clearing the browser's data deletes it. In the menu, on the **Save** tab:

- **Export save** downloads everything in one small file
- **Import save** loads such a file, on this device or another. It shows what is in the file and asks before it replaces your progress. Picture quality, the frame limit and the side of the touch stick stay as they are on that device
- **Start over** asks first, then erases your progress: credits, relics, purchases, look, rankings, friends and best times. Settings and controls stay

If the game is open in more than one tab, close the others first, because they would write their own progress back. Imported files are checked, and a damaged or foreign one changes nothing. See `js/save.js`. A new setting must be added to `SETTINGS` there, or starting over clears it.

## Run locally

The project includes Three.js, procedural textures, and audio. No npm install or build step is required.

On Windows, double-click `RUN-LOCAL.bat`. You can also start a local server from the repository root with Python.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). Loading `index.html` directly from disk can prevent browser modules from loading.

## Deploy with GitHub Pages

Keep `index.html`, `.nojekyll`, and the `js/`, `vendor/`, and `audio/` directories at the repository root. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then save.
