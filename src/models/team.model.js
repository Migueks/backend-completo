const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    league: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    foundedYear: { type: Number, required: true },
    stadium: { type: String, required: true, trim: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model("Team", teamSchema);
