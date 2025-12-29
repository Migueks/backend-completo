require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Team = require("../models/team.model");
const teams = require("./teams");

const seedTeams = async () => {
  try {
    await connectDB();

    await Team.deleteMany();

    const created = await Team.insertMany(teams);

    console.log(
      `✅ Seed creada correctamente: ${created.length} equipos insertados`
    );
  } catch (error) {
    console.error("❌ Error al crear la Seed:", error.message);
  } finally {
    await mongoose.connection.close();
  }
};

seedTeams();
