
const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const router = express.Router();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

router.post('/ask', async (req, res) => {
    try {
        const { question } = req.body;

        if (!question || !question.trim()) {
            return res.status(400).json({
                error: 'Please enter a question'
            });
        }

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `You are NutriCare AI, a child nutrition assistant.
Give simple, safe and helpful general nutrition information.
Do not diagnose medical conditions.

User question: ${question}`
        });

        res.json({
            answer: response.text
        });

    } catch (error) {
        console.error('Gemini error:', error);

        res.status(500).json({
            error: 'AI service failed. Please try again.'
        });
    }
});

module.exports = router;
