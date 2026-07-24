import app from "./app";
import { connectDB } from "./utils/db";

const PORT = Number(process.env.PORT || 3001);

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
