require("dotenv").config();
const express = require("express");
const connectDB = require("./src/config/db");

const teamsRoute = require("./src/routes/teams.routes");
const usersRoutes = require("./src/routes/users.routes");

const app = express();

app.use(express.json());

// Simplemente compruba el buen funcionamiento del servidor
app.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "Server running",
    uptime: process.uptime(), // Para comprobar cuánto tiempo lleva ejecutándose Node.js desde que arrancó el servidor
  });
});

app.use("/api/v1/teams", teamsRoute);
app.use("/api/v1/users", usersRoutes);

app.use((req, res) => {
  return res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Servidor levantado en http://localhost:${PORT}`);
  });
};

start();
