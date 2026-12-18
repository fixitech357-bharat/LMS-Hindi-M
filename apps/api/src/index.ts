import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Role } from '@xtutiraiseup/shared';

// Attempt DB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://212cs032_db_user:Veera%4070100@cluster0.jc32yxf.mongodb.net/quick-hindi-lms?retryWrites=true&w=majority';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Successfully connected to MongoDB.'))
  .catch(err => console.warn('MongoDB connection skipped/failed. Running with mock fallbacks:', err.message));

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // TODO: configure for production
  }
});

app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

import apiRoutes from './routes';
// Support both local development (with /api/v1) and Vercel serverless (which strips /api prefix)
app.use('/api/v1', apiRoutes);
app.use('/v1', apiRoutes);

// Centralized Error Handling Middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Centralized Error:', err.message || err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'production' ? {} : err
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    method: req.method,
    url: req.url,
    originalUrl: req.originalUrl,
    path: req.path
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', roles: Object.values(Role) });
});

io.on('connection', (socket) => {
  console.log('A user connected');
  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

const PORT = process.env.PORT || 4000;

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;
