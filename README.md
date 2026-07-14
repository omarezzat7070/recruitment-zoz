# Recruitment Pipeline

A Node.js + Express + MongoDB Atlas app for managing a recruitment pipeline with
three roles: **Unit Manager**, **Team Leader**, and **Recruiter**.

## How it works

- **Unit Manager** signs up with a secret key (set in `.env`) and is approved instantly.
  They approve/reject Team Leader signups, set balances for Team Leaders and Recruiters,
  and can view/edit every candidate form (notes, feedback, stage, and the recruiter's
  original inputs).
- **Team Leader** signs up with the name of their Unit Manager and must be approved by
  that Unit Manager before they can log in. Once approved, they approve/reject Recruiter
  signups on their team, see their own balance (set by the Unit Manager), and can view/edit
  the candidate forms submitted by their recruiters.
- **Recruiter** signs up with the name of their Team Leader and must be approved by that
  Team Leader before they can log in. Once approved, they can submit a candidate form
  (candidate details, online/offline interview info, phone/WhatsApp contact, offer,
  experience, a CV attachment, and a voice link), see all forms they've submitted, and
  see their own balance.
- Everyone gets a notification bell in the top bar that lists any candidate with an
  online or offline interview coming up in the next 24 hours (scoped to what that user
  can see).

CVs are stored directly inside MongoDB Atlas using **GridFS** — no external file storage
service is needed, and nothing is written to Railway's (ephemeral) disk.

## Project structure

```
.
├── server.js                  # App entry point
├── config/
│   └── db.js                  # MongoDB Atlas connection
├── models/
│   ├── User.js                 # Unit Manager / Team Leader / Recruiter accounts
│   └── CandidateForm.js        # The shared candidate form
├── middleware/
│   ├── auth.js                 # JWT verification + role restriction
│   └── upload.js                # multer (in-memory) for CV uploads
├── controllers/
│   ├── authController.js
│   ├── unitManagerController.js
│   ├── teamLeaderController.js
│   ├── recruiterController.js
│   ├── notificationController.js
│   └── fileController.js       # Streams CVs back out of GridFS
├── routes/
│   ├── authRoutes.js
│   ├── unitManagerRoutes.js
│   ├── teamLeaderRoutes.js
│   ├── recruiterRoutes.js
│   ├── notificationRoutes.js
│   └── fileRoutes.js
├── utils/
│   ├── generateToken.js
│   ├── gridfs.js
│   └── escapeRegex.js
└── public/                     # Plain HTML/CSS/JS frontend
    ├── index.html, login.html, signup-*.html
    ├── css/style.css
    ├── js/common.js            # auth storage, API helper, notification bell
    ├── js/form-detail.js       # shared form editor (Unit Manager / Team Leader)
    ├── unit-manager/           # Unit Manager dashboard
    ├── team-leader/            # Team Leader dashboard
    └── recruiter/              # Recruiter dashboard
```

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a `.env` file** (copy `.env.example`) and fill in:

   ```
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/recruitment?retryWrites=true&w=majority
   JWT_SECRET=some-long-random-string
   UNIT_MANAGER_SECRET_KEY=whatever-key-you-want-unit-managers-to-need
   PORT=5000
   ```

   Get `MONGO_URI` from your MongoDB Atlas cluster → **Connect → Drivers**.

3. **Run locally**

   ```bash
   npm run dev     # with nodemon, auto-restarts on changes
   # or
   npm start
   ```

   Then open `http://localhost:5000`.

## Deploying to Railway

1. Push this project to a GitHub repository.
2. In Railway, create a new project → **Deploy from GitHub repo** → select this repo.
3. In the Railway project's **Variables** tab, add the same variables as your `.env`
   file (`MONGO_URI`, `JWT_SECRET`, `UNIT_MANAGER_SECRET_KEY`). Railway sets `PORT`
   automatically, so you don't need to add it.
4. Railway will run `npm install` and then `npm start` automatically (from `package.json`).
5. Once deployed, open the generated Railway URL — the same site that runs locally.

## Notes

- Make sure your MongoDB Atlas cluster's **Network Access** allows connections from
  anywhere (`0.0.0.0/0`), or specifically allows Railway's IPs, or the app won't be able
  to connect once deployed.
- The Unit Manager secret key is a single fixed key stored in the environment — anyone
  who has it can create a Unit Manager account, so keep it private.
- Team Leader / Unit Manager names are matched case-insensitively but must otherwise be
  typed the same way at every signup (e.g. a Recruiter must type their Team Leader's name
  exactly as that Team Leader typed it when they signed up) — this is what routes
  approval requests and candidate forms to the right dashboard.
