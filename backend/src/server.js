const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const initDb = require('./db/init');
const healthRoutes = require('./routes/health');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/health', healthRoutes);
app.use('/api/v1', apiRoutes);

// Start Server
const startServer = async () => {
    try {
        // Wait for DB to be ready is handled by Docker depends_on in prod,
        // but initDb creates tables.
        // We might want to retry initDb if DB isn't ready immediately in dev
        // For now, simpler approach.
        await initDb();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
};

startServer();
