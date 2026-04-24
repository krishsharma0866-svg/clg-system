"""
Plagiarism Detection Service
Uses TF-IDF vectorization and cosine similarity to detect plagiarism
"""

import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from collections import defaultdict

try:
    import nltk
    from nltk.corpus import stopwords
    from nltk.tokenize import word_tokenize
    nltk.download('punkt', quiet=True)
    nltk.download('stopwords', quiet=True)
    nltk.download('punkt_tab', quiet=True)
    STOP_WORDS = set(stopwords.words('english'))
except:
    STOP_WORDS = set()

def preprocess_text(text):
    """
    Preprocess text for plagiarism detection
    - Lowercase
    - Remove special characters
    - Tokenize
    - Remove stopwords
    """
    text = text.lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    
    words = text.split()
    words = [w for w in words if w not in STOP_WORDS and len(w) > 2]
    
    return ' '.join(words)


def calculate_cosine_similarity(texts):
    """
    Calculate cosine similarity matrix between all texts using TF-IDF
    """
    if len(texts) < 2:
        return np.array([[1.0]])
    
    vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 3))
    
    try:
        tfidf_matrix = vectorizer.fit_transform(texts)
        similarity_matrix = cosine_similarity(tfidf_matrix)
        return similarity_matrix
    except ValueError:
        return np.eye(len(texts))


def detect_plagiarism(submissions, threshold=70):
    """
    Detect plagiarism between student submissions
    
    Args:
        submissions: List of dicts with student_id and text
        threshold: Similarity percentage above which to flag as suspicious
    
    Returns:
        dict with suspicious_pairs, high_risk_count, medium_risk_count, total_pairs
    """
    if len(submissions) < 2:
        return {
            'suspicious_pairs': [],
            'high_risk_count': 0,
            'medium_risk_count': 0,
            'total_pairs': 0
        }
    
    processed_texts = []
    student_ids = []
    
    for sub in submissions:
        processed = preprocess_text(sub['text'])
        processed_texts.append(processed)
        student_ids.append(sub['student_id'])
    
    similarity_matrix = calculate_cosine_similarity(processed_texts)
    
    suspicious_pairs = []
    high_risk_count = 0
    medium_risk_count = 0
    total_pairs = 0
    
    n = len(submissions)
    for i in range(n):
        for j in range(i + 1, n):
            similarity_score = similarity_matrix[i][j] * 100
            total_pairs += 1
            
            if similarity_score > threshold:
                flagged_sections = find_similar_sections(
                    submissions[i]['text'],
                    submissions[j]['text']
                )
                
                pair_info = {
                    'student1_id': student_ids[i],
                    'student2_id': student_ids[j],
                    'similarity_score': round(similarity_score, 2),
                    'flagged_sections': flagged_sections[:5]
                }
                
                suspicious_pairs.append(pair_info)
                
                if similarity_score >= 85:
                    high_risk_count += 1
                elif similarity_score >= 70:
                    medium_risk_count += 1
    
    suspicious_pairs.sort(key=lambda x: x['similarity_score'], reverse=True)
    
    return {
        'suspicious_pairs': suspicious_pairs,
        'high_risk_count': high_risk_count,
        'medium_risk_count': medium_risk_count,
        'total_pairs': total_pairs
    }


def find_similar_sections(text1, text2, window_size=50):
    """
    Find sections of text that are similar between two submissions
    """
    words1 = text1.lower().split()
    words2 = text2.lower().split()
    
    common_phrases = []
    
    for i in range(len(words1) - window_size + 1):
        phrase = ' '.join(words1[i:i+window_size])
        
        for j in range(len(words2) - window_size + 1):
            compare_phrase = ' '.join(words2[j:j+window_size])
            
            common_words = set(phrase.split()) & set(compare_phrase.split())
            if len(common_words) / window_size > 0.6:
                common_phrases.append({
                    'text1_segment': phrase[:100] + '...' if len(phrase) > 100 else phrase,
                    'text2_segment': compare_phrase[:100] + '...' if len(compare_phrase) > 100 else compare_phrase,
                    'match_percentage': len(common_words) / window_size * 100
                })
                break
    
    return common_phrases


def get_plagiarism_report(suspicious_pairs):
    """
    Generate a formatted plagiarism report
    """
    report = {
        'total_flagged': len(suspicious_pairs),
        'students_involved': set(),
        'highest_similarity': 0,
        'details': []
    }
    
    for pair in suspicious_pairs:
        report['students_involved'].add(pair['student1_id'])
        report['students_involved'].add(pair['student2_id'])
        report['highest_similarity'] = max(report['highest_similarity'], pair['similarity_score'])
        report['details'].append(pair)
    
    report['students_involved'] = len(report['students_involved'])
    
    return report
