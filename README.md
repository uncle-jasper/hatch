# hatch

a virtual pet that lives off your habits. do the thing, and it eats. don't, and it notices.

it works on a phone as a home-screen app, and on Mac and Windows as a small animal that walks along the bottom of your screen. your data stays on your devices and in your own Dropbox. the desktop apps also ask GitHub once a day whether there's a new version.

## how it works

you set up 1 to 8 habits. each one does something for the pet:

- **feeds it** fills the food hearts
- **plays with it** fills the happy hearts
- **big meal** is a weekly goal of an hour or more. it adds to both rows
- **feast** is something big, once a month. it fills everything, and for three more days a missed day can't cost any hearts

weekly and monthly goals go by their size, not by how often they come round. on classic:

| size | what it does | done | missed |
|---|---|---|---|
| under 20 minutes, or small | feeds or plays | a quarter heart | a quarter |
| 20 to 44 minutes, or medium | feeds or plays | half a heart | half |
| 45 to 59 minutes | feeds or plays | a heart | a heart |
| an hour or more, or big | big meal | a heart on both rows | half on both |
| two hours or more | big meal | one and a half on both | three quarters on both |
| three hours or more | big meal | two on both | one on both |

getting at least halfway to a big meal halves what missing it costs. times a week are weighed one at a time, and something done three or more times a week feeds or plays, up to a heart each time. change a goal's length, here or in tick, and what it does follows from that day. a job you picked yourself stays, but the hearts still go by size.

each day, a row of hearts moves by the share of that day's effort you did. on classic difficulty everything done gives a heart, nothing done takes one, about 60% breaks even, and there's everything in between, so hearts fill in quarters. small habits weigh less than big ones: timed ones go by their minutes, and you pick a size for the rest. half of a timed habit counts as half. a day with nothing scheduled changes nothing: the pet takes the day off too.

clean up after it, because three messes left lying around make it sick. so do two days with an empty row. half a day's effort cures it, or a big meal. five more days below that and it packs a bag. three good days within a week bring it home. otherwise it's gone, and there's a new egg. gentle breaks even at 40%, strict at 70%.

shrug the same big goal off twice running, or ignore a daily habit for two weeks, and the last heart of the row stays empty until you pick it up again.

nothing is lost until midnight, and you can log up to a week back. things logged late leave no mess. **pause**, in setup, freezes everything for travel, illness or rest.

a heart that blinks on the hearts screen goes at midnight. a missed weekly or monthly goal is taken after the day's gains, on the last day of the week or month.

**progress** shows every day of the last 13 weeks for each habit. if any of a few things count for a habit, like walk, run or strength, it asks which one when you check it off, and progress counts them.

a pet lives for a month, a quarter or a year. what it grows into depends on which kind of habit you kept best, and it's looked at again at the end of every month. keep everything above 80% and you get the all-rounder, dressed for whichever kind was strongest, or plain, the first time they're all neck and neck. when it retires, the album keeps its record and a short story of its life.

## install

- **iPhone:** open the page in Safari, Share, Add to Home Screen. set it up from the new icon.
- **Mac and Windows:** download from Releases. the apps aren't signed with a paid certificate, so the first launch shows a warning.
  - Mac: unzip, move Hatch to Applications, open it once, then System Settings → Privacy & Security → Open Anyway.
  - Windows: More info → Run anyway. the .exe is portable and keeps its data in a `hatch-data` folder beside it, including the Dropbox login if you connect one.
- left alone it fidgets, yawns and eventually nods off. when it catches your cursor it's very pleased with itself.
- on the desktop it starts in its egg, and you look after it there as on the phone. *let it out* and it leaves the egg to walk around your screen: click it to open the device, drag it and it drops to the bottom of the screen where you let go, right-click to have it chase the cursor, sit in the corner or go back in.

