import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { aiRouter } from './routes/ai.js';
import { profilesRouter } from './routes/profiles.js';
import { dataRouter } from './routes/data.js';
import { initializeDatabase } from './services/database.js';

// Initialize database
initializeDatabase();

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max
});

// CORS - only allow local development
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['POST', 'GET', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-Profile-ID'],
}));

app.use(express.json({ limit: '50mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Profile routes
app.use('/api/profiles', profilesRouter);

// AI routes with file upload (must be before dataRouter to avoid X-Profile-ID requirement)
app.use('/api/ai', upload.single('pdf'), aiRouter);

// Data routes (require X-Profile-ID header)
app.use('/api', dataRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
