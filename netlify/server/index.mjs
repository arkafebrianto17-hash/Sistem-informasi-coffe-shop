// Netlify serves the Vite build from its CDN and starts this Express app for
// API and SPA fallback routes.
process.env.NODE_ENV = 'production';
await import('../../backend/src/server.js');
