const Team = require("../models/team.model");
const mongoose = require("mongoose");

const getTeams = async (req, res) => {
  try {
    const teams = await Team.find().sort({ name: 1 }); // Además de traerlos los ordeno alfabéticamente por el nombre
    return res.status(200).json(teams);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error obteniendo los equios", error: error.message });
  }
};

const getTeamById = async (req, res) => {
  try {
    const { id } = req.params;

    // Comprobación antes de consultar Mongo para comprobar que el id tiene el formato de unObjectId de MongoDB
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const team = await Team.findById(id);

    if (!team) {
      return res.status(404).json({ message: "Equipo no econtrado" });
    }

    return res.status(200).json(team);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error obteniendo el equipo", error: error.message });
  }
};

const createTeam = async (req, res) => {
  try {
    const newTeam = new Team(req.body);
    const savedTeam = await newTeam.save();
    return res.status(201).json(savedTeam);
  } catch (error) {
    // Al ser name unique, si se repite, Mongo lanza E11000
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Ya existe un equipo con ese nombre" });
    }
    return res.status(500).json({ error: "Error creando el equipo" });
  }
};

const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;

    // Comprobación antes de consultar Mongo para comprobar que el id tiene el formato de unObjectId de MongoDB
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const updated = await Team.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    return res.status(200).json(updated);
  } catch (error) {
    // Al ser name unique, si se repite, Mongo lanza E11000
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Ya existe un equipo con ese nombre" });
    }
    return res
      .status(400)
      .json({ message: "Error actualizando el equipo", error: error.message });
  }
};

const deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;

    // Comprobación antes de consultar Mongo para comprobar que el id tiene el formato de unObjectId de MongoDB
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const deleted = await Team.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Equipo no encontrado" });
    }

    return res.status(200).json({ message: "Equipo eliminado", team: deleted });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error eliminando el equipo", error: error.message });
  }
};

module.exports = { getTeams, getTeamById, createTeam, updateTeam, deleteTeam };
