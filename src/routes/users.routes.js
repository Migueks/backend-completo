const router = require("express").Router();

const upload = require("../middlewares/file.middleware");
const { isAuth, isAdmin } = require("../middlewares/auth.middleware");

const {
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
} = require("../controllers/users.controller");

// Auth
router.post("/register", upload.single("image"), register);
router.post("/login", login);

//Perfil
router.get("/me", isAuth, getMe);

// Favoritos
router.put("/favorites/:teamId", isAuth, addFavoriteTeam);
router.delete("/favorites/:teamId", isAuth, removeFavoriteTeam);

// Admin: listar y ver usuarios
router.get("/", isAuth, isAdmin, getAllUsers);
router.get("/:id", isAuth, isAdmin, getUserById);

// Admin: cambiar rol
router.put("/:id/role", isAuth, isAdmin, updateUserRole);

// Update user (dueño o admin) + posible imagen
router.put("/:id", isAuth, upload.single("image"), updateUser);

// Borrado (dueño o admin)
router.delete("/:id", isAuth, deleteUser);

module.exports = router;
