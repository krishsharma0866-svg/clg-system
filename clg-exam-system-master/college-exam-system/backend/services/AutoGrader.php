<?php
/**
 * Auto-Grading Service for Descriptive Answers
 * Uses keyword matching, similarity scoring, and answer length analysis
 */

class AutoGrader {
    
    /**
     * Grade a single descriptive answer
     */
    public static function gradeAnswer($studentAnswer, $correctAnswer, $maxMarks) {
        if (empty(trim($studentAnswer))) {
            return [
                'marks' => 0,
                'max_marks' => $maxMarks,
                'percentage' => 0,
                'confidence' => 0,
                'feedback' => 'No answer provided'
            ];
        }
        
        $studentAnswer = strtolower(trim($studentAnswer));
        $correctAnswer = strtolower(trim($correctAnswer));
        
        // Calculate similarity scores
        $keywordScore = self::keywordMatchScore($studentAnswer, $correctAnswer);
        $similarityScore = self::textSimilarity($studentAnswer, $correctAnswer);
        $lengthScore = self::lengthRatioScore($studentAnswer, $correctAnswer);
        
        // Weighted combination
        $finalScore = ($keywordScore * 0.5) + ($similarityScore * 0.3) + ($lengthScore * 0.2);
        
        // Clamp to 0-1 range
        $finalScore = max(0, min(1, $finalScore));
        
        $marks = round($finalScore * $maxMarks, 2);
        $percentage = round($finalScore * 100, 2);
        
        // Generate feedback
        $feedback = self::generateFeedback($keywordScore, $similarityScore, $lengthScore);
        
        return [
            'marks' => $marks,
            'max_marks' => $maxMarks,
            'percentage' => $percentage,
            'confidence' => round($finalScore * 100, 2),
            'feedback' => $feedback,
            'breakdown' => [
                'keyword_match' => round($keywordScore * 100, 2),
                'text_similarity' => round($similarityScore * 100, 2),
                'length_ratio' => round($lengthScore * 100, 2)
            ]
        ];
    }
    
    /**
     * Grade all descriptive answers for an exam attempt
     */
    public static function gradeExamAttempt($attemptId, $db) {
        // Get all questions and student answers for this attempt
        $sql = "SELECT sa.QUESTION_ID, sa.ANSWER_TEXT, sa.SELECTED_OPTION,
                       q.QUESTION_TEXT, q.CORRECT_ANSWER, q.QUESTION_TYPE, q.MARKS,
                       eq.MARKS_ALLOTTED, eq.EQ_ID
                FROM STUDENT_ANSWERS sa
                JOIN QUESTION_BANK q ON sa.QUESTION_ID = q.QUESTION_ID
                JOIN EXAM_QUESTIONS eq ON sa.QUESTION_ID = eq.QUESTION_ID
                WHERE sa.ATTEMPT_ID = :attempt_id AND eq.EXAM_ID = (
                    SELECT EXAM_ID FROM EXAM_ATTEMPTS WHERE ATTEMPT_ID = :attempt_id
                )";
        
        $stmt = $db->prepare($sql);
        $stmt->bindValue(':attempt_id', $attemptId);
        $result = $stmt->execute();
        
        $totalMarks = 0;
        $obtainedMarks = 0;
        $questionResults = [];
        
        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            $maxMarks = $row['MARKS_ALLOTTED'] ?? $row['MARKS'] ?? 1;
            $totalMarks += $maxMarks;
            
            if ($row['QUESTION_TYPE'] === 'MCQ' || $row['QUESTION_TYPE'] === 'TRUE-FALSE') {
                // Auto-grade MCQ
                $isCorrect = (strtoupper($row['SELECTED_OPTION'] ?? '') === strtoupper($row['CORRECT_ANSWER'] ?? ''));
                $marks = $isCorrect ? $maxMarks : 0;
                $obtainedMarks += $marks;
                
                $questionResults[] = [
                    'question_id' => $row['QUESTION_ID'],
                    'eq_id' => $row['EQ_ID'],
                    'type' => $row['QUESTION_TYPE'],
                    'marks' => $marks,
                    'max_marks' => $maxMarks,
                    'is_correct' => $isCorrect
                ];
            } else {
                // Auto-grade descriptive
                $gradeResult = self::gradeAnswer(
                    $row['ANSWER_TEXT'] ?? '',
                    $row['CORRECT_ANSWER'] ?? '',
                    $maxMarks
                );
                
                $obtainedMarks += $gradeResult['marks'];
                
                $questionResults[] = [
                    'question_id' => $row['QUESTION_ID'],
                    'eq_id' => $row['EQ_ID'],
                    'type' => $row['QUESTION_TYPE'],
                    'marks' => $gradeResult['marks'],
                    'max_marks' => $maxMarks,
                    'confidence' => $gradeResult['confidence'],
                    'feedback' => $gradeResult['feedback']
                ];
            }
        }
        
