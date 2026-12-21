# Naija Job - frontend

React + TypeScript + Tailwind (Vite).

## Run it
    npm install
    npm run dev

The site opens at http://localhost:5173 and talks to your Express backend
at http://localhost:4000 (see vite.config.ts). Start the backend first.

## Change things
- Site name, page size, contact email: src/lib/config.ts
- Colours: the top of src/index.css
- About page text: src/pages/AboutPage.tsx
- Tab icon: public/favicon.svg (replace it with your own)
- Job card: src/components/JobCard.tsx
- Job page: src/pages/JobPage.tsx

## When the site goes live
Create a file called .env.production with:
    VITE_API_URL=https://your-backend-address
