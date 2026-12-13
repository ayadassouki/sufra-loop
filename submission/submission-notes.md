# Sufra Loop: submission notes

Copy each section into the matching box on the portal. Fill in the [bracketed] items.

## One line
Sufra Loop turns each night's iftar shortfall into one live number, like "Short 40 plates", that neighbours fill before Maghrib.

## Track
Social Good

## Links
- **Live app:** https://sufra-loop.vercel.app
- **Demo video:** [YouTube link]

## How to try it (no login)
Open the link and tap a role. Anyone can view every screen, RSVP and pledge.

1. Open **Organizer** in one tab.
2. Open **Guest** in a second tab, choose how many people are coming, and RSVP. Organizer shows them as confirmed within about 3 seconds.
3. Open **Sponsor** and pledge plates. The number on Organizer drops and the bar fills, without refreshing.
4. Swipe the row of dates to see other nights. Each has its own guests, plates and pledges.
5. To change plates, the estimate or Maghrib time, or to clear a night, enter the organizer passcode at the bottom of Organizer: **[passcode]**

It isn't Ramadan yet, so the app uses a demo month from 7 December to 5 January. The demo is shared, so numbers may move if someone else is using it.

## Who it's for, and why
Free community iftars are first come, first served, and the food can run out. The people who arrive last, often students, newcomers and people living alone, can go without. Organizers may only find out how short they are once the food is gone, while donors hear a general appeal like "support our iftars".

Sufra Loop gives everyone the same number, while there's still time to act:
- **Guests** tap once to say they're coming.
- **Organizers** see the gap and share one link.
- **Sponsors** (families, restaurants, neighbours, alumni) pledge plates.

## What makes it different
- **One number for tonight**, instead of a general appeal for the whole season.
- **Plates, not dollars.** "Ten plates" is something a family or restaurant can picture and bring.
- **Made for the hours between Asr and Maghrib**, when a gap can still be filled.

## Impact
If a masjid expects 90 people and has 50 plates, 40 people could go without. Two pledges of 20 plates would feed them. The same loop could work for any masjid or Muslim students' association that hosts iftar, every night of Ramadan. We tested with made-up entries and haven't run it with a real masjid yet.

## What works today
- Guest RSVPs for 1 to 15 people, which can be updated or cancelled, once per device per night
- Confirmed guests and the organizer's estimate shown separately, and never added together
- Live shortage and progress bar on every screen
- Plate pledges, with a thank-you list when the night is covered
- 29 or 30 separate nights, each with its own guests, pledges, plates and Maghrib time
- Organizer editing protected by a passcode
- Everything saved in a database
- 28 automated tests, all passing

## Known limits and what's next
- Halal and food safety approval for pledged food
- More than one masjid, each with its own organizers
- Maghrib is calculated from Toronto's sunset until an organizer sets the masjid's time
- RSVPs are tied to a device, so clearing browser data means you can't edit yours

## Tools we used
- **Claude Code** (Anthropic): planned and wrote the code
- **Claude Design** (Anthropic): screen designs
- **Next.js, React and TypeScript**: the web app
- **Neon Postgres**: the database
- **Vercel**: hosting
- **GitHub**: code storage
- **Google Fonts**: Barlow Condensed, DM Sans and Noto Naskh Arabic
- [Add anything used for the video, e.g. the screen recorder or editor]

## Team
Two siblings working from different countries: one built the app with AI, and the other, who is 15, led the idea, design, product decisions and demo voice.
