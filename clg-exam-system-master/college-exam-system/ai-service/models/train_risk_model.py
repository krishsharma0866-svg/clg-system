"""
Risk Prediction Model Training Script
Trains logistic regression model on historical student data
"""

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os

def generate_synthetic_training_data(num_samples=1000):
    """
    Generate synthetic training data for risk prediction
    
    In production, this would load from actual historical data
    """
    np.random.seed(42)
    
    data = []
    
    for _ in range(num_samples):
        cgpa = np.random.uniform(4.0, 10.0)
        attendance = np.random.uniform(0.5, 1.0)
        backlog_count = np.random.randint(0, 5)
        trend = np.random.uniform(-2.0, 2.0)
        
        pass_rate = np.random.uniform(0.3, 1.0)
        
        consistency = np.random.uniform(0.5, 1.0)
        
        if cgpa < 5.0 or (backlog_count >= 2 and trend < 0):
            label = 1
        elif cgpa < 6.5 and (backlog_count >= 1 or pass_rate < 0.7):
            label = 1
        else:
            label = 0
        
        features = np.array([
            cgpa / 10,
            pass_rate,
            (trend + 2) / 4,
            consistency,
            backlog_count / 4,
            np.random.uniform(0.3, 1.0)
        ])
        
        data.append({
            'features': features,
            'label': label
        })
    
    return data


def train_model():
    """
    Train the risk prediction model
    """
    print("Generating training data...")
    data = generate_synthetic_training_data(1000)
    
    X = np.array([d['features'] for d in data])
    y = np.array([d['label'] for d in data])
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training model...")
    model = LogisticRegression(random_state=42, max_iter=1000)
    model.fit(X_train, y_train)
    
    y_pred = model.predict(X_test)
    
    print("\nModel Performance:")
    print(f"Accuracy: {accuracy_score(y_test, y_pred):.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=['Safe', 'At Risk']))
    
    model_data = {
        'model': model,
        'feature_names': ['cgpa', 'pass_rate', 'trend', 'consistency', 'backlogs', 'engagement']
    }
    
    os.makedirs('models', exist_ok=True)
    joblib.dump(model_data, 'models/risk_model.pkl')
    
    print("\nModel saved to models/risk_model.pkl")
    
    return model


if __name__ == '__main__':
    train_model()
