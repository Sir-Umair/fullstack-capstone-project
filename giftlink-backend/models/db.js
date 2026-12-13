// db.js
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const MongoClient = require('mongodb').MongoClient;

let dbInstance = null;
let connectionPromise = null;
const dbName = "giftdb";

async function connectToDatabase() {
    if (dbInstance) {
        return dbInstance;
    }
    if (connectionPromise) {
        return connectionPromise;
    }

    // MongoDB connection URL with authentication options
    const url = process.env.MONGO_URL;
    if (!url) {
        throw new Error('MONGO_URL environment variable is not set');
    }

    const client = new MongoClient(url);

    connectionPromise = (async () => {
        try {
            // Task 1: Connect to MongoDB
            await client.connect();

            // Task 2: Connect to database giftDB and store in variable dbInstance
            dbInstance = client.db(dbName);

            // Task 3: Return database instance
            return dbInstance;
        } catch (err) {
            connectionPromise = null;
            throw err;
        }
    })();

    return connectionPromise;
}

module.exports = connectToDatabase;
