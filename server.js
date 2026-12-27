const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (process.env.NODE_ENV === "production"
    ? ""
    : "local-development-session-secret");

if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in production.");
}
const ROOT = __dirname;

const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, "uploads");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const DB_FILE = path.join(DATA_DIR, "db.json");


app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 8
  }
}));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 80, standardHeaders: true, legacyHeaders: false }));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    cb(ok ? null : new Error("Only JPG, PNG and WEBP images are allowed."), ok);
  }
});

const initialWaterBodies = [
  { id: "WB001", name: "Ulsoor Lake", type: "Lake", city: "Bengaluru", state: "Karnataka", latitude: 12.9817, longitude: 77.6197, description: "Urban lake in central Bengaluru.", createdAt: new Date().toISOString() },
  { id: "WB002", name: "Sankey Tank", type: "Lake", city: "Bengaluru", state: "Karnataka", latitude: 13.0108, longitude: 77.5687, description: "Historic urban freshwater tank.", createdAt: new Date().toISOString() },
  { id: "WB003", name: "Madiwala Lake", type: "Lake", city: "Bengaluru", state: "Karnataka", latitude: 12.9216, longitude: 77.6095, description: "Large urban lake and wetland habitat.", createdAt: new Date().toISOString() },
  { id: "WB004", name: "Jakkur Lake", type: "Lake", city: "Bengaluru", state: "Karnataka", latitude: 13.0785, longitude: 77.6060, description: "Community-managed lake ecosystem.", createdAt: new Date().toISOString() },
  { id: "WB005", name: "Vrishabhavathi River", type: "River", city: "Bengaluru", state: "Karnataka", latitude: 12.9422, longitude: 77.5311, description: "River flowing through the Bengaluru region.", createdAt: new Date().toISOString() }
];

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const db = { users: [], waterBodies: initialWaterBodies, reports: [], comments: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return db;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
let db = readDB();
function saveDB() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function safeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}
function auth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: "Please log in to continue." });
  const user = db.users.find(u => u.id === req.session.userId);
  if (!user) return res.status(401).json({ error: "Session expired. Please log in again." });
  req.user = user; next();
}
function admin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Administrator access required." });
  next();
}
function id(prefix) { return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }


async function seedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL ||
    (process.env.NODE_ENV === "production" ? "" : "admin@freshwater.local");

  const adminPassword = process.env.ADMIN_PASSWORD ||
    (process.env.NODE_ENV === "production" ? "" : "Admin@12345");

  if (!adminEmail || !adminPassword) {
    if (!db.users.some(u => u.role === "admin")) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before deployment.");
    }
    return;
  }

  if (!db.users.some(u => u.email === adminEmail.toLowerCase())) {
    db.users.push({
      id: id("USR"),
      name: "Platform Administrator",
      email: adminEmail.toLowerCase().trim(),
      password: await bcrypt.hash(adminPassword, 10),
      role: "admin",
      location: "Bengaluru, Karnataka",
      createdAt: new Date().toISOString()
    });

    saveDB();
  }
}

seedAdmin();

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "Freshwater Health Platform" }));
app.get("/api/me", (req, res) => {
  const user = db.users.find(u => u.id === req.session.userId);
  res.json({ user: safeUser(user) });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, location } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required." });
    if (String(name).trim().length < 2) return res.status(400).json({ error: "Please enter a valid name." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Please enter a valid email address." });
    if (String(password).length < 8) return res.status(400).json({ error: "Password must contain at least 8 characters." });
    if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ error: "An account with this email already exists." });
    const user = { id: id("USR"), name: String(name).trim(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 10), role: "citizen", location: location || "", createdAt: new Date().toISOString() };
    db.users.push(user); saveDB(); req.session.userId = user.id;
    res.status(201).json({ user: safeUser(user) });
  } catch { res.status(500).json({ error: "Could not create your account." }); }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find(u => u.email === String(email || "").toLowerCase().trim());
  if (!user || !await bcrypt.compare(password || "", user.password)) return res.status(401).json({ error: "Incorrect email or password." });
  req.session.userId = user.id; res.json({ user: safeUser(user) });
});
app.post("/api/auth/logout", (req, res) => req.session.destroy(() => res.json({ success: true })));

app.get("/api/summary", (_req, res) => {
  const verified = db.reports.filter(r => r.status === "Verified").length;
  const recent = [...db.reports].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).slice(0, 5);
  res.json({
    users: db.users.filter(u => u.role !== "admin").length,
    reports: db.reports.length,
    waterBodies: db.waterBodies.length,
    verified,
    recent
  });
});
app.get("/api/water-bodies", (_req, res) => res.json(db.waterBodies));
app.get("/api/reports", (req, res) => {
  let reports = [...db.reports];
  if (req.query.status) reports = reports.filter(r => r.status === req.query.status);
  if (req.query.type) reports = reports.filter(r => r.pollutionType === req.query.type);
  if (req.query.waterBodyId) reports = reports.filter(r => r.waterBodyId === req.query.waterBodyId);
  reports.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
  res.json(reports);
});
app.get("/api/reports/:id", (req, res) => {
  const report = db.reports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: "Report not found." });
  res.json({ ...report, comments: db.comments.filter(c => c.reportId === report.id) });
});

