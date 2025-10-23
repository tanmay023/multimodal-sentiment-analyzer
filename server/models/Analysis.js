const mongoose = require('mongoose');

const AnalysisSchema = new mongoose.Schema({
    text:{
        type: String,
        required: true,
        trim: true,
    },
    sentiment:{
        type: String,
        required: true,
    },
    topic:{
        type: String,
        required: true,
    },
    userId:{
        type: String,
        required: true,
    },
    userId:{
        type: String,
        required: true,
    },
    createdAt:{
        type: Date,
        default: Date.now,
    }
});

module.exports = mongoose.model('Analysis',AnalysisSchema);