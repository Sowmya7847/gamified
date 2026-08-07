require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Store io instance in app
app.set('io', io);

// View engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.locals.basedir = path.join(__dirname, 'views');

// Global Middlewares
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(process.env.SESSION_SECRET || 'fallback_secret'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true
  }
}));
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiters
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Increased for dev/testing
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting
app.use(globalLimiter);
app.use('/auth', authLimiter);

// Routes
const indexRoutes = require('./routes/index');
app.use('/', indexRoutes);

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);
    
    // Join room based on user ID
    socket.on('join', (userId) => {
        if (userId) {
            socket.join(userId);
            console.log(`User ${userId} joined their room.`);
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// 404 handler
app.use((req, res, next) => {
    res.status(404).render('404', { title: 'Page Not Found', error: '404 - Page Not Found' });
});

// Global error handler
app.use((err, req, res, next) => {
    if (err.message && err.message.includes('Failed to lookup view')) {
        console.error(`[VIEW ERROR] Missing template for ${req.originalUrl}: ${err.message}`);
    } else {
        console.error(err.stack);
    }
    const status = err.status || 500;
    try {
        res.status(status).render('500', { 
            title: 'Server Error', 
            error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message
        });
    } catch (renderErr) {
        res.status(status).send(`Server Error: ${err.message}`);
    }
});

// Firebase stream error handling (wsarecv/UNAVAILABLE)
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    if (reason && reason.code) {
        if (reason.code === 'UNAVAILABLE' || reason.code === 'ECONNRESET' || (reason.message && reason.message.includes('wsarecv'))) {
            console.log('Caught Firebase stream/network error, preventing crash.');
            return;
        }
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});

module.exports = { app, server };
