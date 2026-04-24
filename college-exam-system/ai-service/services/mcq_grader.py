"""
MCQ Auto-Grader Service
Compares student answers with answer key and calculates marks
"""

def grade_exam(answers, answer_key, negative_marking=0.25):
    """
    Grade an MCQ exam by comparing answers with answer key
    
    Args:
        answers: List of dicts with question_id, selected_option, time_spent
        answer_key: List of dicts with question_id, correct_answer, marks
        negative_marking: Negative marking factor for wrong answers
    
    Returns:
        dict with total_marks, marks_obtained, correct_count, wrong_count,
        unattempted_count, accuracy_percentage, pass_fail, grade_letter, grade_points
    """
    if not answer_key:
        raise ValueError("Answer key is required")
    
    key_map = {item['question_id']: item for item in answer_key}
    
    correct_count = 0
    wrong_count = 0
    unattempted_count = 0
    total_marks = sum(item['marks'] for item in answer_key)
    marks_obtained = 0.0
    
    answer_map = {}
    for answer in answers:
        answer_map[answer['question_id']] = answer.get('selected_option', '')
    
    for question_id, key_item in key_map.items():
        correct_answer = key_item['correct_answer']
        question_marks = key_item['marks']
        selected = answer_map.get(question_id, '')
        
        if not selected:
            unattempted_count += 1
            continue
        
        if selected.strip().upper() == correct_answer.strip().upper():
            correct_count += 1
            marks_obtained += question_marks
        else:
            wrong_count += 1
            marks_obtained -= (negative_marking * question_marks)
    
    marks_obtained = max(0, marks_obtained)
    accuracy = (correct_count / (correct_count + wrong_count) * 100) if (correct_count + wrong_count) > 0 else 0
    
    percentage = (marks_obtained / total_marks * 100) if total_marks > 0 else 0
    pass_fail = 'PASS' if percentage >= 40 else 'FAIL'
    
    if percentage >= 90:
        grade_letter = 'O'
        grade_points = 10.0
    elif percentage >= 80:
        grade_letter = 'A+'
        grade_points = 9.0
    elif percentage >= 70:
        grade_letter = 'A'
        grade_points = 8.0
    elif percentage >= 60:
        grade_letter = 'B+'
        grade_points = 7.0
    elif percentage >= 50:
        grade_letter = 'B'
        grade_points = 6.0
    elif percentage >= 40:
        grade_letter = 'C'
        grade_points = 5.0
    else:
        grade_letter = 'F'
        grade_points = 0.0
    
    return {
        'total_marks': float(total_marks),
        'marks_obtained': round(marks_obtained, 2),
        'correct_count': correct_count,
        'wrong_count': wrong_count,
        'unattempted_count': unattempted_count,
        'accuracy_percentage': round(accuracy, 2),
        'percentage': round(percentage, 2),
        'pass_fail': pass_fail,
        'grade_letter': grade_letter,
        'grade_points': grade_points
    }


def calculate_negative_marks(wrong_count, marks_per_question, negative_factor=0.25):
    """
    Calculate negative marks for wrong answers
    
    Args:
        wrong_count: Number of wrong answers
        marks_per_question: Marks allocated per question
        negative_factor: Fraction of marks to deduct per wrong answer
    
    Returns:
        Total negative marks to deduct
    """
    return wrong_count * marks_per_question * negative_factor


def get_per_question_analysis(answers, answer_key):
    """
    Get detailed per-question analysis
    
    Returns list of dicts with question analysis including time spent
    """
    key_map = {item['question_id']: item for item in answer_key}
    
    analysis = []
    for answer in answers:
        question_id = answer['question_id']
        key_item = key_map.get(question_id, {})
        
        is_correct = False
        is_unattempted = True
        
        selected = answer.get('selected_option', '')
        if selected:
            is_unattempted = False
            correct = key_item.get('correct_answer', '')
            is_correct = selected.strip().upper() == correct.strip().upper()
        
        analysis.append({
            'question_id': question_id,
            'selected_option': selected or None,
            'correct_option': key_item.get('correct_answer'),
            'is_correct': is_correct,
            'is_unattempted': is_unattempted,
            'time_spent': answer.get('time_spent', 0),
            'marks_obtained': key_item.get('marks', 0) if is_correct else 0
        })
    
    return analysis