- start a timer and it goes to its corner to work beside you, with the minutes on a small display. it cheers when you reach your goal. right-click to hide the display.
- decorations stand in the bottom right corner, and clicks go straight through them.
- the window goes from small to large, and its pixels stay square and even at every size. setup has a few sizes to pick from. it can also stay on top of other windows, if you switch that on.
- it rests when you do: nothing is drawn while the window is hidden, it walks less when you've been away for a few minutes, and it stops completely while the screen is locked.
- a mess stays where it was left. click it, or right-click the pet, to clean up.
- quitting sends anything your other devices don't have yet.
- a few times a day it gets up to something by itself. there's nothing to gain by catching it, and nothing to lose by missing it.
- updates: the app looks at this page's releases once a day. when there's a new one, setup → **update and restart** fetches it, checks it and swaps it in. nothing is installed without you clicking. on a Mac, Hatch has to be in Applications.

## sync (optional)

setup → connect Dropbox, and follow the steps there. you need a free Dropbox app key of your own. everything is one file, `/hatch.json`.

## executive mode

setup → executive mode turns hatch into a plain habit list with no pet in sight, on that device only. he carries on living underneath, and everything you check off still counts. on a computer, ctrl or cmd and . switches it, and so does a right-click in the window.

## tick (optional)

if you use [tick](https://github.com/uncle-jasper/tick), a habit can follow a tick goal. the name, days, target, breaks and retirement come from tick, and so do its time and check-offs. a timer running in tick sits the pet down to work. time logged in both apps adds up, and time running in both at once counts once. you only choose what it does for the pet. 

when you set up a pet with tick goals, you choose: move to hatch, and they become ordinary habits here, or use both apps. a pet that already follows tick is asked once. a move first saves a copy of tick's file (tick-history.json) and a backup of the pet, and leaves tick as it is.

it can go both ways (setup → tick). then check-offs and time you log here show up in tick, a timer started in one can be stopped in the other, and a new target you accept here changes there. the newer change wins, one entry at a time. names, days and retiring stay in tick. tick needs no changes for this, and hatch leaves everything else in its file alone. before it writes for the first time it saves a copy next to it, `tick-before-hatch.json`. turned off, hatch only ever reads tick's file.

## adding and retiring habits

setup → habits. a new habit counts from today, but can't cost anything on its first day. as you type its name, hatch suggests how often and which job, and you can take it or leave it. **retire** takes one off the list from today and keeps everything you did, in the pet's story too. retired habits stay in setup, where you can **bring back** any of them.

## make it yours

name, egg colour, screen colour, pet colour (classic, your pick, random per egg, or earned from how you're doing), unlit pixels, sound. switch the frame to *just the screen* for a bigger display with no plastic.

## what you see

check something off and it eats, plays with a ball or has a feast, also when you did it in tick or on another device and only open hatch later. growing up gets a moment of its own. now and then it has something to say: a milestone, a welcome back, or a word in a slow stretch. after four strong weeks it may ask whether you're ready for more, and after a few rough ones whether to take it easier. it only asks. setup turns the words off.

## just for show

any habit for the body sometimes brings back a postcard for the album. retired pets drop by. tell it your birthday, if you like, and there's cake. there's a scarf in winter, cherry blossom in spring, a lantern for lunar new year, a boat for the dragon boat festival, a full moon for mid-autumn, a pumpkin for halloween, hearts on valentine's day, a turkey for thanksgiving, a tree in late december and fireworks on january 1. setup → colours flips the seasons, or turns seasons or holidays off. none of it affects the rules.

## test mode (until 1.0.0)

setup → open test mode. it's a sandbox with a copy of your pet and its own clock: skip hours, days or weeks, choose how many habits get done, jump to sick, gone, dead or retired, and try on every shape and pose. it never touches the real pet or syncs. leaving throws the sandbox away.

## share a setup

setup → share my setup saves your habits and colours as a small file, with no history, login, birthday or tick links. anyone can open it from the first screen.

## files

| | |
|---|---|
| `web/` | the whole app: no build step, no dependencies |
| `web/engine.js` | the rules |
| `web/lab.js` | test mode |
| `web/sprites.js` | the artwork, as pixel grids |
| `web/moments.js` | the little things it does by itself, and the holidays |
| `web/lines.js` | everything it says |
| `web/version.js` | the version number |
| `web/cards.js` | the postcards |
| `web/guess.js` | suggests a habit's settings from its name, on the device |
| `web/starters.js` | the starter sets |
| `desktop/` | the Mac and Windows shell (Electron) |
| `test/` | tests |
