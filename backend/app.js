const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const cfg = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
if (cfg.IS_PROD) app.set('trust proxy', 1); // needed behind Nginx/Render/etc. so rate limits see the real IP

// Security headers. Bootstrap, Font Awesome and Chart.js are loaded from these CDNs.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': ["'self'", 'https://cdn.jsdelivr.net'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com'],
      'font-src': ["'self'", 'https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net', 'data:'],
      'img-src': ["'self'", 'data:'],
      'connect-src': ["'self'"],
      'upgrade-insecure-requests': cfg.IS_PROD ? [] : null,
    },
  },
}));
app.use(cors({ origin: cfg.CORS_ORIGIN.length ? cfg.CORS_ORIGIN : false }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down.' } }));
app.use('/api', require('./routes'));
app.use('/api', notFound);

// Frontend (static files)
const frontend = path.join(__dirname, '../frontend');
app.use(express.static(frontend));
app.get('/', (req, res) => res.redirect('/pages/index.html'));

app.use(errorHandler);
module.exports = app;
