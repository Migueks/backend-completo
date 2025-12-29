const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");

const User = require("../models/user.model");
const { generateToken } = require("../utils/token");

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    //Hacemos comprobaciones para ver si falta algún campo que sea obligatorio
    if (!username || !email || !password) {
      return res.status(400).json({ message: "Faltan campos obligatorios" });
    }

    // Comprobamo si el usuario o email ya está en la base de datos
    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists)
      return res.status(409).json({ message: "Usuario o email ya existen" });

    const hashed = await bcrypt.hash(password, 10);

    // Creamos el usuario con los campos permitidos y lo fijamos a "user"
    const newUser = new User({
      username,
      email,
      password: hashed,
      role: "user",
    });

    // Si viene un archivo(imagen) cogemos req.file.path (URL pública) y req.file.filename(public_id)
    if (req.file) {
      newUser.image.imgUrl = req.file.path;
      newUser.image.imgId = req.file.filename;
    }

    const saved = await newUser.save();

    // NO devuelvo la contraeña en la respuesta
    const userSafe = saved.toObject();
    delete userSafe.password;

    return res.status(201).json(userSafe);
  } catch (error) {
    // Al ser name/email unique, si se repite, Mongo lanza E11000
    if (error.code === 11000) {
      return res.status(409).json({ message: "Usuario o email ya existe" });
    }

    return res
      .status(500)
      .json({ message: "Error registrando al usuario", error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res.status(401).json({ message: "Credenciales incorrectas" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok)
      return res.status(401).json({ message: "Credenciales incorrectas" });

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      token,
      // Evitamos devolver la contraseña
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        image: user.image,
        favoriteTeams: user.favoriteTeams,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error iniciando sesión", error: error.message });
  }
};

const getMe = async (req, res) => {
  const me = await User.findById(req.user._id)
    .select("-password")
    .populate("favoriteTeams");

  return res.status(200).json(me);
};

const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Comprobamos que sea un id válido en Mongo
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    // Comprobamos que el rol introducido sea "user" o "admin"
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Rol inválido" });
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select("-password"); // Quito el campo de la contraseña del resultado. No devuevlvo la contraseña en la respuesta

    if (!updated)
      return res.status(404).json({ message: "Usuario no encontrado" });

    return res.status(200).json(updated);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error cambiando el rol", error: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Comprobamos que sea un id válido en Mongo
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const isOwner = req.user._id.toString() === id; //Devuelve true si el usuario logueado tiene el mismo id que :id
    const isAdminRole = req.user.role === "admin"; // Devuelve true si el usuario tiene el rol de admin

    if (!isOwner && !isAdminRole) {
      return res.status(403).json({ message: "No puedes borrar otra cuenta" });
    }

    const userToDelete = await User.findById(id);
    if (!userToDelete)
      return res.status(404).json({ message: "Usuario no encontrado" });

    // Borramos la imagen en Cloudinary si tiene imgId
    if (userToDelete.image?.imgId) {
      await cloudinary.uploader.destroy(userToDelete.image.imgId);
    }

    await User.findByIdAndDelete(id);

    return res.status(200).json({ message: "Usuario eliminado" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error eliminando al usuario ", error: error.message });
  }
};

const addFavoriteTeam = async (req, res) => {
  try {
    const { teamId } = req.params;

    // Comprobamos que sea un id válido en Mongo
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({ message: "teamId inválido" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id, // El usuario que está autenticado
      { $addToSet: { favoriteTeams: teamId } }, // Añade el teamId al array
      { new: true } // Devuelve el documento YA actualizado
    )
      .select("-password") // No devuelve la contraseña
      .populate("favoriteTeams"); // Trae los documentos Teams completo, no solo el id

    return res.status(200).json(updated);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error añadiendo a favoritos", error: error.message });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .populate("favoriteTeams");

    return res.status(200).json(users);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error obteniendo usuarios", error: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const user = await User.findById(id)
      .select("-password")
      .populate("favoriteTeams");

    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    return res.status(200).json(user);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error obteniendo usuario", error: error.message });
  }
};

const removeFavoriteTeam = async (req, res) => {
  try {
    const { teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({ message: "teamId inválido" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { favoriteTeams: teamId } }, // Quita el array
      { new: true }
    )
      .select("-password")
      .populate("favoriteTeams");

    return res.status(200).json(updated);
  } catch (error) {
    return res.status(500).json({
      message: "Error quitando equipo favorito",
      error: error.message,
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const isOwner = req.user._id.toString() === id;
    const isAdminRole = req.user.role === "admin";
    if (!isOwner && !isAdminRole) {
      return res
        .status(403)
        .json({ message: "No puedes actualizar otro usuario" });
    }

    const user = await User.findById(id);
    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    // Campos editables
    const { username, email, password } = req.body;

    if (username) user.username = username;
    if (email) user.email = email;

    // Si viene contraseña nueva, la hasheamos
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }

    // Si viene nueva imagen, borramos la anterior con imgId
    if (req.file) {
      if (user.image?.imgId) {
        await cloudinary.uploader.destroy(user.image.imgId);
      }
      user.image.imgUrl = req.file.path;
      user.image.imgId = req.file.filename;
    }

    const saved = await user.save();

    const userSafe = saved.toObject();
    delete userSafe.password;

    return res.status(200).json(userSafe);
  } catch (error) {
    // Al ser name/email unique, si se repite, Mongo lanza E11000
    if (error.code === 11000) {
      return res.status(409).json({ message: "Usuario o email ya existe" });
    }

    return res
      .status(500)
      .json({ message: "Error actualizando usuario", error: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateUserRole,
  deleteUser,
  addFavoriteTeam,
  removeFavoriteTeam,
  getAllUsers,
  getUserById,
  updateUser,
};
