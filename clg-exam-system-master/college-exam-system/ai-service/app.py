"""
College Examination System - AI/ML Service
Flask microservice for grading, plagiarism detection, and analytics
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import os

from routes.grading import grading_bp
from routes.plagiarism import plagiarism_bp
from routes.analytics import analytics_bp
from routes.department import department_bp

app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://127.0.0.1:3000"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

app.register_blueprint(grading_bp, url_prefix='/api')
app.register_blueprint(plagiarism_bp, url_prefix='/api')
app.register_blueprint(analytics_bp, url_prefix='/api')
app.register_blueprint(department_bp, url_prefix='/api')

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'AI/ML Service',
        'version': '1.0.0'
    })

@app.route('/', methods=['GET'])
def index():
    return jsonify({
        'service': 'College Exam AI Service',
        'endpoints': {
            'grading': '/api/grade/mcq',
            'plagiarism': '/api/plagiarism/check',
            'student_analytics': '/api/analytics/student',
            'department_analytics': '/api/analytics/department'
        }
    })

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'status': 'error',
        'message': 'Endpoint not found',
        'code': 404
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'status': 'error',
        'message': 'Internal server error',
        'code': 500
    }), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
