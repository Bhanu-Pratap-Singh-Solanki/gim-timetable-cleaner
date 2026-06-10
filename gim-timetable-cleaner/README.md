# GIM Timetable Cleaner

Upload your weekly GIM timetable, enter your subjects, download a clean file with only your classes.

## Deploy to Vercel (free)

1. Push this folder to a GitHub repo
2. Go to vercel.com → New Project → Import your repo
3. Click Deploy — done. No config needed.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## How it works

- Upload any weekly timetable .xlsx from GIM
- Enter your subject codes one per line (e.g. COMSTR B, CNB, CAPSTONE)
- The app filters each cell, keeps only your subjects, preserves all formatting
- Download the clean file instantly
