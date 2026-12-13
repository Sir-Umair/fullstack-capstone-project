const express = require('express');
const router = express.Router();
const connectToDatabase = require('../models/db');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'jwtsecret';

router.post('/register', [
    body('name', 'Name is required').notEmpty(),
    body('email', 'Enter a valid email').isEmail(),
    body('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const existingUser = await collection.findOne({ email: req.body.email });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const salt = await bcryptjs.genSalt(10);
        const hash = await bcryptjs.hash(req.body.password, salt);

        const newUser = await collection.insertOne({
            email: req.body.email,
            firstName: req.body.name,
            password: hash,
        });

        const payload = {
            user: {
                id: newUser.insertedId,
            },
        };
        const authtoken = jwt.sign(payload, JWT_SECRET);
        res.json({ authtoken, email: req.body.email });
    } catch (e) {
        return res.status(500).send('Internal server error');
    }
});

router.post('/login', async (req, res) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const theUser = await collection.findOne({ email: req.body.email });
        if (!theUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        const passwordMatch = await bcryptjs.compare(req.body.password, theUser.password);
        if (!passwordMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const payload = {
            user: {
                id: theUser._id,
            },
        };
        const authtoken = jwt.sign(payload, JWT_SECRET);
        res.json({ authtoken, userName: theUser.firstName, userEmail: theUser.email });
    } catch (e) {
        return res.status(500).send('Internal server error');
    }
});

router.put('/update', async (req, res) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const currentUser = await collection.findOne({ email: req.headers.email || req.body.email });
        if (!currentUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        const updatedUser = await collection.findOneAndUpdate(
            { email: currentUser.email },
            { $set: { name: req.body.name || currentUser.name } },
            { returnDocument: 'after' }
        );

        res.json(updatedUser);
    } catch (e) {
        return res.status(500).send('Internal server error');
    }
});

module.exports = router;
