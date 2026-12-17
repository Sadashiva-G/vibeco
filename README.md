<<<<<<< HEAD
# NoteNest

A modern, real-time note-taking web application built with **Express.js**, **Server-Sent Events (SSE)**, and **React**.

---

## Features

1. **Full Notes REST API (`POST`, `GET`, `PUT`, `DELETE`)**
   - Stores notes persistently on disk in `backend/data/notes.json` using atomic writes so notes survive page refreshes and server restarts.
   - Each note stores `id`, `title`, `content`, `tags`, `colour`, `pinned`, `createdAt`, and `updatedAt`.
2. **Colourful Masonry React Dashboard**
   - Variable-height masonry card grid where short and long notes pack naturally together.
   - 7 curated mood colour themes (`sand`, `amber`, `teal`, `plum`, `coral`, `sage`, `sky`).
   - Instant search bar (`/` shortcut) searching across title, markdown content, and tags.
   - Clickable tag chips, pinned filter tab, and mood colour dots.
3. **Pin to Top**
   - Pinned notes always remain at the top in a dedicated **Pinned** section.
4. **Live Multi-Tab Sync**
   - Server-Sent Events (`/events`) broadcast every create, update, pin toggle, and delete immediately to all open browser tabs.
5. **Markdown Editor & Safe Preview**
   - Pop-up Add/Edit modal with an **Edit / Preview** switch and quick Markdown formatting toolbar (headings, bold, italic, bullet lists, inline code, blockquotes).
6. **PDF & Markdown Export**
   - Download all notes (or filtered notes) as a `.md` file or formatted multi-page `.pdf` using **jsPDF**, plus per-note export buttons on each card and inside the modal.
7. **Clear Error Handling & XSS Security**
   - Explicit `400` / `404` validation messages for empty titles, non-existent note IDs, invalid colours, and double-deletes.
   - Raw HTML inside Markdown is escaped and sanitized via **DOMPurify** (`<script>`, `<img onerror=...>`, `<iframe>`, and `javascript:` links are neutralized).

---

## Project Structure

```text
NoteNest/
├── package.json
├── README.md
├── backend/
│   ├── package.json
│   ├── data/
│   │   └── notes.json            # Persistent JSON storage (created at runtime)
│   ├── src/
│   │   ├── app.js                # Express app, routes, error handlers, static dist serving
│   │   ├── server.js             # HTTP server entry point (port 4000)
│   │   ├── realtime/
│   │   │   └── sseBroker.js      # SSE broadcaster for multi-tab live sync
│   │   ├── routes/
│   │   │   └── notes.js          # POST / GET / PUT / DELETE /notes endpoints
│   │   ├── store/
│   │   │   └── noteStore.js      # Atomic file persistence & starter seed notes
│   │   └── utils/
│   │       └── validation.js     # Payload validation, tag normalization, sorting
│   └── tests/
│       └── notes.api.test.js     # Automated API, persistence, error & SSE tests
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js            # Proxies /notes, /events, /health to backend
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── constants/colours.js
        ├── services/api.js
        ├── styles/index.css
        ├── utils/
        │   ├── markdown.js       # Safe Marked + DOMPurify renderer
        │   └── exportNotes.js    # Markdown (.md) & PDF (.pdf) exporters
        └── components/
            ├── Header.jsx
            ├── FilterBar.jsx
            ├── NoteCard.jsx
            ├── NoteModal.jsx
            ├── DeleteConfirmModal.jsx
            └── ToastContainer.jsx
```

---

## API Endpoints

| Method | Endpoint      | Description                              |
|--------|---------------|------------------------------------------|
| GET    | `/notes`      | List all notes (pinned first, newest first) |
| GET    | `/notes/:id`  | Get a single note by ID                  |
| POST   | `/notes`      | Create a new note (`title` required)     |
| PUT    | `/notes/:id`  | Update an existing note (`404` if missing) |
| DELETE | `/notes/:id`  | Delete a note (`404` if already deleted) |
| GET    | `/events`     | SSE real-time sync stream                |
| GET    | `/health`     | Server health & active SSE client count  |

---

## How to Run

### 1. Install Dependencies
From inside `NoteNest/`:
```bash
npm run install:all
```

### 2. Development Mode (Two Terminals)
**Terminal 1 — Start Express Backend (`http://127.0.0.1:4000`):**
```bash
npm run dev:backend
```

**Terminal 2 — Start React Frontend (`http://127.0.0.1:5173`):**
```bash
npm run dev:frontend
```
Open **http://127.0.0.1:5173** in two browser tabs to see live sync in action!

### 3. Production Mode (Single Server)
Build the React app and serve both frontend + API from Express on `http://127.0.0.1:4000`:
```bash
npm run build
npm start
```

### 4. Run Automated Tests
```bash
npm test
```
=======
# vibeco
>>>>>>> b51d2f04ad2c8580da7c12e07dc1f8e7d413ce8c
