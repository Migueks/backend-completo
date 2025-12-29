# Proyecto Backend completo

API REST desarrollada con **Node.js + Express + Mongoose** usando **MongoDB Atlas** como base de datos, **Cloudinary** para subida/borrado de imágenes e **Insomnia** para probar endpoints.

Incluye:

- **2 colecciones/modelos**: `User` y `Team`
- Relación: `User.favoriteTeams` (array de ObjectId → `Team`) sin duplicados
- **JWT Auth** + roles (`user` / `admin`) con permisos
- Subida de imagen de usuario (Cloudinary) y borrado de imagen al eliminar cuenta
- **Seed** para cargar equipos
- CRUD completo para Teams y Users (según permisos)

## Tecnologías

- Node.js + Express
- MongoDB Atlas + Mongoose
- JWT (autenticación)
- bcrypt (hash de contraseñas)
- multer + multer-storage-cloudinary (subidas a Cloudinary)
- Insomnia (testing)

## Instalación y arranque

### 1) Instalar dependencias

```bash
npm install
```

### 2) Variables de entorno

Uso de archivo `.env` para la configuración.

> ⚠️ Aviso: aunque por norma general **NO** se sube el `.env` a GitHub, al ser un proyecto escolar y para facilitar la corrección se ha decidido subirlo.

Ejmeplo de `.env`

```env
    PORT = 3000
    DB_URL = mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/proyecto_backend?retryWrites=true&w=majority&appName=MyCluster

    JWT_SECRET = clave_extensa_y_privada

    CLOUDINARY_CLOUD_NAME = cloud_name_personal
    CLOUDINARY_API_KEY = api_key_personal
    CLOUDINARY_API_SECRET = api_secret_personal
```

### 3) Arrancar el proyecto

Modo desarrollo (nodemon):

```bash
npm run dev
```

Modo producción:

```bash
npm start
```

Comprobación rápida:

- GET http://localhost:3000/health

---

## Scripts

- `npm run dev` → inicia el servidor con **nodemon**
- `npm start` → inicia el servidor con **node**
- `npm run seed` → carga equipos en la colección `teams`

---

## Seed de equipos

Ejecuta:

```bash
npm run seed
```

Qué hace:

- Se conecta a **MongoDB** usando `DB_URL` del `.env`.
- Comprueba la colección `teams` y la **vacía** con `deleteMany()`.
- Inserta el array de equipos definido en `src/seeds/teams.js` usando `Team.insertMany(...)`.
- Muestra un mensaje por consola confirmando la inserción y **cierra la conexión** a Mongo.

✅ Resultado esperado: al terminar, en Atlas se verá la base de datos (en mi caso `proyecto_backend`) con la colección `teams` cargada con los equipos del seed.

> Consejo: si añades/modificas equipos, solo tienes que editar `src/seeds/teams.js` y volver a ejecutar `npm run seed`.

---

## Estructura del proyecto

El proyecto tiene una estructura Modelo - Controlador - Ruta

```txt
.
├─ index.js
├─ .env
├─ src
│  ├─ config
│  │  ├─ db.js
│  │  └─ cloudinary.js
│  ├─ controllers
│  │  ├─ teams.controller.js
│  │  └─ users.controller.js
│  ├─ middlewares
│  │  ├─ auth.middleware.js
│  │  └─ file.middleware.js
│  ├─ models
│  │  ├─ team.model.js
│  │  └─ user.model.js
│  ├─ routes
│  │  ├─ teams.routes.js
│  │  └─ users.routes.js
│  └─ seeds
│     └─ teams.js
└─ README.md
```

### Descripción de carpetas

