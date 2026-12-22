import "./env.js";
import app from "./app.js";
import { startExpirationNotifier } from "./services/expirationNotifier.js";

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startExpirationNotifier();
});
