import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import axios from 'axios'; 
import { Smile, Frown, RefreshCw, Trash2 } from 'lucide-react'; 
import * as faceapi from '@vladmandic/face-api';
import * as tf from '@tensorflow/tfjs';

// API Base URL for Express Backend
const API_BASE_URL = 'http://localhost:5000/api/analysis'; 

// ===================== SentimentDistributionChart (Analytics Component) =====================
const SentimentDistributionChart = ({ history }) => {
    const { counts, topics, total } = useMemo(() => {
        const counts = { Positive: 0, Negative: 0, Neutral: 0 };
        const topicCounts = {};

        history.forEach(item => {
            if (counts[item.sentiment] !== undefined) counts[item.sentiment]++;
            topicCounts[item.topic] = (topicCounts[item.topic] || 0) + 1;
        });

        const total = counts.Positive + counts.Negative + counts.Neutral;
        const topics = Object.entries(topicCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .map(([topic, count]) => ({ topic, count }));

        return { counts, topics, total };
    }, [history]);

    if (total === 0) return null;

    return (
        <Card className="shadow-lg mb-4 border-info">
            <Card.Header as="h5" className="bg-info text-white">
                Analytics Dashboard (Total: {total} Analyses)
            </Card.Header>
            <Card.Body>
                <Row>
                    <Col md={6}>
                        <h6 className="fw-bold text-info">Sentiment Breakdown</h6>
                        <div className="d-flex mb-2" style={{ height: '20px' }}>
                            <div className="progress-bar bg-success" style={{ width: `${(counts.Positive / total) * 100}%` }}>
                                {counts.Positive > 0 && `${Math.round((counts.Positive / total) * 100)}%`}
                            </div>
                            <div className="progress-bar bg-danger" style={{ width: `${(counts.Negative / total) * 100}%` }}>
                                {counts.Negative > 0 && `${Math.round((counts.Negative / total) * 100)}%`}
                            </div>
                            <div className="progress-bar bg-warning" style={{ width: `${(counts.Neutral / total) * 100}%` }}>
                                {counts.Neutral > 0 && `${Math.round((counts.Neutral / total) * 100)}%`}
                            </div>
                        </div>
                        <div className="mt-2 small">
                            <span className="me-3 text-success fw-bold">Positive: {counts.Positive}</span>
                            <span className="me-3 text-danger fw-bold">Negative: {counts.Negative}</span>
                            <span className="me-3 text-warning fw-bold">Neutral: {counts.Neutral}</span>
                        </div>
                    </Col>
                    <Col md={6}>
                        <h6 className="fw-bold text-info">Top 3 Focus Topics</h6>
                        <ul className="list-group list-group-flush">
                            {topics.map((item, index) => (
                                <li key={item.topic} className="list-group-item d-flex justify-content-between align-items-center">
                                    {index + 1}. {item.topic}
                                    <span className="badge bg-secondary rounded-pill">{item.count}</span>
                                </li>
                            ))}
                        </ul>
                    </Col>
                </Row>
            </Card.Body>
        </Card>
    );
};

// ===================== Main Analyzer Component =====================
const Analyzer = () => {
    const [inputText, setInputText] = useState('');
    const [textAnalysis, setTextAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [analysisHistory, setAnalysisHistory] = useState([]);
    const [facialAnalysis, setFacialAnalysis] = useState('Neutral');
    const [webcamStatus, setWebcamStatus] = useState('Awaiting Model Load');
    
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const detectionInterval = useRef(null);
    const userId = 'dev-user-mock-123'; 

    // 🚨 FIX 1: Stabilize the input handler using useCallback 
    const handleInputChange = useCallback((e) => {
        setInputText(e.target.value);
    }, []);

    // --- Core FEA Functions ---
    const loadModels = async () => {
        try {
            setWebcamStatus('Loading AI Models...');
            const MODEL_URL = '/models'; 
            await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
            await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
            setWebcamStatus('Models Loaded. Requesting Camera...');
            return true;
        } catch (error) {
            console.error("Error loading Face-API models:", error);
            setWebcamStatus('Model Loading Failed ❌');
            return false;
        }
    };

    const detectFaces = useCallback(async () => {
        if (!videoRef.current || videoRef.current.readyState !== 4) return;
        
        const detections = await faceapi.detectSingleFace(
            videoRef.current, 
            new faceapi.TinyFaceDetectorOptions()
        ).withFaceExpressions();

        if (detections && detections.expressions) {
            setWebcamStatus('Analyzing...');
            const expressions = detections.expressions;
            const bestExpression = Object.keys(expressions).reduce((a, b) => 
                expressions[a] > expressions[b] ? a : b
            );
            const mappedExpression = bestExpression.charAt(0).toUpperCase() + bestExpression.slice(1);
            setFacialAnalysis(mappedExpression);
        } else {
            setWebcamStatus('Ready. No face detected.');
            setFacialAnalysis('Neutral'); 
        }
    }, []);

    // --- History and CRUD Operations ---
    const fetchHistory = async (id) => {
        if (!id) return;
        try {
            const response = await axios.get(`${API_BASE_URL}/history/${id}`);
            setAnalysisHistory(response.data);
        } catch (err) {
            console.error('History Fetch Error:', err);
        }
    };

    const handleDelete = async (id) => {
        if (!userId || !window.confirm("Are you sure you want to delete this analysis?")) return;
        try {
            await axios.delete(`${API_BASE_URL}/${id}`);
            fetchHistory(userId);
        } catch (e) {
            console.error("Error deleting document: ", e);
            alert("Failed to delete analysis.");
        }
    };

    // --- Text Analysis Handler ---
    const handleAnalyzeText = async () => {
        if (!inputText.trim()) {
            setError('Please enter some text to analyze.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await axios.post(`${API_BASE_URL}/analyze`, {
                text: inputText,
                userId: userId
            });

            setTextAnalysis(response.data);
            setInputText('');
            fetchHistory(userId);
        } catch (err) {
            console.error('Analysis Error:', err);
            const errMsg = err.response?.data?.error || 'Could not reach the server or ML service.';
            setError(errMsg);
        } finally {
            setLoading(false);
        }
    };
    
    // --- Initial Load Effects ---
    useEffect(() => {
        if (userId) fetchHistory(userId);
    }, [userId]);

    useEffect(() => {
        let isCancelled = false;
        
        // 1. Load Models
        loadModels().then(isLoaded => {
            if (!isLoaded || isCancelled) return;
            
            // 2. Request Camera
            navigator.mediaDevices.getUserMedia({ video: true })
                .then(stream => {
                    if (isCancelled) {
                        stream.getTracks().forEach(track => track.stop());
                        return;
                    }
                    streamRef.current = stream;
                    videoRef.current.srcObject = stream;
                    
                    // 3. Start Detection Safely (The Final Fix for Reliable Detection)
                    videoRef.current.onloadedmetadata = () => {
                        videoRef.current.play();
                        
                        // Use a timeout to ensure frames are stable before detection starts
                        setTimeout(() => {
                            detectionInterval.current = setInterval(detectFaces, 300);
                        }, 1000); 
                    };
                })
                .catch(err => {
                    console.error("Webcam Error: ", err);
                    setWebcamStatus('Permission Denied 🚫');
                });
        });

        // Cleanup: Stop streams and clear intervals when component unmounts
        return () => {
            isCancelled = true;
            if (detectionInterval.current) clearInterval(detectionInterval.current);
            if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
            tf.dispose(); 
        };
    }, [detectFaces]);

    // --- Helper for UI Icons ---
    const getSentimentIcon = (sentiment) => {
        switch (sentiment) {
            case 'Positive': return <Smile color="green" size={20} />;
            case 'Negative': return <Frown color="red" size={20} />;
            default: return <RefreshCw color="gray" size={20} />;
        }
    };
    
    // --- UI Component Blocks (using React Bootstrap) ---
    const TextAnalyzerCard = () => (
        <Card className="shadow-lg h-100 border-primary">
            <Card.Header as="h5" className="bg-primary text-white">1. Text Sentiment Analysis (NLP)</Card.Header>
            <Card.Body>
                {/* 🚨 FIX 2: Wrap input elements in a Form component with onSubmit to stabilize input */}
                <Form onSubmit={(e) => {
                    e.preventDefault(); // Prevents page reload/focus loss
                    handleAnalyzeText();
                }}>
                    <Form.Group className="mb-3">
                        <Form.Control as="textarea" rows={5} placeholder="Enter text here for sentiment and topic analysis..."
                            value={inputText} 
                            // 🚨 FIX 3: Use the memoized handler
                            onChange={handleInputChange} 
                            disabled={loading} />
                    </Form.Group>
                    <Button type="submit" variant="primary" className="w-100" disabled={loading || !inputText.trim()}>
                        {loading ? <Spinner as="span" size="sm" animation="border" role="status" className="me-2" /> : 'Analyze Text and Save Result'}
                    </Button>
                </Form>
                {/* End Form */}
                
                {error && <Alert variant="danger" className="mt-3">{error}</Alert>}
                {textAnalysis && (
                    <Alert variant="success" className="mt-3 d-flex justify-content-between align-items-center">
                        <div>
                            <p className="mb-1 fw-bold fs-5">Result: {textAnalysis.sentiment}</p>
                            <p className="mb-0 text-muted">Topic: {textAnalysis.topic}</p>
                        </div>
                        {getSentimentIcon(textAnalysis.sentiment)}
                    </Alert>
                )}
            </Card.Body>
        </Card>
    );

    const FacialAnalyzerCard = () => (
        <Card className="shadow-lg h-100 border-success">
            <Card.Header as="h5" className="bg-success text-white">2. Facial Expression Analysis (FEA)</Card.Header>
            <Card.Body className="d-flex flex-column">
                <Alert variant={webcamStatus.includes('Denied') ? 'danger' : webcamStatus.includes('Loaded') || webcamStatus.includes('Analyzing') ? 'success' : 'info'} className="text-center">
                    {webcamStatus}
                </Alert>
                <div className="ratio ratio-4x3 bg-dark rounded overflow-hidden mb-3">
                    <video ref={videoRef} autoPlay muted playsInline className="w-100 h-100" style={{ transform: 'scaleX(-1)' }} />
                </div>
                <div className="text-center mt-auto">
                    <p className="mb-0 text-muted">Current Facial Emotion:</p>
                    <p className="fw-bold fs-2 text-info">{facialAnalysis}</p>
                </div>
            </Card.Body>
        </Card>
    );
    
    const HistoryCard = () => (
        <Card className="shadow-lg mt-4 border-secondary">
            <Card.Header as="h5" className="bg-secondary text-white">Analysis History ({analysisHistory.length})</Card.Header>
            <Card.Body style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {analysisHistory.length === 0 ? (
                    <Alert variant="warning" className="text-center">No analysis history found.</Alert>
                ) : (
                    analysisHistory.map((item) => (
                        <Alert 
                            key={item._id} 
                            variant={item.sentiment === 'Positive' ? 'light' : item.sentiment === 'Negative' ? 'danger' : 'warning'} 
                            className="d-flex justify-content-between align-items-center mb-2 p-2"
                        >
                            <div className='flex-grow-1'>
                                <p className="mb-1">"{item.text.substring(0, 70)}..."</p>
                                <small className="text-muted">{item.sentiment} | Topic: {item.topic}</small>
                            </div>
                            <Button variant="danger" size="sm" className="ms-3" onClick={() => handleDelete(item._id)}>
                                <Trash2 size={16} />
                            </Button>
                        </Alert>
                    ))
                )}
            </Card.Body>
        </Card>
    );

    // --- Final Render ---
    return (
        <Container fluid className="py-4">
            <h1 className="text-center mb-4 text-primary fw-bolder">Multimodal Sentiment Analyzer</h1>
            
            <SentimentDistributionChart history={analysisHistory} /> 
            
            <Row className="mb-4">
                <Col lg={8}><TextAnalyzerCard /></Col>
                <Col lg={4}><FacialAnalyzerCard /></Col>
            </Row>
            
            <Row><Col lg={12}><HistoryCard /></Col></Row>
        </Container>
    );
};

export default Analyzer;