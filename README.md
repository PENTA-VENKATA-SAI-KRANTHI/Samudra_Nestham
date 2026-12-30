<div align="center">

# 🌊 Samudra Nestham

### A voice assistant for fishing families, in Telugu, English and Tinglish

Ask about a government scheme by speaking. Find the missing papers, get the request letter written, and open a case.

![Status](https://img.shields.io/badge/status-prototype-orange)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?logo=tailwindcss&logoColor=38BDF8)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-023430?logo=mongodb&logoColor=00ED64)
![Voice](https://img.shields.io/badge/voice-Sarvam_AI-4F46E5)

*Built for the Agentron Hackathon 2k26*

[How it works](#how-it-works) · [Quick start](#quick-start) · [Deploy](#deploy) · [Architecture](#architecture)

</div>

> **Prototype notice:** all families, cases and sea readings are invented samples. See [what is simulated](#what-is-simulated).

## The problem

Government support for fishers often depends on forms, documents and written requests. That is hard to manage for someone who is more comfortable speaking than typing, especially in their own language.

<p align="center">
  <img src="https://github.com/user-attachments/assets/3949def1-4934-4b38-88f3-bc5e72636629" width="32%" alt="Screenshot 1" />
  <img src="https://github.com/user-attachments/assets/40e10ed8-46b6-4416-808c-7d0d9fcd77b1" width="32%" alt="Screenshot 2" />
  <img src="https://github.com/user-attachments/assets/17185c3a-9175-4340-ac22-e3bc31e5b0e7" width="32%" alt="Screenshot 3" />

  <img src="https://github.com/user-attachments/assets/d28568e9-d53f-4782-9330-7beb058a375e" width="32%" alt="Screenshot 4" />
  <img src="https://github.com/user-attachments/assets/57936033-4d0f-40ba-be7e-7c94b170306f" width="32%" alt="Screenshot 5" />
  <img src="https://github.com/user-attachments/assets/861739ca-4a50-4490-9ddd-daefc2083980" width="32%" alt="Screenshot 6" />

  <img src="https://github.com/user-attachments/assets/c3e75f8a-d4fe-4881-9131-aa5ec5fd3802" width="32%" alt="Screenshot 7" />
  <img src="https://github.com/user-attachments/assets/b29e101b-1d33-4d22-b8fd-9e57ff027b0b" width="32%" alt="Screenshot 8" />
  <img src="https://github.com/user-attachments/assets/6f3f1fc1-0050-442b-a8d8-560e849f1e77" width="32%" alt="Screenshot 9" />

  <img src="https://github.com/user-attachments/assets/adfe48d1-4cf5-4769-a06d-6e8f5f4e12a5" width="32%" alt="Screenshot 10" />
  <img src="https://github.com/user-attachments/assets/6bffde5d-2b2f-40ec-9e96-c181e73fa22a" width="32%" alt="Screenshot 11" />
  <img src="https://github.com/user-attachments/assets/84bd6709-6969-449e-887e-e3a2b7dcab16" width="32%" alt="Screenshot 12" />

  <img src="https://github.com/user-attachments/assets/ce4df5cc-e6ba-41a3-b135-e9a6eb709114" width="32%" alt="Screenshot 13" />
  <img src="https://github.com/user-attachments/assets/ec09d41b-00c6-4d3b-8c31-5edce28bdf96" width="32%" alt="Screenshot 14" />
</p>

## What it does

| | Feature | What the fisher gets |
|---|---|---|
| 🎙️ | **Voice conversation** | Ask in Telugu, English or Tinglish and hear the answer |
| ✅ | **Scheme check** | Eligibility and missing papers, decided by written rules |
| 📄 | **Document check** | A photo or PDF is read and checked against the scheme |
| ✉️ | **Letters and cases** | A request letter and a case to follow up |
| 📚 | **Scheme library** | 24 government schemes in three languages, with sources and check dates |
| ⏰ | **Reminders** | Pop-ups with snooze and done, while the app is open |
| 🌦️ | **Sea conditions** | Weather for the coast, from Open-Meteo |
| 🆘 | **SOS** | Position, nearest Coast Guard station and ready-to-send messages |

## Why you can trust the answers

- **Rules decide eligibility, not AI.** The language model only handles questions the rules cannot place.
- **Unknown stays unknown.** Anything not read or answered is shown as "Need to confirm".
- **Keys stay on the server.** Nothing secret ships to the browser.
- **Less data kept.** Phone numbers are not sent to the database, and document photos are not saved.

## How it works

```mermaid
flowchart LR
    A[Fisher speaks] --> B[Sarvam Saaras<br/>speech to text]
    B --> C{Rules engine}
    C -->|matched| D[Eligibility, papers,<br/>letter, case]
    C -->|not matched| E[Sarvam chat model]
    D --> F[Sarvam Bulbul<br/>text to speech]
    E --> F
    D --> G[(MongoDB Atlas)]
```

| Layer | Technology |
|---|---|
| Frontend | React, Tailwind CSS, Vite |
| Backend | Serverless functions on Vercel |
| Speech | Sarvam Saaras and Bulbul |
| Documents | Sarvam Document AI |
| Database | MongoDB Atlas |

## Architecture

```mermaid
flowchart TB
    subgraph Phone[Phone browser]
        UI[React app]
        R[Rules engine]
        UI <--> R
    end
    subgraph Server[Vercel serverless API]
        STT["/api/stt"]
        ASK["/api/ask"]
        TTS["/api/tts"]
        DOC["/api/documents"]
        REC["/api/records"]
    end
    UI --> STT --> S[Sarvam Saaras]
    UI --> ASK --> C[Sarvam chat model]
    UI --> TTS --> B[Sarvam Bulbul]
    UI --> DOC --> D[Sarvam Document AI]
    UI --> REC --> M[(MongoDB Atlas)]
```

Eligibility is decided by the rules engine in the app, and API keys stay on the server.

### Request flow

| Endpoint | Job |
|---|---|
| `/api/stt` | Sarvam Saaras: speech to text |
| `/api/ask` | Sarvam chat model, only for questions the rules cannot place |
| `/api/tts` | Sarvam Bulbul: text to speech |
| `/api/documents` | Sarvam Document AI reads a paper, then the rules check it |
| `/api/records` | MongoDB Atlas: profiles, queries, cases |
| `/api/health` | Voice key and database status |

The rules engine runs the eligibility check. The model never decides eligibility.

### Code map

| Path | Contents |
|---|---|
| `api/` | One file per endpoint |
| `server/` | Sarvam calls, MongoDB connection, input cleaning, limits |
| `src/App.jsx` | Routes, weather bar, header, navigation, pop-ups |
| `src/tabs/` | One file per screen. `Onboard.jsx` holds language, login and profile |
| `src/components/` | Guide, ocean canvas, boat crew, mic rings, SOS, reminder pop-ups |
| `src/lib/cloud.js` | How the page talks to the backend |
| `src/lib/language.js`, `hear.js` | Language detection for text and speech |
| `src/lib/intents.js` | Intent parser |
| `src/lib/agent.js`, `rules.js` | Five-step conversation and scheme rules |
| `src/lib/prompt.js`, `llm.js` | Model instructions and optional model call |
| `src/lib/voice.js` | Listening, microphone level, speech |
| `src/lib/data.js`, `library.js` | Sample families, scheme facts, scheme library |
| `src/lib/documents.js` | Reader request, answer cleaning, report |
| `src/lib/tracker.js`, `queries.js` | Scheme stages and question history |
| `src/lib/sos.js`, `reminders.js`, `sea.js` | SOS, reminders, sea weather |

### Privacy and limits

- Each phone holds a random key. Only its hash is stored, and it opens only that phone's records.
- The demo OTP is not a real login.
- Document photos (JPG, PNG or PDF up to 4 MB) go to Sarvam to be read and stay in memory only. No photo, name or ID number from a paper is saved.
- Runs of eight or more digits are removed on the server.
- Limits: 150 calls a minute per address and 4,000 voice calls a day. A spoken reply is made in parts, one call each.

### Behaviour notes

- **Screens:** first use goes `#language`, `#login`, `#intro`, `#guide`, `#persona`, `#home`. Other routes: `#schemes`, `#checklist`, `#reminders`, `#sea`, `#profile`, `#documents`, `#howto`.
- **Storage:** `localStorage` key `samudra-nestham-voice-v1`, plus MongoDB when the backend is set up.
- **Layout:** bottom buttons below 768 px, sidebar from 768 px, side-by-side conversation from 1024 px.
- **Language:** a Telugu screen moves to Tinglish when several English words are mixed in. Tinglish stays until Telugu is tapped or typed.
- **Android:** mic waves follow recogniser events.
- **Sample documents:** read live when possible, otherwise a stored result labelled "Sample result".
- **Sea data:** a normal website reads Open-Meteo. Inside Claude, the page searches IMD, INCOIS and news, and shows numbers tagged Sample until results return.
- **SOS receiver:** `VITE_SOS_ENDPOINT` can post the position to a receiver if an authority agrees to one.
- **Speed check:** add `?timing` to the address and watch the browser console. What was said is never printed.

## Quick start

```bash
git clone https://github.com/PENTA-VENKATA-SAI-KRANTHI/Samudra_Nestham.git
cd Samudra_Nestham
npm install
cp .env.example .env     # add SARVAM_API_KEY and MONGODB_URI
npm run build
npm start                # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm test` | Language, intent and full-conversation tests |
| `npm run dev` | Screens only, without the backend |

Without keys, the app still runs using the browser's own voice and saves on the phone only. The demo OTP is `123456`.

## Deploy

1. Import this repository in Vercel (**Add New → Project**). `vercel.json` holds the settings.
2. Add `SARVAM_API_KEY` and `MONGODB_URI` under **Environment Variables**, then deploy.
3. Open `/api/health` on your site. It should report `"voice":"key_set"` and `"database":"ok"`.

## What is simulated

| Area | In this prototype |
|---|---|
| Login | The OTP is always `123456`. No SMS is sent. |
| SOS messages | Family SMS and WhatsApp are marked as sent but **not sent**. Buttons open the real apps with the message ready. |
| Coast Guard | **Not alerted by the app.** It opens the dialler with the real 1554 number, so do not press Call in a demo. |
| Location | Without GPS, a labelled sample position is used. GPS needs HTTPS or localhost. |
| Data | Families, cases and sea readings are invented. Some reminder dates are suggestions and are labelled. |

## Known limits

- Running Telugu and English recognition together needs desktop Chrome or Edge 135 or later. Other browsers use one language at a time.
- Spoken Telugu and spoken Tinglish sound the same, so the app may need a tap to pick the right one.
- Tinglish replies are spoken with a Telugu voice.
- Reminders appear only while the app is open.

## Team Members

- Jyoshna Yallapu
- Kiranmai Gangotree Yellapu
- Bhavya Sri Yalamanchi
- [Penta Venkata Sai Kranthi](https://github.com/PENTA-VENKATA-SAI-KRANTHI)
