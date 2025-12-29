const jwt = require("jsonwebtoken");

const generateToken = (id, role) => {
  // Primero comprueba que haya JWT_SECRET en el .env si no salta error
  if (!process.env.JWT_SECRET) throw new Error("falta JWT_SECRET en el .env");

  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = { generateToken, verifyToken };
