"""
Text Preprocessor
Tokenization, stopword removal, and text cleaning for NLP tasks
"""

import re
import string

try:
    import nltk
    from nltk.tokenize import word_tokenize, sent_tokenize
    from nltk.stem import PorterStemmer, WordNetLemmatizer
    nltk.download('punkt', quiet=True)
    nltk.download('stopwords', quiet=True)
    nltk.download('wordnet', quiet=True)
    nltk.download('punkt_tab', quiet=True)
    STEMMER = PorterStemmer()
    LEMMATIZER = WordNetLemmatizer()
    STOP_WORDS = set(nltk.corpus.stopwords.words('english'))
except ImportError:
    STEMMER = None
    LEMMATIZER = None
    STOP_WORDS = set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
                      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
                      'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
                      'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need'])

def clean_text(text):
    """
    Basic text cleaning
    
    - Convert to lowercase
    - Remove extra whitespace
    - Remove special characters (optional)
    """
    text = text.lower()
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    return text


def remove_special_characters(text, keep_spaces=True):
    """
    Remove special characters from text
    """
    if keep_spaces:
        text = re.sub(r'[^\w\s]', ' ', text)
    else:
        text = re.sub(r'[^\w]', '', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()


def tokenize(text):
    """
    Tokenize text into words
    """
    try:
        return word_tokenize(text)
    except:
        return text.split()


def remove_stopwords(tokens):
    """
    Remove common stopwords from token list
    """
    return [t for t in tokens if t not in STOP_WORDS and len(t) > 2]


def stem_tokens(tokens):
    """
    Apply stemming to tokens using Porter Stemmer
    """
    if STEMMER:
        return [STEMMER.stem(t) for t in tokens]
    return tokens


def lemmatize_tokens(tokens):
    """
    Apply lemmatization to tokens
    """
    if LEMMATIZER:
        return [LEMMATIZER.lemmatize(t) for t in tokens]
    return tokens


def preprocess_for_tfidf(text, remove_stops=True, stem=True):
    """
    Full preprocessing pipeline for TF-IDF
    
    Returns cleaned and processed text string
    """
    text = clean_text(text)
    text = remove_special_characters(text)
    tokens = tokenize(text)
    
    if remove_stops:
        tokens = remove_stopwords(tokens)
    
    if stem:
        tokens = stem_tokens(tokens)
    else:
        tokens = lemmatize_tokens(tokens)
    
    return ' '.join(tokens)


def get_ngrams(text, n=2):
    """
    Get n-grams from text
    
    Args:
        text: Input text
        n: Size of n-grams (2 = bigrams, 3 = trigrams)
    
    Returns:
        List of n-gram tuples
    """
    tokens = tokenize(text)
    tokens = remove_stopwords(tokens)
    
    ngrams = []
    for i in range(len(tokens) - n + 1):
        ngrams.append(tuple(tokens[i:i+n]))
    
    return ngrams


def calculate_text_similarity(text1, text2, method='jaccard'):
    """
    Calculate similarity between two texts
    
    Args:
        text1: First text
        text2: Second text
        method: 'jaccard' or 'cosine' (TF-IDF based)
    
    Returns:
        Similarity score between 0 and 1
    """
    if method == 'jaccard':
        tokens1 = set(remove_stopwords(tokenize(clean_text(text1))))
        tokens2 = set(remove_stopwords(tokenize(clean_text(text2))))
        
        intersection = len(tokens1 & tokens2)
        union = len(tokens1 | tokens2)
        
        return intersection / union if union > 0 else 0
    
    elif method == 'cosine':
        from sklearn.feature_extraction.text import TfidfVectorizer
        
        processed1 = preprocess_for_tfidf(text1)
        processed2 = preprocess_for_tfidf(text2)
        
        vectorizer = TfidfVectorizer()
        try:
            tfidf = vectorizer.fit_transform([processed1, processed2])
            from sklearn.metrics.pairwise import cosine_similarity
            return cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0]
        except:
            return 0
    
    return 0


def extract_keywords(text, top_n=10):
    """
    Extract top keywords from text using TF-IDF-like approach
    
    Returns list of (word, score) tuples
    """
    tokens = remove_stopwords(tokenize(clean_text(text)))
    freq = {}
    
    for token in tokens:
        freq[token] = freq.get(token, 0) + 1
    
    total = len(tokens)
    if total == 0:
        return []
    
    scores = [(word, count / total) for word, count in freq.items()]
    scores.sort(key=lambda x: x[1], reverse=True)
    
    return scores[:top_n]


def summarize_text(text, num_sentences=3):
    """
    Simple extractive summarization by selecting top sentences
    
    Returns summarized text
    """
    sentences = sent_tokenize(text) if len(text) > 100 else [text]
    
    if len(sentences) <= num_sentences:
        return text
    
    word_freq = {}
    for sent in sentences:
        words = tokenize(clean_text(sent))
        for word in words:
            if word not in STOP_WORDS:
                word_freq[word] = word_freq.get(word, 0) + 1
    
    sentence_scores = {}
    for i, sent in enumerate(sentences):
        words = tokenize(clean_text(sent))
        score = sum(word_freq.get(w, 0) for w in words)
        sentence_scores[i] = score / len(words) if words else 0
    
    top_indices = sorted(sentence_scores.keys(), key=lambda x: sentence_scores[x], reverse=True)[:num_sentences]
    top_indices.sort()
    
    return ' '.join(sentences[i] for i in top_indices)
