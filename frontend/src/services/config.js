// Central switch between mock data (default, for this frontend-only
// prototype) and the real FastAPI backend once it is available.
//
// To connect to a live backend:
//   1. Create a `.env.local` file (see `.env.example`).
//   2. Set VITE_USE_MOCK=false and VITE_API_BASE_URL to the backend URL.
//   3. Restart `npm run dev`.
// No component code needs to change — only files under src/services/api/.

export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Small artificial delay so loading states are visible/demonstrable even
// against instant mock data. Set to 0 to disable.
export const MOCK_LATENCY_MS = Number(import.meta.env.VITE_MOCK_LATENCY_MS ?? 250);

export function mockDelay(value) {
  if (MOCK_LATENCY_MS <= 0) return Promise.resolve(value);
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_LATENCY_MS));
}