app.post("/api/reports", auth, upload.single("evidence"), (req, res) => {
  const { waterBodyId, pollutionType, severity, description, latitude, longitude, observedAt } = req.body;
  const body = db.waterBodies.find(w => w.id === waterBodyId);
  if (!body || !pollutionType || !severity || !description || description.trim().length < 15) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: "Select a water body and provide pollution type, severity and a description of at least 15 characters." });
  }
  const lat = latitude === "" || latitude == null ? body.latitude : Number(latitude);
  const lng = longitude === "" || longitude == null ? body.longitude : Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: "Please provide valid latitude and longitude values." });
  }
  const report = {
    id: id("RPT"), userId: req.user.id, userName: req.user.name, waterBodyId,
    waterBodyName: body.name, pollutionType, severity, description: description.trim(),
    latitude: lat, longitude: lng, observedAt: observedAt || new Date().toISOString().slice(0,10),
    evidence: req.file ? `/uploads/${req.file.filename}` : null,
    status: "Pending", createdAt: new Date().toISOString(), verifiedBy: null, verificationNote: ""
  };
  db.reports.push(report); saveDB(); res.status(201).json(report);
});
app.post("/api/reports/:id/comments", auth, (req, res) => {
  const report = db.reports.find(r => r.id === req.params.id);
  const message = String(req.body.message || "").trim();
  if (!report) return res.status(404).json({ error: "Report not found." });
  if (message.length < 2 || message.length > 500) return res.status(400).json({ error: "Comment must be between 2 and 500 characters." });
  const comment = { id: id("CMT"), reportId: report.id, userId: req.user.id, userName: req.user.name, message, createdAt: new Date().toISOString() };
  db.comments.push(comment); saveDB(); res.status(201).json(comment);
});
app.post("/api/reports/:id/verify", auth, admin, (req, res) => {
  const report = db.reports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: "Report not found." });
  const status = req.body.status;
  if (!["Verified", "Rejected", "Pending"].includes(status)) return res.status(400).json({ error: "Invalid report status." });
  report.status = status; report.verifiedBy = req.user.name; report.verificationNote = String(req.body.note || "").slice(0, 500);
  saveDB(); res.json(report);
});
app.delete("/api/reports/:id", auth, (req, res) => {
  const report = db.reports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: "Report not found." });
  if (req.user.role !== "admin" && report.userId !== req.user.id) return res.status(403).json({ error: "You can only delete your own reports." });
  if (report.evidence) {
    const file = path.join(ROOT, report.evidence.replace(/^\//, ""));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  db.reports = db.reports.filter(r => r.id !== report.id);
  db.comments = db.comments.filter(c => c.reportId !== report.id);
  saveDB(); res.json({ success: true });
});

app.get("/api/profile", auth, (req, res) => res.json({
  user: safeUser(req.user),
  reports: db.reports.filter(r => r.userId === req.user.id).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt))
}));
app.put("/api/profile", auth, (req, res) => {
  const { name, location } = req.body;
  if (!name || name.trim().length < 2) return res.status(400).json({ error: "Please enter a valid name." });
  req.user.name = name.trim(); req.user.location = String(location || "").trim();
  db.reports.filter(r => r.userId === req.user.id).forEach(r => r.userName = req.user.name);
  saveDB(); res.json({ user: safeUser(req.user) });
});
app.get("/api/admin/analytics", auth, admin, (_req, res) => {
  const byType = {};
  const bySeverity = {};
  db.reports.forEach(r => { byType[r.pollutionType] = (byType[r.pollutionType] || 0) + 1; bySeverity[r.severity] = (bySeverity[r.severity] || 0) + 1; });
  res.json({ users: db.users.length - 1, reports: db.reports.length, verified: db.reports.filter(r => r.status === "Verified").length, pending: db.reports.filter(r => r.status === "Pending").length, byType, bySeverity, waterBodies: db.waterBodies.length });
});
app.post("/api/admin/water-bodies", auth, admin, (req, res) => {
  const { name, type, city, state, latitude, longitude, description } = req.body;
  const lat = Number(latitude), lng = Number(longitude);
  if (!name || !["River","Lake","Pond","Reservoir","Wetland"].includes(type) || !city || !state || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return res.status(400).json({ error: "Complete all fields with valid coordinates." });
  const body = { id: id("WB"), name: name.trim(), type, city: city.trim(), state: state.trim(), latitude: lat, longitude: lng, description: description || "", createdAt: new Date().toISOString() };
  db.waterBodies.push(body); saveDB(); res.status(201).json(body);
});
app.get("/api/admin/users", auth, admin, (_req, res) => res.json(db.users.map(safeUser)));
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(ROOT, "public")));
app.get("*", (_req, res) => res.sendFile(path.join(ROOT, "public", "index.html")));
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller." : err.message });
  res.status(400).json({ error: err.message || "Request failed." });
});

app.listen(PORT, () => console.log(`Freshwater platform running at http://localhost:${PORT}`));
