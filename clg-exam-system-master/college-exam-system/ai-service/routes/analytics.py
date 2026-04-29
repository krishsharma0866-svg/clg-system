"""
Student Performance Analytics Route
Calculates CGPA trends, subject performance, and at-risk prediction
"""

from flask import Blueprint, request, jsonify
from services.performance_analyzer import (
    analyze_student_performance,
    calculate_cgpa_trend,
    get_subject_radar_data
)
from services.risk_predictor import predict_failure_risk

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/analytics/student', methods=['POST'])
def student_analytics():
    """
    Get comprehensive student performance analytics
    
    Input JSON:
    {
        "student_id": int,
        "student_data": {
            "enrollment_no": str,
            "name": str,
            "branch": str,
            "semester": int,
            "current_cgpa": float,
            "backlog_count": int
        },
        "results": [
            {
                "exam_id": int,
                "exam_date": str,
                "subject_code": str,
                "subject_name": str,
                "semester": int,
                "marks_obtained": float,
                "total_marks": float,
                "percentage": float,
                "grade": str
            },
            ...
        ]
    }
    
    Output JSON:
    {
        "student_id": int,
        "performance_summary": {...},
        "cgpa_trend": [...],
        "subject_radar": {...},
        "class_rank": int,
        "percentile": float,
        "at_risk_prediction": {...}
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
        
        student_id = data.get('student_id')
        student_data = data.get('student_data', {})
        results = data.get('results', [])
        
        if not student_id:
            return jsonify({
                'status': 'error',
                'message': 'student_id is required',
                'code': 400
            }), 400
        
        performance = analyze_student_performance(student_data, results)
        cgpa_trend = calculate_cgpa_trend(results)
        subject_radar = get_subject_radar_data(results)
        at_risk = predict_failure_risk(student_data, results)
        
        return jsonify({
            'status': 'success',
            'data': {
                'student_id': student_id,
                'performance_summary': performance,
                'cgpa_trend': cgpa_trend,
                'subject_radar': subject_radar,
                'at_risk_prediction': at_risk,
                'strong_topics': performance.get('strong_topics', []),
                'weak_topics': performance.get('weak_topics', [])
            },
            'message': 'Student analytics generated successfully',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500


@analytics_bp.route('/analytics/student/summary', methods=['POST'])
def student_summary():
    """
    Get quick student performance summary
    """
    try:
        data = request.get_json()
        student_data = data.get('student_data', {})
        results = data.get('results', [])
        
        total_exams = len(results)
        if total_exams == 0:
            return jsonify({
                'status': 'success',
                'data': {
                    'total_exams': 0,
                    'average_percentage': 0,
                    'pass_rate': 0,
                    'current_cgpa': student_data.get('current_cgpa', 0)
                },
                'code': 200
            })
        
        total_percentage = sum(r.get('percentage', 0) for r in results)
        avg_percentage = total_percentage / total_exams
        
        passed = sum(1 for r in results if r.get('percentage', 0) >= 40)
        pass_rate = (passed / total_exams) * 100
        
        return jsonify({
            'status': 'success',
            'data': {
                'total_exams': total_exams,
                'average_percentage': round(avg_percentage, 2),
                'pass_rate': round(pass_rate, 2),
                'current_cgpa': student_data.get('current_cgpa', 0)
            },
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500
