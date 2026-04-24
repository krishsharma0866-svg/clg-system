"""
MCQ Auto-Grading Route
Compares student answers with answer key and calculates marks
"""

from flask import Blueprint, request, jsonify
from services.mcq_grader import grade_exam, calculate_negative_marks

grading_bp = Blueprint('grading', __name__)

@grading_bp.route('/grade/mcq', methods=['POST'])
def grade_mcq():
    """
    Grade MCQ exam
    
    Input JSON:
    {
        "attempt_id": int,
        "exam_id": int,
        "answers": [
            {"question_id": int, "selected_option": str, "time_spent": int},
            ...
        ],
        "answer_key": [
            {"question_id": int, "correct_answer": str, "marks": float},
            ...
        ],
        "negative_marking": float (optional, default 0.25)
    }
    
    Output JSON:
    {
        "total_marks": float,
        "marks_obtained": float,
        "correct_count": int,
        "wrong_count": int,
        "unattempted_count": int,
        "accuracy_percentage": float,
        "pass_fail": str,
        "grade_letter": str,
        "grade_points": float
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
        
        attempt_id = data.get('attempt_id')
        exam_id = data.get('exam_id')
        answers = data.get('answers', [])
        answer_key = data.get('answer_key', [])
        negative_marking = data.get('negative_marking', 0.25)
        
        if not attempt_id or not exam_id:
            return jsonify({
                'status': 'error',
                'message': 'attempt_id and exam_id are required',
                'code': 400
            }), 400
        
        result = grade_exam(answers, answer_key, negative_marking)
        
        return jsonify({
            'status': 'success',
            'data': {
                'attempt_id': attempt_id,
                'exam_id': exam_id,
                **result
            },
            'message': 'Grading completed successfully',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500


@grading_bp.route('/grade/bulk', methods=['POST'])
def grade_bulk():
    """
    Bulk grade multiple exam attempts
    
    Input JSON:
    {
        "exam_id": int,
        "attempts": [
            {
                "attempt_id": int,
                "student_id": int,
                "answers": [...]
            },
            ...
        ],
        "answer_key": [...],
        "negative_marking": float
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
        attempts = data.get('attempts', [])
        answer_key = data.get('answer_key', [])
        negative_marking = data.get('negative_marking', 0.25)
        
        results = []
        for attempt in attempts:
            result = grade_exam(attempt['answers'], answer_key, negative_marking)
            results.append({
                'attempt_id': attempt['attempt_id'],
                'student_id': attempt['student_id'],
                **result
            })
        
        return jsonify({
            'status': 'success',
            'data': results,
            'message': f'Bulk grading completed for {len(results)} attempts',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500
