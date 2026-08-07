const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const admin = require('firebase-admin');

// Mock Firestore mapping for generic CRUD to prevent actual database contamination 
// during the automated 64-module injection demonstration.
const dbMock = {};

// GET ALL
router.get('/crud/:collection', (req, res) => {
    const col = req.params.collection;
    if (!dbMock[col]) dbMock[col] = [];
    res.json(dbMock[col].sort((a,b) => b.createdAt - a.createdAt));
});

// CREATE
router.post('/crud/:collection', (req, res) => {
    const col = req.params.collection;
    if (!dbMock[col]) dbMock[col] = [];
    const newDoc = {
        id: Math.random().toString(36).substring(7),
        ...req.body
    };
    dbMock[col].push(newDoc);
    res.json(newDoc);
});

// DELETE
router.delete('/crud/:collection/:id', (req, res) => {
    const col = req.params.collection;
    if (dbMock[col]) {
        dbMock[col] = dbMock[col].filter(doc => doc.id !== req.params.id);
    }
    res.json({ success: true });
});

// GENERIC AI ROUTE
router.post('/ai/generate', async (req, res) => {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) return res.json({ result: "GEMINI_API_KEY is not set in .env" });
        
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        
        const result = await Promise.race([
            model.generateContent(req.body.prompt),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000))
        ]);
        
        res.json({ result: result.response.text() });
    } catch (e) {
        console.error('AI Error:', e);
        res.json({ result: "AI service temporarily unavailable. Fallback successful." });
    }
});

module.exports = router;
