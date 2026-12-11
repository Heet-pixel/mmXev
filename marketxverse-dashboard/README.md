# MarketMinds × EquiVerse — Client Ledger

A small self-hosted dashboard for tracking clients: their active month
(start/end date), any custom details you want to attach to them, and how
many days are left before their month ends.

## What it does

- **Login gate** — the whole app sits behind one access code (set in `.env`).
  Sessions are plain browser-session cookies, so once you fully close the
  browser you'll be asked for the code again next time.
- **Add a client** with just a name + month start + month end, then attach
  as many extra details as you like (phone, project, amount, notes —
  anything) using "+ Add field". You can come back and add more later by
  clicking **Edit**.
- **Ledger table** — every client and every custom field shown as
  spreadsheet-style rows/columns, with an **Export to Excel** button that
  downloads a real `.xlsx` file.
- **Expiry warning** — starting **10 days before** a client's month end, a
  banner appears at the top listing exactly which clients are ending soon
  and how many days each has left, plus a running total.
- **Overview chart** — a donut chart and stat counters showing Active /
  Expiring soon / Expired / Total clients at a glance.
- **MongoDB-backed** — clients and login sessions are both stored in Mongo.

## Project structure

```
marketxverse-dashboard/
├── server.js              Express app entry point
├── .env                   Your local config (Mongo URI, password, secret)
├── models/Client.js        Mongoose schema
├── middleware/auth.js      Login-required guard
├── routes/auth.js          /api/login, /api/logout
├── routes/clients.js       /api/clients CRUD
└── public/
    ├── login.html
    ├── dashboard.html
    ├── css/style.css       All styling (separate from markup/logic)
    └── js/
        ├── login.js
        └── dashboard.js    All dashboard behaviour (separate from markup)
```

## Setup

1. **Install Node.js** (v18+) if you don't already have it.
2. **Make sure MongoDB is running** and reachable at the URI in `.env`
   (defaults to `mongodb://127.0.0.1:27017/market`, i.e. a local MongoDB
   instance with a `market` database).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Check `.env` (already created for you):
   ```
   MONGO_URI=mongodb://127.0.0.1:27017/market
   SESSION_SECRET=change_this_to_a_long_random_string
   LOGIN_PASSWORD=marketXverse
   PORT=3000
   ```
   - Change `LOGIN_PASSWORD` to whatever access code you want to use.
   - Change `SESSION_SECRET` to a long random string before going to
     production.
5. Start the server:
   ```bash
   npm start
   ```
6. Open **http://localhost:3000** in your browser and log in with the
   password from `.env`.

## Running on a server

Deploy the folder as-is to any Node-capable host (a VPS, Render, Railway,
etc.), point `MONGO_URI` in `.env` at your MongoDB instance (local or
Atlas), and run `npm install && npm start`. Put a process manager in front
of it (e.g. `pm2 start server.js`) so it restarts automatically, and put it
behind HTTPS (a reverse proxy like Nginx, or your host's built-in TLS) so
the login cookie is protected in transit.

## Notes

- The "10 days before end" warning window is set in
  `public/js/dashboard.js` as `WARNING_WINDOW_DAYS` — change that one
  number if you want a different lead time.
- Extra client details are fully free-form: whatever field names you type
  in "Additional details" become table columns automatically.
