"""
At-Risk Student Prediction Service
Uses logistic regression to predict student failure risk
"""

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import joblib
import os

RISK_MODEL = None
RISK_SCALER = None

def get_features_from_results(results, student_data):
    """
    Extract features from student results for risk prediction
    
    Features:
    - Recent trend (last 3 exams vs overall)
    - Average marks
    - Pass rate
    - Backlog count
    - Consistency (std deviation)
    """
    if not results:
        return np.zeros(6)
    
    percentages = [r.get('percentage', 0) for r in results]
    
    recent_avg = np.mean(percentages[-3:]) if len(percentages) >= 3 else np.mean(percentages)
    overall_avg = np.mean(percentages)
    trend = recent_avg - overall_avg
    
    pass_rate = sum(1 for p in percentages if p >= 40) / len(percentages)
    
    consistency = np.std(percentages) if len(percentatures) > 1 else 0
    
    features = np.array([
        overall_avg / 100,
        pass_rate,
        trend / 100,
        1 - consistency / 100,
        student_data.get('backlog_count', 0) / 10,
        len(percentages) / 20
    ])
    
    return features


def predict_failure_risk(student_data, results):
    """
    Predict if student is at risk of failing
    
    Returns dict with risk assessment
    """
    features = get_features_from_results(results, student_data)
    
    risk_score = features[0] * 0.4 + features[1] * 0.3 + features[4] * 0.3
    
    risk_score = max(0, min(1, risk_score))
    
    if risk_score < 0.3:
        risk_level = 'LOW'
        message = 'Student is performing well'
    elif risk_score < 0.6:
        risk_level = 'MEDIUM'
        message = 'Student may need additional support'
    else:
        risk_level = 'HIGH'
        message = 'Student is at high risk of failure'
    
    contributing_factors = []
    
    if features[2] < 0:
        contributing_factors.append('Declining performance trend')
    if features[1] < 0.7:
        contributing_factors.append('Low pass rate')
    if student_data.get('backlog_count', 0) > 0:
        contributing_factors.append('Has existing backlogs')
    if features[3] < 0.3:
        contributing_factors.append('Inconsistent performance')
    
    recommendations = []
    
    if risk_level == 'HIGH':
        recommendations.append('Schedule immediate counseling session')
        recommendations.append('Assign peer tutor for difficult subjects')
        recommendations.append('Monitor attendance closely')
    elif risk_level == 'MEDIUM':
        recommendations.append('Regular check-ins with academic advisor')
        recommendations.append('Encourage participation in study groups')
    
    if student_data.get('current_cgpa', 0) < 6.0:
        recommendations.append('Consider remedial classes')
    
    return {
        'risk_score': round(risk_score * 100, 2),
        'risk_level': risk_level,
        'message': message,
        'contributing_factors': contributing_factors,
        'recommendations': recommendations,
        'predicted_pass': risk_score < 0.5
    }


def train_risk_model(training_data):
    """
    Train the logistic regression model on historical data
    
    Args:
        training_data: List of dicts with 'features' and 'label' (0=safe, 1=at_risk)
    """
    X = np.array([d['features'] for d in training_data])
    y = np.array([d['label'] for d in training_data])
    
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    model = LogisticRegression(random_state=42, max_iter=1000)
    model.fit(X_scaled, y)
    
    return model, scaler


def save_risk_model(model, scaler, filepath='models/risk_model.pkl'):
    """
    Save trained model and scaler
    """
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    joblib.dump({'model': model, 'scaler': scaler}, filepath)


def load_risk_model(filepath='models/risk_model.pkl'):
    """
    Load trained model and scaler
    """
    if os.path.exists(filepath):
        data = joblib.load(filepath)
        return data['model'], data['scaler']
    return None, None