        return [
            'total_marks' => $totalMarks,
            'obtained_marks' => round($obtainedMarks, 2),
            'percentage' => $totalMarks > 0 ? round(($obtainedMarks / $totalMarks) * 100, 2) : 0,
            'question_results' => $questionResults
        ];
    }
    
    /**
     * Keyword matching score
     */
    private static function keywordMatchScore($student, $correct) {
        // Extract keywords (remove stop words, punctuation)
        $stopWords = ['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
                      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
                      'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
                      'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from',
                      'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
                      'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there',
                      'when', 'where', 'why', 'how', 'all', 'both', 'each', 'few', 'more',
                      'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
                      'same', 'so', 'than', 'too', 'very', 'just', 'because', 'but', 'and',
                      'or', 'if', 'while', 'that', 'this', 'these', 'those', 'it', 'its',
                      'what', 'which', 'who', 'whom', 'about'];
        
        $correctWords = self::extractKeywords($correct, $stopWords);
        $studentWords = self::extractKeywords($student, $stopWords);
        
        if (empty($correctWords)) return 0;
        
        $matchedCount = 0;
        foreach ($correctWords as $word) {
            if (in_array($word, $studentWords)) {
                $matchedCount++;
            }
        }
        
        return $matchedCount / count($correctWords);
    }
    
    /**
     * Text similarity using Levenshtein-based approach
     */
    private static function textSimilarity($text1, $text2) {
        // For very long texts, use sentence-level comparison
        $sentences1 = self::splitIntoSentences($text1);
        $sentences2 = self::splitIntoSentences($text2);
        
        if (empty($sentences1) || empty($sentences2)) {
            return similar_text($text1, $text2) / max(strlen($text1), strlen($text2), 1);
        }
        
        $totalScore = 0;
        $maxScore = 0;
        
        foreach ($sentences1 as $s1) {
            $bestMatch = 0;
            foreach ($sentences2 as $s2) {
                $similarity = similar_text($s1, $s2) / max(strlen($s1), strlen($s2), 1);
                $bestMatch = max($bestMatch, $similarity);
            }
            $totalScore += $bestMatch;
            $maxScore++;
        }
        
        return $maxScore > 0 ? $totalScore / $maxScore : 0;
    }
    
    /**
     * Length ratio score
     */
    private static function lengthRatioScore($student, $correct) {
        $studentLen = strlen($student);
        $correctLen = strlen($correct);
        
        if ($correctLen === 0) return 0;
        
        $ratio = $studentLen / $correctLen;
        
        // Optimal ratio is around 0.8-1.2
        if ($ratio >= 0.8 && $ratio <= 1.2) {
            return 1.0;
        } elseif ($ratio < 0.8) {
            return $ratio / 0.8;
        } else {
            return max(0.5, 1.0 - ($ratio - 1.2) * 0.1);
        }
    }
    
    /**
     * Extract keywords from text
     */
    private static function extractKeywords($text, $stopWords) {
        // Remove punctuation and numbers
        $text = preg_replace('/[^\p{L}\s]/u', '', $text);
        $words = preg_split('/\s+/', strtolower($text));
        
        return array_filter($words, function($word) use ($stopWords) {
            return strlen($word) > 2 && !in_array($word, $stopWords);
        });
    }
    
    /**
     * Split text into sentences
     */
    private static function splitIntoSentences($text) {
        $text = preg_replace('/[.!?]+/', '|', $text);
        $sentences = array_filter(array_map('trim', explode('|', $text)));
        return array_values($sentences);
    }
    
    /**
     * Generate feedback based on scores
     */
    private static function generateFeedback($keywordScore, $similarityScore, $lengthScore) {
        if ($keywordScore >= 0.8 && $similarityScore >= 0.7) {
            return 'Excellent answer with comprehensive coverage of key concepts.';
        } elseif ($keywordScore >= 0.6) {
            return 'Good answer covering most key points. Could be more detailed.';
        } elseif ($keywordScore >= 0.4) {
            return 'Partial answer. Missing several important keywords and concepts.';
        } elseif ($lengthScore < 0.5) {
            return 'Answer is too brief. Provide more details and explanation.';
        } else {
            return 'Answer lacks key concepts. Review the topic and try again.';
        }
    }
}
