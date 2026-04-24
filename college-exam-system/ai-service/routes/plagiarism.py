"""
Plagiarism Detection Route
Uses TF-IDF and cosine similarity to detect plagiarism in descriptive answers
"""

from flask import Blueprint, request, jsonify
from services.plagiarism_detector import detect_plagiarism
from utils.pdf_extractor import extract_text_from_pdf

plagiarism_bp = Blueprint('plagiarism', __name__)

@plagiarism_bp.route('/plagiarism/check', methods=['POST'])
def check_plagiarism():
    """
    Check for plagiarism in submitted answer sheets
    
    Input JSON:
    {
        "exam_id": int,
        "file_paths": [
            {"student_id": int, "file_path": str},
            ...
        ]
    }
    
    Output JSON:
    {
        "exam_id": int,
        "total_submissions": int,
        "suspicious_pairs": [
            {
                "student1_id": int,
                "student2_id": int,
                "similarity_score": float,
                "flagged_sections": [...]
            },
            ...
        ],
        "high_risk_count": int,
        "medium_risk_count": int
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'status': 'error',
                'message': 'No JSON data provided',
                'code': 400
            }), 400
        
        exam_id = data.get('exam_id')
        file_paths = data.get('file_paths', [])
        
        if not exam_id or not file_paths:
            return jsonify({
                'status': 'error',
                'message': 'exam_id and file_paths are required',
                'code': 400
            }), 400
        
        submissions = []
        for item in file_paths:
            student_id = item.get('student_id')
            file_path = item.get('file_path')
            
            if file_path.endswith('.pdf'):
                text = extract_text_from_pdf(file_path)
            else:
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    text = f.read()
            
            submissions.append({
                'student_id': student_id,
                'text': text
            })
        
        result = detect_plagiarism(submissions, threshold=70)
        
        return jsonify({
            'status': 'success',
            'data': {
                'exam_id': exam_id,
                'total_submissions': len(submissions),
                'suspicious_pairs': result['suspicious_pairs'],
                'high_risk_count': result['high_risk_count'],
                'medium_risk_count': result['medium_risk_count'],
                'all_pairs_analyzed': result['total_pairs']
            },
            'message': 'Plagiarism check completed',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500


@plagiarism_bp.route('/plagiarism/text-check', methods=['POST'])
def check_text_plagiarism():
    """
    Check plagiarism from raw text submissions (no PDF)
    
    Input JSON:
    {
        "exam_id": int,
        "submissions": [
            {"student_id": int, "text": str},
            ...
        ],
        "threshold": float (optional, default 70)
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'status': 'error',
                'message': 'No JSON data provided',
                'code': 400
            }), 400
        
        exam_id = data.get('exam_id')
        submissions = data.get('submissions', [])
        threshold = data.get('threshold', 70)
        
        if not exam_id or not submissions:
            return jsonify({
                'status': 'error',
                'message': 'exam_id and submissions are required',
                'code': 400
            }), 400
        
        result = detect_plagiarism(submissions, threshold)
        
        return jsonify({
            'status': 'success',
            'data': {
                'exam_id': exam_id,
                'total_submissions': len(submissions),
                'suspicious_pairs': result['suspicious_pairs'],
                'high_risk_count': result['high_risk_count'],
                'medium_risk_count': result['medium_risk_count']
            },
            'message': 'Text plagiarism check completed',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500