- **index.js** → entrada del servidor (Express, rutas, middlewares, healthcheck).
- **src/config/db.js** → conexión a MongoDB.
- **src/config/cloudinary.js** → configuración de Cloudinary con variables de entorno.
- **src/models/** → esquemas y modelos de Mongoose (User, Team).
- **src/controllers/** → lógica de cada endpoint.
- **src/routes/** → definición de rutas y middlewares por recurso.
- **src/middlewares/** → autenticación/roles (isAuth, isAdmin) y subida de archivos (multer + Cloudinary).
- **src/seeds/** → datos de semilla (equipos) y scripts para insertar en BD.

---

## Modelos

### Team (`Team`)

Modelos para colección `teams`.

Campos típicos:

- `name` (String, unique)
- `league` (String)
- `country` (String)
- `foundedYear` (Number)
- `stadium` (String)

## User (`User`)

- `username` (String, required, unique)
- `email` (String, required, unique, lowercase)
- `password` (String, required, **hasheada con bcrypt**)
- `role` (enum: `user` / `admin`, default: `user`)
- `image`
  - `imgUrl` (String, avatar por defecto)
  - `imgId` (String, id/public_id de Cloudinary para borrado)
- `favoriteTeams` (Array de ObjectId, `ref: "Team"`)

Relación:

- `favoriteTeams` referencia a documentos de `Team`. Para devolver los equipos completos se usa:
  - `.populate("favoriteTeams")`

Integridad:

- Se evita la duplicación en `favoriteTeams` usando:
  - `$addToSet` (añadir sin duplicar)
  - `$pull` (quitar del array)

---

## Roles y permisos

- Los usuarios nuevos se crean siempre con rol **`user`**.
- El primer **admin** se crea manualmente en MongoDB Atlas modificando el campo `role` a `"admin"`.

Permisos:

- **user**
  - ver su perfil (`/users/me`)
  - actualizar/borrar su propia cuenta
  - añadir/quitar favoritos
- **admin**
  - listar usuarios (`GET /users`)
  - ver usuario por id (`GET /users/:id`)
  - cambiar roles (`PUT /users/:id/role`)
  - borrar cuentas de cualquier usuario (`DELETE /users/:id`)

---

## Autenticación (JWT)

Tras el login se devuelve un **token JWT**.

Para rutas protegidas:

```txt
Authorization: Bearer <TOKEN>
```

Middlewares:

- **isAuth** → valida token y añade `req.user`
- **isAdmin** → permite acceso solo si `req.user.role === "admin"`

---

## Endpoints

> Base URL: `http://localhost:3000/api/v1`

### Health

- `GET /health` → estado del servidor

---

## Teams (CRUD)

- `GET /teams` → lista todos los equipos
- `GET /teams/:id` → equipo por id
- `POST /teams` → crear equipo
- `PUT /teams/:id` → actualizar equipo
- `DELETE /teams/:id` → borrar equipo

---

## Users

### Auth

- `POST /users/register` (**multipart/form-data**)
  - Campos: `username`, `email`, `password`
  - Archivo opcional: `image` (file, nombre del campo: `image`)
- `POST /users/login` (**JSON**)
  - Body:
    ```json
    { "email": "user@mail.com", "password": "1234" }
    ```
  - Devuelve: `token` + `user`

### Perfil

- `GET /users/me` (protegido)
  - Devuelve el usuario autenticado (sin password)
  - Incluye `populate("favoriteTeams")`

### Favoritos

- `PUT /users/favorites/:teamId` (protegido)
  - Añade `teamId` a `favoriteTeams` sin duplicar (`$addToSet`)
- `DELETE /users/favorites/:teamId` (protegido)
  - Elimina `teamId` del array (`$pull`)

### Admin

- `GET /users` (protegido + admin) → lista usuarios (sin password)
- `GET /users/:id` (protegido + admin) → usuario por id (sin password)
- `PUT /users/:id/role` (protegido + admin)
  - Body:
    ```json
    { "role": "admin" }
    ```

### Update / Delete (owner o admin)

- `PUT /users/:id` (protegido)
  - Permisos: dueño o admin
  - JSON (sin imagen) o multipart (con `image`)
  - Si se sube imagen nueva y había `imgId`, se borra la anterior en Cloudinary
- `DELETE /users/:id` (protegido)
  - Permisos: dueño o admin
  - Borra imagen en Cloudinary si existe `imgId`

---

## Cloudinary (subida y borrado de imágenes)

- Subida de imagen en registro y update (campo `image`)
- Guardado en BD:
  - `image.imgUrl` → URL pública
  - `image.imgId` → id/public_id para borrado
- Al eliminar usuario:
  - se elimina también la imagen en Cloudinary si existe `imgId`

---

## Testing con Insomnia

El proyecto se ha probado con Insomnia:

- CRUD de Teams
- Auth (register/login)
- Rutas protegidas con Bearer token
- Favoritos (add/remove)
- Endpoints de admin (listar usuarios, userById, cambiar rol)

---

## Autor

Miguel López-Herrero López Full Stack Ddeveloper
