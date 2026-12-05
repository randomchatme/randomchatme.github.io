// Backend URL. Localhost auto-detected for testing; edit the production
// line below once your backend is deployed on Render (see README.md).
const BACKEND_URL = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
  ? "http://localhost:3000"
  : "https://randomchatme-backend-rcm.onrender.com";

// Optional: for GIF sharing in chat. Get a free key at developers.giphy.com
// (Create App -> API key). Leave empty to keep the GIF button disabled.
const GIPHY_API_KEY = "";
