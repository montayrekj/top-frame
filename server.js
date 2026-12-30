// Local dev entry point. On Vercel, api/index.js imports the app directly.
import 'dotenv/config';
import app from './server/app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`TopFrame server running on http://localhost:${PORT}`);
});
