const express = require('express');
const router = express.Router();
const connectToDatabase = require('../models/db');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const logger = require('../logger');

const JWT_SECRET = process.env.JWT_SECRET || 'jwtsecret';

router.post('/register', [
    body('name').custom((value, { req }) => {
        const displayName = value || (req.body && req.body.firstName);
        if (typeof displayName !== 'string' || displayName.trim() === '') {
            throw new Error('Name is required');
        }
        return true;
    }),
    body('email', 'Enter a valid email').isEmail(),
    body('password', 'Password must be at least 6 characters').isString().isLength({ min: 6 }),
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
    }

    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const email = req.body.email.trim();
        const firstName = (req.body.firstName || req.body.name).trim();

        const existingUser = await collection.findOne({ email });
        if (existingUser) {
            logger.warn({ email }, 'Registration attempted for existing user');
            return res.status(400).json({ error: 'User already exists' });
        }

        const salt = await bcryptjs.genSalt(10);
        const hash = await bcryptjs.hash(req.body.password, salt);

        const userDoc = {
            email,
            firstName,
            password: hash,
        };
        if (typeof req.body.lastName === 'string' && req.body.lastName.trim() !== '') {
            userDoc.lastName = req.body.lastName.trim();
        }

        const newUser = await collection.insertOne(userDoc);

        const payload = {
            user: {
                id: newUser.insertedId.toString(),
            },
        };
        const authtoken = jwt.sign(payload, JWT_SECRET);
        logger.info({ email }, 'User registered successfully');
        return res.status(200).json({ authtoken, email });
    } catch (e) {
        logger.error({ err: e }, 'Error during user registration');
        return res.status(500).json({ error: 'Internal server error' });
    }
});

router.post('/login', [
    body('email', 'Enter a valid email').isString().notEmpty(),
    body('password', 'Password is required').isString().notEmpty(),
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
    }

    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const email = req.body.email.trim();
        const theUser = await collection.findOne({ email });
        if (!theUser) {
            logger.warn({ email }, 'Login failed: user not found');
            return res.status(404).json({ error: 'User not found' });
        }

        if (typeof theUser.password !== 'string' || !theUser.password) {
            logger.error({ email }, 'Login failed: user record missing password hash');
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const passwordMatch = await bcryptjs.compare(req.body.password, theUser.password);
        if (!passwordMatch) {
            logger.warn({ email }, 'Login failed: invalid credentials');
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const payload = {
            user: {
                id: theUser._id.toString(),
            },
        };
        const authtoken = jwt.sign(payload, JWT_SECRET);
        logger.info({ email }, 'User logged in successfully');
        return res.status(200).json({
            authtoken,
            userName: theUser.firstName || theUser.name || '',
            userEmail: theUser.email,
        });
    } catch (e) {
        logger.error({ err: e }, 'Error during user login');
        return res.status(500).json({ error: 'Internal server error' });
    }
});

router.put('/update', async (req, res) => {
    try {
        const db = await connectToDatabase();
        const collection = db.collection("users");
        const email = (req.headers && req.headers.email) || (req.body && req.body.email);
        if (typeof email !== 'string' || email.trim() === '') {
            return res.status(400).json({ error: 'Email is required' });
        }

        const currentUser = await collection.findOne({ email: email.trim() });
        if (!currentUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        const updatedName = req.body && typeof req.body.name === 'string' && req.body.name.trim() !== ''
            ? req.body.name.trim()
            : (currentUser.firstName || currentUser.name);

        const updatedUser = await collection.findOneAndUpdate(
            { email: currentUser.email },
            { $set: { firstName: updatedName, name: updatedName } },
            { returnDocument: 'after', projection: { password: 0 } }
        );

        return res.status(200).json(updatedUser);
    } catch (e) {
        logger.error({ err: e }, 'Error during user update');
        return res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
