# Mystery Nights

A detective game for a hall full of people. Teams of two sign in on their own
laptops, read slides and case files, open locks, question suspects, and name
who did it. One person runs the night from the Control Room.

Next.js 16 · React 19 · Tailwind CSS 4 · Supabase · Vercel

**Every document is in [`docs/`](docs/README.md). Start there.**

| You want to | Read |
|---|---|
| Pick up the work (a person or an agent) | [docs/README.md](docs/README.md) |
| Know what works and what doesn't today | [docs/STATUS.md](docs/STATUS.md) |
| Run, write or change the game yourself | [docs/MANUAL.md](docs/MANUAL.md) |

```bash
npm install
npm run dev
```

It needs `.env.local`, copied from `.env.example`. Without a database, the
sample screens still open: http://localhost:3000/sample/temple and
http://localhost:3000/sample/station.
