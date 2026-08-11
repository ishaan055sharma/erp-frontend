# ERP/CRM Frontend

React + TypeScript + Vite admin UI.

## 1. Install dependencies
```
npm install
```

## 2. Set up environment variables
Copy `.env.example` to `.env`. By default it points at `http://localhost:4000` (your local backend).

## 3. Run locally
```
npm run dev
```
Opens at http://localhost:5173. Make sure your backend (`erp-backend`) is running first.

## Deployment (Vercel)
1. Push this folder to GitHub (as its own repo, or a subfolder of a monorepo).
2. On Vercel: New Project → import the repo → set root directory to this folder if it's a subfolder.
3. Framework preset: Vite.
4. Add environment variable `VITE_API_URL` = your deployed backend URL (e.g. `https://your-app.onrender.com`).
5. Deploy.

Remember to also update `CORS_ORIGIN` in your backend's environment variables to include your Vercel URL once deployed, or the frontend won't be able to call the API.
