# Samudra Nestham voice agent (prototype)

React + Tailwind single-page app. All families, cases and sea readings are invented samples.

Built for the Vignan Vizag Voice AI Hackathon. A fisher asks in Telugu, English or Tinglish, and the app checks the scheme,
finds missing papers, writes the request letter and opens a case.

## How it works

    Phone browser (React)  ->  /api/stt      ->  Sarvam Saaras: speech to text
                           ->  rules engine  ->  eligibility, missing papers, letter, case
                           ->  /api/ask      ->  Sarvam chat model, only for questions the rules cannot place
                           ->  /api/tts      ->  Sarvam Bulbul: text to speech
                           ->  /api/documents -> Sarvam Document AI: reads a paper, then the rules check it
                           ->  /api/records  ->  MongoDB Atlas: profiles, queries, cases

## Run it on your computer

    npm install
    cp .env.example .env     # then add SARVAM_API_KEY and MONGODB_URI
    npm run build
    npm start                # http://localhost:3000
    npm test                 # language, intent and full-conversation tests

Without keys the app still runs with the browser's own voice and saves on the phone only. `npm run dev` runs the screens without the backend.

## Put it online

1. Push this folder to GitHub. `.env` is ignored, so keys stay out.
2. In Vercel choose Add New, Project, and import the repository. `vercel.json` already holds the settings.
3. Add `SARVAM_API_KEY` and `MONGODB_URI` under Environment Variables, then deploy.
4. Open `https://your-site/api/health`. It should say `"voice":"key_set"` and `"database":"ok"`.

## Backend
- `api/`: one file per address: `health`, `stt`, `tts`, `ask`, `documents`, `records`.
- `server/`: Sarvam calls, the MongoDB connection, input cleaning, and limits (150 calls a minute per address, 4,000 voice calls a day; a spoken reply is made in parts, one call each).
- `src/lib/cloud.js`: how the page talks to the backend.
- Keys stay on the server. Phone numbers are not sent to the database. Each phone holds a random key, only its hash is stored, and it opens only that phone's records. The demo OTP is not a real login.

## Where things are
- `src/lib/language.js` detects Telugu, English or Tinglish in typed text. `src/lib/hear.js` does it for speech, and turns English that a Telugu recogniser wrote in Telugu letters back into English.
- `src/lib/intents.js` is the intent parser.
- `src/lib/agent.js` runs the 5-step conversation. `src/lib/rules.js` matches the scheme rules.
- `src/lib/prompt.js` holds the model's instructions, `src/lib/llm.js` the optional model call. The model never decides eligibility.
- `src/lib/voice.js` does listening, microphone level and speech.
- `src/lib/data.js` holds the sample families, scheme facts with sources, and dates.

## Document check
- `src/tabs/Documents.jsx`: choose a scheme, add papers (JPG, PNG or PDF up to 4 MB), check what was read, see and hear the report, then a letter, a reminder or the source.
- `src/lib/documents.js`: what the reader is asked for, how its answer is cleaned, and the report. `src/lib/rules.js` decides, not the AI. Anything not read or answered is shown as "Need to confirm".
- Photos go to Sarvam to be read and stay in memory only. No photo, name or ID number from a paper is saved. Runs of eight or more digits are removed on the server.
- "Try with sample documents" uses drawn, invented papers. They are read live when possible. If that fails a stored result is shown, labelled "Sample result".

## Checking the speed
Open the site with `?timing` at the end of the address and look at the browser console. Each spoken question prints how long speech to text, the reply and the first sound took. It never prints what was said.

## Screens

First use goes `#language`, `#login`, `#intro`, `#guide`, `#persona`, then `#home`. The app opens at `#home` once a profile is saved. Other routes: `#schemes`, `#checklist`, `#reminders`, `#sea`, `#profile`, `#documents`, `#howto`. Everything is kept in localStorage under `samudra-nestham-voice-v1`, and queries and cases are also saved to MongoDB when the backend is set up.

Below 768 px wide the app has a top bar (weather, profile) and four bottom buttons. From 768 px up it has a fixed left sidebar, and from 1024 px the conversation opens beside the microphone.

- `src/App.jsx`: routes, weather bar, header, bottom navigation, pop-ups.
- `src/tabs/`: one file per screen. `Onboard.jsx` holds language, phone and OTP, and profile.
- `src/components/Guide.jsx`: the animated "How to use this app" guide.
- `src/components/Ocean.jsx`: the canvas sea, sky and fish. `src/components/crew.js`: the boat and its crew, who throw the net when talk starts, leave it in the water while the reply is spoken, and haul it in with the catch afterwards.
- `src/tabs/Checklist.jsx` and `src/lib/queries.js`: the list of questions the person asked, each with its latest answer and any letter or case that came from it.
- `src/assets/logo.webp`: the logo.
- `src/components/MicRings.jsx`: the rings around the microphone, shaped by the live sound wave. Waves follow the microphone level. It stays still when the phone asks for reduced motion.
- `src/components/Sos.jsx` and `src/lib/sos.js`: countdown, position, nearest Coast Guard station, messages.
- `src/components/ReminderPop.jsx` and `src/lib/reminders.js`: pop-ups, snooze, done, custom reminders.
- `src/lib/tracker.js`: the five stages of each scheme, missing papers and blockers.
- `src/lib/library.js`: 24 government schemes in three languages, each with its source and the date it was checked.
- `src/lib/sea.js`: sea weather. A normal website reads Open-Meteo. Inside Claude the page asks Claude to search IMD, INCOIS and news, and shows numbers tagged Sample until that returns.

## What is simulated

- The OTP is always 123456. No SMS is sent.
- SOS marks the family SMS and WhatsApp as sent without sending them. The buttons below open the real apps with the message ready.
- The Coast Guard is not alerted by the app, because there is no public system that accepts it. The app opens the dialler with the real 1554 number, so do not press Call in a demo. `VITE_SOS_ENDPOINT` can post the position to a receiver if an authority agrees to one.
- Without GPS, a sample position near the chosen district is used and labelled. GPS needs HTTPS (or localhost).
- Some reminder dates are suggested by the app and say so.

## Known limits
- The whole screen follows the language spoken or typed. Desktop Chrome and Edge (135 or later) run a Telugu and an English recogniser together on one microphone track. Other browsers run one: Telugu, or English when the screen is in English, and it switches to Telugu and asks again if it could not follow.
- Spoken Telugu and spoken Tinglish sound the same. A Telugu screen moves to Tinglish when several English words are mixed in; a Tinglish screen stays Tinglish until Telugu is tapped or typed.
- Tinglish replies are spoken with a Telugu voice from the Telugu wording.
- On Android the waves follow the recogniser's events, because only one part of the page can use the microphone at once.
- Reminders pop up only while the app is open.
