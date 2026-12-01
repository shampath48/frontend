// Replace the Render URL below after deploying your backend to Render
export const API_BASE_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : ''https://shopsphere-backend-17lm.onrender.com/api'';
