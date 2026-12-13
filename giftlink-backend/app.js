/*jshint esversion: 8 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./logger');

const connectToDatabase = require('./models/db');
const { loadData } = require("./util/import-mongo/index");

const app = express();
app.use("*", cors());
const port = 3060;

// Connect to MongoDB; we just do this one time
connectToDatabase().then(() => {
    logger.info('Connected to DB');
})
    .catch((e) => logger.error({ err: e }, 'Failed to connect to DB'));

app.use(pinoHttp({ logger }));
app.use(express.json());

// Route files
const authRoutes = require('./routes/authRoutes');
const giftroutes = require('./routes/giftRoutes');
const searchRoutes = require('./routes/searchRoutes');

// Use Routes
app.get("/", (req, res) => {
    res.send("Inside the server");
});

app.use('/api/auth', authRoutes);
app.use('/api/gifts', giftroutes);
app.use('/api/search', searchRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
    logger.error({ err }, 'Unhandled error');
    if (res.headersSent) {
        return next(err);
    }
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    res.status(err.status || 500).json({ error: 'Internal Server Error' });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
