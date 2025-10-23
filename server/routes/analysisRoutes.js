const express = require('express');
const router = express.Router();
const axios = require('axios');
const Analysis = require('../models/Analysis');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001/api/ml/predict_sentiment';

router.post('/analyze', async (req, res) => {
    const { text, userId } = req.body;

    if (!text || !userId) {
        return res.status(400).json({ error: 'Text and User ID are required.' });
    }

    try {
        const mlResponse = await axios.post(ML_SERVICE_URL, { text });
        const { sentiment, topic } = mlResponse.data;

        const newAnalysis = new Analysis({
            text,
            sentiment,
            topic,
            userId,
        });

        const savedAnalysis = await newAnalysis.save();
        res.json(savedAnalysis);
    } catch (error) {
        console.error('Error during analysis or save:', error.message);

        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({ error: 'ML Service is currently unavailable. Please check the Python server.' });
        }

        return res.status(500).json({ error: 'Internal server error occurred.' });
    }
});

router.get('/history/:userId', async (req, res) => {
    try {
        const analyses = await Analysis.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        res.json(analyses);
    } catch (error) {
        console.error('Error fetching history:', error.message);
        res.status(500).json({ error: 'Internal server error occurred while fetching history.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await Analysis.findByIdAndDelete(req.params.id);
        res.json({ message: 'Analysis deleted successfully' });
    } catch (error) {
        console.error('Error deleting analysis:', error.message);
        res.status(500).json({ error: 'Internal server error occurred during deletion.' });
    }
});

module.exports = router;
