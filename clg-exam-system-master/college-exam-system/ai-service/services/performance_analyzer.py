"""
Student Performance Analyzer
Calculates CGPA trends, subject performance, and class analytics
"""

import numpy as np
from collections import defaultdict

def analyze_student_performance(student_data, results):
    """
    Comprehensive student performance analysis
    
    Args:
        student_data: dict with student info
        results: list of exam results
    
    Returns:
        dict with performance summary
    """
    if not results:
        return {
            'total_exams': 0,
            'average_percentage': 0,
            'pass_rate': 0,
            'strong_topics': [],
            'weak_topics': [],
            'performance_timeline': []
        }
    
    total_exams = len(results)
    total_percentage = sum(r.get('percentage', 0) for r in results)
    avg_percentage = total_percentage / total_exams
    
    passed = sum(1 for r in results if r.get('percentage', 0) >= 40)
    pass_rate = (passed / total_exams) * 100
    
    subject_scores = defaultdict(list)
    for r in results:
        subject_scores[r.get('subject_name', 'Unknown')].append(r.get('percentage', 0))
    
    subject_averages = {
        subject: np.mean(scores) 
        for subject, scores in subject_scores.items()
    }
    
    sorted_subjects = sorted(subject_averages.items(), key=lambda x: x[1], reverse=True)
    strong_topics = [s[0] for s in sorted_subjects[:3] if s[1] >= 60]
    weak_topics = [s[0] for s in sorted_subjects[-3:] if s[1] < 50]
    
    performance_timeline = [
        {
            'date': r.get('exam_date'),
            'subject': r.get('subject_name'),
            'percentage': r.get('percentage', 0)
        }
        for r in sorted(results, key=lambda x: x.get('exam_date', ''))
    ]
    
    return {
        'total_exams': total_exams,
        'average_percentage': round(avg_percentage, 2),
        'pass_rate': round(pass_rate, 2),
        'current_cgpa': student_data.get('current_cgpa', 0),
        'backlog_count': student_data.get('backlog_count', 0),
        'strong_topics': strong_topics,
        'weak_topics': weak_topics,
        'performance_timeline': performance_timeline,
        'subject_averages': {k: round(v, 2) for k, v in subject_averages.items()}
    }


def calculate_cgpa_trend(results):
    """
    Calculate CGPA trend over semesters
    
    Returns list of semester-wise CGPA values
    """
    semester_results = defaultdict(list)
    
    for r in results:
        semester = r.get('semester', 1)
        percentage = r.get('percentage', 0)
        
        grade_points = 0
        if percentage >= 90:
            grade_points = 10
        elif percentage >= 80:
            grade_points = 9
        elif percentage >= 70:
            grade_points = 8
        elif percentage >= 60:
            grade_points = 7
        elif percentage >= 50:
            grade_points = 6
        elif percentage >= 40:
            grade_points = 5
        else:
            grade_points = 0
        
        semester_results[semester].append(grade_points)
    
    cgpa_trend = []
    for semester in sorted(semester_results.keys()):
        grades = semester_results[semester]
        if grades:
            sgpa = np.mean(grades)
            cgpa_trend.append({
                'semester': semester,
                'sgpa': round(sgpa, 2),
                'cgpa': round(sgpa, 2)
            })
    
    return cgpa_trend


def get_subject_radar_data(results):
    """
    Generate radar chart data for subject-wise performance
    
    Returns dict with labels and values for Chart.js radar
    """
    subject_scores = defaultdict(list)
    
    for r in results:
        subject = r.get('subject_code', r.get('subject_name', 'Unknown'))
        percentage = r.get('percentage', 0)
        subject_scores[subject].append(percentage)
    
    subject_averages = {
        subject: np.mean(scores)
        for subject, scores in subject_scores.items()
    }
    
    labels = list(subject_averages.keys())
    values = [round(v, 2) for v in subject_averages.values()]
    
    return {
        'labels': labels,
        'datasets': [{
            'label': 'Subject Scores',
            'data': values,
            'backgroundColor': 'rgba(54, 162, 235, 0.2)',
            'borderColor': 'rgba(54, 162, 235, 1)',
            'pointBackgroundColor': 'rgba(54, 162, 235, 1)'
        }]
    }


def get_class_performance(results):
    """
    Calculate class average per subject
    """
    subject_stats = defaultdict(lambda: {'total': 0, 'count': 0, 'percentages': []})
    
    for r in results:
        subject = r.get('subject_name', 'Unknown')
        percentage = r.get('percentage', 0)
        
        subject_stats[subject]['total'] += percentage
        subject_stats[subject]['count'] += 1
        subject_stats[subject]['percentages'].append(percentage)
    
    class_perf = []
    for subject, stats in subject_stats.items():
        if stats['count'] > 0:
            avg = stats['total'] / stats['count']
            class_perf.append({
                'subject': subject,
                'class_average': round(avg, 2),
                'max_marks': max(stats['percentages']) if stats['percentages'] else 0,
                'min_marks': min(stats['percentages']) if stats['percentages'] else 0,
                'student_count': stats['count']
            })
    
    return sorted(class_perf, key=lambda x: x['class_average'], reverse=True)


def get_grade_distribution(results):
    """
    Calculate grade distribution for results
    """
    distribution = {
        'O': 0,
        'A+': 0,
        'A': 0,
        'B+': 0,
        'B': 0,
        'C': 0,
        'F': 0
    }
    
    for r in results:
        percentage = r.get('percentage', 0)
        
        if percentage >= 90:
            distribution['O'] += 1
        elif percentage >= 80:
            distribution['A+'] += 1
        elif percentage >= 70:
            distribution['A'] += 1
        elif percentage >= 60:
            distribution['B+'] += 1
        elif percentage >= 50:
            distribution['B'] += 1
        elif percentage >= 40:
            distribution['C'] += 1
        else:
            distribution['F'] += 1
    
    return distribution


def get_subject_difficulty_index(results):
    """
    Calculate difficulty index for each subject based on class average
    Lower average = harder subject
    """
    subject_stats = defaultdict(list)
    
    for r in results:
        subject = r.get('subject_name', 'Unknown')
        percentage = r.get('percentage', 0)
        subject_stats[subject].append(percentage)
    
    difficulty_index = []
    for subject, percentages in subject_stats.items():
        if percentages:
            avg = np.mean(percentages)
            difficulty = round((100 - avg) / 100, 2)
            difficulty_index.append({
                'subject': subject,
                'difficulty_index': difficulty,
                'class_average': round(avg, 2),
                'interpretation': 'Easy' if avg >= 70 else 'Medium' if avg >= 50 else 'Hard'
            })
    
    return sorted(difficulty_index, key=lambda x: x['difficulty_index'], reverse=True)
