# ActoWorks

ActoWorks is an AI Event Copilot and Relationship Intelligence Platform for founders, investors, and startup operators.

The prototype demonstrates how a user can prepare before an event, capture opportunities during the event, and turn conversations into follow-ups after the event.

## Features

- Demo email and Google-style sign-in
- Professional memory setup for user, startup, goals, challenges, and needs
- Event intelligence form with simulated AI research
- Event knowledge graph
- AI opportunity cards with priority, match score, reason, and proof signal
- Recommended event route
- Conversation capture with contact tags and voice-note upload field
- AI-style follow-up generation
- Downloadable email follow-up drafts
- Persistent local workspace using browser localStorage
- Pitch Mode for judge/demo presentation

## How To Run

### Option 1: Open Directly

```text
C:\Users\Trinetra\ActoWorks\index.html
```

This uses browser localStorage only.

### Option 2: Run With Backend

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

This runs the static website and backend API together. Data is saved in `data/db.json`.

## Demo Flow

1. Sign in with the demo email form or the Google demo button.
2. Open Command Center to explain the product value.
3. Go to Professional Memory and save the founder/startup context.
4. Go to Event Intelligence and run event research.
5. Click Generate Plan to show AI-ranked opportunities.
6. Go to Follow-Ups, create an AI follow-up, and export the email draft.

## Current Architecture

- `index.html` contains the application structure.
- `styles.css` contains the responsive visual system.
- `app.js` contains demo state, localStorage persistence, API integration, AI simulations, and UI interactions.
- `server.js` contains the Node backend API and static file server.
- `data/db.json` is the local JSON database.

## Backend API

- `POST /api/auth/demo`
- `GET /api/workspace`
- `PUT /api/workspace`
- `POST /api/events/research`
- `POST /api/opportunities/generate`
- `POST /api/followups`
- `GET /api/health`

## Production Roadmap

- Replace demo authentication with email/password and Google OAuth.
- Add a backend API for users, events, notes, opportunities, and follow-ups.
- Add a database such as PostgreSQL or Firebase.
- Connect real AI for event research, recommendation generation, note summarization, and follow-up drafting.
- Add calendar, email, and CRM integrations.
- Deploy the frontend and backend to a public URL.
