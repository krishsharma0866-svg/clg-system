"""
Department Analytics Route
Class performance, pass percentages, grade distribution
"""

from flask import Blueprint, request, jsonify
from services.performance_analyzer import (
    get_class_performance,
    get_grade_distribution,
    get_subject_difficulty_index
)

department_bp = Blueprint('department', __name__)

@department_bp.route('/analytics/department', methods=['POST'])
def department_analytics():
    """
    Get department-wide analytics
    
    Input JSON:
    {
        "dept_id": int,
        "semester": int,
        "department_name": str,
        "total_students": int,
        "average_cgpa": float,
        "total_backlogs": int,
        "results": [
            {
                "student_id": int,
                "subject_code": str,
                "subject_name": str,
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
        "department_name": str,
        "total_students": int,
        "class_average_per_subject": [...],
        "pass_percentage": float,
        "grade_distribution": {...},
        "top_10_performers": [...],
        "bottom_10_performers": [...],
        "subject_difficulty_index": [...]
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
        
        dept_id = data.get('dept_id')
        semester = data.get('semester')
        results = data.get('results', [])
        
        if not dept_id:
            return jsonify({
                'status': 'error',
                'message': 'dept_id is required',
                'code': 400
            }), 400
        
        class_perf = get_class_performance(results)
        grade_dist = get_grade_distribution(results)
        difficulty = get_subject_difficulty_index(results)
        
        sorted_results = sorted(results, key=lambda x: x.get('percentage', 0), reverse=True)
        top_10 = sorted_results[:10]
        bottom_10 = sorted_results[-10:] if len(sorted_results) > 10 else sorted_results
        
        all_percentages = [r.get('percentage', 0) for r in results]
        avg_percentage = sum(all_percentages) / len(all_percentages) if all_percentages else 0
        
        passed = sum(1 for p in all_percentages if p >= 40)
        pass_percentage = (passed / len(all_percentages) * 100) if all_percentages else 0
        
        return jsonify({
            'status': 'success',
            'data': {
                'dept_id': dept_id,
                'semester': semester,
                'department_name': data.get('department_name', 'Unknown'),
                'total_students': data.get('total_students', 0),
                'average_cgpa': data.get('average_cgpa', 0),
                'class_average_percentage': round(avg_percentage, 2),
                'pass_percentage': round(pass_percentage, 2),
                'class_average_per_subject': class_perf,
                'grade_distribution': grade_dist,
                'subject_difficulty_index': difficulty,
                'top_10_performers': top_10,
                'bottom_10_performers': bottom_10
            },
            'message': 'Department analytics generated successfully',
            'code': 200
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e),
            'code': 500
        }), 500


@department_bp.route('/analytics/exam/<int:exam_id>', methods=['GET'])
def exam_analytics(exam_id):
    """
    Get analytics for a specific exam (from stored analytics)
    
    Note: This would typically fetch from database via PHP API
    This is a placeholder for exam-specific analytics
    """
    return jsonify({
        'status': 'success',
        'data': {
            'exam_id': exam_id,
            'message': 'Use PHP analytics endpoint for exam-specific data'
        },
        'code': 200
    })
