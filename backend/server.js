const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const crypto = require("crypto");
require("dotenv").config();

const db = require("./database");
const app = express();
const PORT = process.env.PORT || 3000;

const frontendPath = path.join(__dirname, "..", "frontend");
const uploadsPath = path.join(__dirname, "uploads");
const imagePath = path.join(uploadsPath, "images");
const gamePath = path.join(uploadsPath, "games");

for (const folder of [imagePath, gamePath]) {
  fs.mkdirSync(folder, { recursive: true });
}


app.use((req, res, next) => {
  res.header(
    "Access-Control-Allow-Origin",
    "https://rafaelmachado914.github.io"
  );

  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );

  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

app.use("/uploads", express.static(uploadsPath));
app.use(express.static(frontendPath));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, file.fieldname === "cover" ? imagePath : gamePath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === "cover") {
      const allowed = [".jpg", ".jpeg", ".png", ".webp"];
      return cb(null, allowed.includes(ext));
    }
    if (file.fieldname === "gameFile") {
      const allowed = [".zip", ".rar"];
      return cb(null, allowed.includes(ext));
    }
    cb(null, false);
  }
});

function removeUpload(relativePath) {
  if (!relativePath) return;
  const fullPath = path.join(uploadsPath, path.basename(path.dirname(relativePath)), path.basename(relativePath));
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
}

function validateGame(body) {
  const name = (body.name || "").trim();
  const genre = (body.genre || "").trim();
  const platform = (body.platform || "").trim();
  const rating = Number(body.rating);

  if (!name || !genre || !platform) return "Preencha nome, gênero e plataforma.";
  if (!["PlayStation", "Xbox", "Nintendo", "PC"].includes(platform)) return "Plataforma inválida.";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "A avaliação deve ser de 1 a 5 estrelas.";
  return null;
}

function fileUrl(file) {
  return file ? `/uploads/${path.basename(path.dirname(file.path))}/${path.basename(file.path)}` : null;
}

app.get("/api/games", async (req, res) => {
  try {
    const search = (req.query.search || "").trim();
    const [games] = await db.query(
      `SELECT * FROM games
       WHERE name LIKE ? OR genre LIKE ? OR platform LIKE ?
       ORDER BY created_at DESC`,
      [`%${search}%`, `%${search}%`, `%${search}%`]
    );
    res.json(games);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível carregar a biblioteca." });
  }
});

app.get("/api/games/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM games WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Jogo não encontrado." });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Erro ao consultar o jogo." });
  }
});

app.post("/api/games", upload.fields([{ name: "cover", maxCount: 1 }, { name: "gameFile", maxCount: 1 }]), async (req, res) => {
  try {
    const error = validateGame(req.body);
    if (error) {
      for (const list of Object.values(req.files || {})) list.forEach(file => fs.unlinkSync(file.path));
      return res.status(400).json({ message: error });
    }

    const cover = req.files?.cover?.[0];
    const gameFile = req.files?.gameFile?.[0];

    const [result] = await db.query(
      `INSERT INTO games (name, genre, platform, rating, cover_path, game_file_path, game_file_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.body.name.trim(), req.body.genre, req.body.platform, Number(req.body.rating),
        cover ? fileUrl(cover) : null,
        gameFile ? fileUrl(gameFile) : null,
        gameFile ? gameFile.originalname : null
      ]
    );

    const [rows] = await db.query("SELECT * FROM games WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível cadastrar o jogo." });
  }
});

app.put("/api/games/:id", upload.fields([{ name: "cover", maxCount: 1 }, { name: "gameFile", maxCount: 1 }]), async (req, res) => {
  try {
    const [existingRows] = await db.query("SELECT * FROM games WHERE id = ?", [req.params.id]);
    if (!existingRows.length) return res.status(404).json({ message: "Jogo não encontrado." });

    const error = validateGame(req.body);
    if (error) return res.status(400).json({ message: error });

    const old = existingRows[0];
    const cover = req.files?.cover?.[0];
    const gameFile = req.files?.gameFile?.[0];
    const newCover = cover ? fileUrl(cover) : old.cover_path;
    const newGameFile = gameFile ? fileUrl(gameFile) : old.game_file_path;
    const newGameFileName = gameFile ? gameFile.originalname : old.game_file_name;

    await db.query(
      `UPDATE games SET name=?, genre=?, platform=?, rating=?, cover_path=?, game_file_path=?, game_file_name=?
       WHERE id=?`,
      [req.body.name.trim(), req.body.genre, req.body.platform, Number(req.body.rating),
       newCover, newGameFile, newGameFileName, req.params.id]
    );

    if (cover) removeUpload(old.cover_path);
    if (gameFile) removeUpload(old.game_file_path);

    const [rows] = await db.query("SELECT * FROM games WHERE id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível atualizar o jogo." });
  }
});

app.delete("/api/games/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM games WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Jogo não encontrado." });

    await db.query("DELETE FROM games WHERE id = ?", [req.params.id]);
    removeUpload(rows[0].cover_path);
    removeUpload(rows[0].game_file_path);
    res.json({ message: "Jogo removido com sucesso." });
  } catch (error) {
    res.status(500).json({ message: "Não foi possível excluir o jogo." });
  }
});

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE" ? "O arquivo ultrapassa o limite de 500 MB." : "Erro no envio do arquivo.";
    return res.status(400).json({ message });
  }
  if (error) return res.status(400).json({ message: "Arquivo inválido ou requisição incorreta." });
  next();
});

db.initializeDatabase()
  .then(() => {
    app.listen(PORT, () => console.log(`Maets HUB disponível em http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("Não foi possível iniciar o banco de dados MySQL.");
    console.error("Confira se o MySQL do XAMPP está ligado e os dados do arquivo .env estão corretos.");
    console.error(error.message);
    process.exit(1);
  });
