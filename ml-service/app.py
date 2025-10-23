from flask import Flask,request,jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

def simulate_sentiment_topic_analysis(text):
    lower_text = text.lower()
    sentiment = 'Neutral'
    topic = 'General'

    if any(word in lower_text for word in ['happy','great','excellent','love']):
        sentiment = 'Positive'
    elif any(word in lower_text for word in ['slow','terrible','hate','bad','awful','frustrating']):
        sentiment = 'Negative'

    if any(word in lower_text for word in ['staff','service','waiter','support']):
        topic = 'Customer Service' 
    
    elif any(word in lower_text for word in ['food','product','quality','durable']):
        topic = 'Product Quality'
    elif any(word in lower_text for word in ['price','cost','expensive','cheap']):
        topic = 'Pricing'

    import time
    time.sleep(0.5)

    return sentiment, topic # Returns correct variables

@app.route('/api/ml/predict_sentiment',methods=['POST'])
def predict():
    if not request.is_json:
        return jsonify({"error":"Invalid input, JSON expected"}),400
    
    data = request.get_json()
    text = data.get('text')

    if not text:
        return jsonify({"error":"'text' field is required"}),400
    
    sentiment,topic = simulate_sentiment_topic_analysis(text)

    return jsonify({
        "sentiment":sentiment,
        "topic":topic
    })

if __name__ == '__main__':
    app.run(debug=True,port=5001)

