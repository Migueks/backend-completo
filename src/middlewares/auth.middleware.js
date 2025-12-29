const User = require("../models/user.model");
const { verifyToken } = require("../utils/token");

const isAuth = async (req, res, next) => {
  try {
    //  Cogemos el header Authorization (si no existe, no hay token)
    const authHeader = req.headers.authorization;
    if (!authHeader)
      return res
        .status(401)
        .json({ message: "No hay token, no está autenticado" });
    // Separamos por espacio para obtener el tipo y el token
    const [type, token] = authHeader.split(" ");
    // Comprobamos que el tipo sea Bearer y que exista token
    if (type !== "Bearer" || !token) {
      return res.status(401).json({ message: "Formato de token inválido" });
    }

    const decoded = verifyToken(token);
    // Buscamos el usuario en Base de datos usando el id del token y quitamos la contraseña para no arrastrarla en req.user
    const user = await User.findById(decoded.id).select("-password");
    if (!user)
      return res.status(401).json({ message: "Usuario no encontrado" });

    req.user = user;

    return next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "No autorizado", error: error.message });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res
      .status(403)
      .json({ message: "No tienes permisos de administrador" });
  }
  return next();
};

module.exports = { isAuth, isAdmin };
