# Hackathon Starter — React (Vite) + Supabase + Vercel

🔗 **Сайт:** [hackathon-starter-three-chi.vercel.app](https://hackathon-starter-three-chi.vercel.app/)

## Ажиллуулах
```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev                  # http://localhost:5173
```

## Supabase
1. supabase.com → New project
2. SQL Editor → `supabase/schema.sql`-ийг ажиллуулна
3. Project Settings → API → `Project URL`, `anon public` key-г `.env.local`-д хийнэ

## Deploy (Vercel)
1. GitHub руу push хийнэ
2. vercel.com → Add New → Project → repo-гоо Import
3. Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
4. Deploy

Цаашид `git push` хийх бүрт Vercel автоматаар дахин deploy хийнэ..
