import { QuizData } from '../types/quiz';
import { BookOpen, Users, Building, MapPin, Lightbulb, CheckCircle, XCircle } from 'lucide-react';
import { useState } from 'react';

interface QuizDisplayProps {
  quizData: QuizData;
  showAnswers?: boolean;
}

export function QuizDisplay({ quizData, showAnswers = true }: QuizDisplayProps) {
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [quizMode, setQuizMode] = useState<'view' | 'take'>(showAnswers ? 'view' : 'take');

  const handleAnswerSelect = (questionIndex: number, answer: string) => {
    if (quizMode === 'take' && !showResults) {
      setUserAnswers(prev => ({ ...prev, [questionIndex]: answer }));
    }
  };

  const handleSubmitQuiz = () => {
    setShowResults(true);
  };

  const calculateScore = () => {
    let correct = 0;
    quizData.quiz.forEach((q, idx) => {
      if (userAnswers[idx] === q.correct_answer) {
        correct++;
      }
    });
    return { correct, total: quizData.quiz.length };
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-amber-100 text-amber-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{quizData.title}</h2>
            <p className="text-gray-600 leading-relaxed">{quizData.summary}</p>
          </div>
          {quizMode === 'view' && (
            <button
              onClick={() => {
                setQuizMode('take');
                setUserAnswers({});
                setShowResults(false);
              }}
              className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              Take Quiz
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
          <a
            href={quizData.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 hover:underline"
          >
            View Wikipedia Article →
          </a>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {quizData.key_entities.people.length > 0 && (
            <div className="flex items-start gap-2">
              <Users className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-1">Key People</h3>
                <p className="text-sm text-gray-600">{quizData.key_entities.people.slice(0, 5).join(', ')}</p>
              </div>
            </div>
          )}

          {quizData.key_entities.organizations.length > 0 && (
            <div className="flex items-start gap-2">
              <Building className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-1">Organizations</h3>
                <p className="text-sm text-gray-600">{quizData.key_entities.organizations.slice(0, 3).join(', ')}</p>
              </div>
            </div>
          )}

          {quizData.key_entities.locations.length > 0 && (
            <div className="flex items-start gap-2">
              <MapPin className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-1">Locations</h3>
                <p className="text-sm text-gray-600">{quizData.key_entities.locations.slice(0, 3).join(', ')}</p>
              </div>
            </div>
          )}

          {quizData.sections.length > 0 && (
            <div className="flex items-start gap-2">
              <BookOpen className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-1">Sections</h3>
                <p className="text-sm text-gray-600">{quizData.sections.slice(0, 5).join(', ')}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {quizMode === 'take' && !showResults && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800 font-medium">
            📝 Quiz Mode: Answer all questions and click "Submit Quiz" to see your results
          </p>
        </div>
      )}

      {quizMode === 'take' && showResults && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800 font-bold text-lg">
            🎉 Score: {calculateScore().correct} / {calculateScore().total} ({Math.round((calculateScore().correct / calculateScore().total) * 100)}%)
          </p>
          <button
            onClick={() => {
              setUserAnswers({});
              setShowResults(false);
            }}
            className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
          >
            Retry Quiz
          </button>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-900">Quiz Questions</h3>
        {quizData.quiz.map((question, idx) => {
          const isAnswered = userAnswers[idx] !== undefined;
          const isCorrect = userAnswers[idx] === question.correct_answer;

          return (
            <div key={idx} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-start justify-between mb-4">
                <h4 className="text-lg font-semibold text-gray-900 flex-1">
                  {idx + 1}. {question.question}
                </h4>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getDifficultyColor(question.difficulty)}`}>
                  {question.difficulty}
                </span>
              </div>

              {question.section && (
                <p className="text-sm text-gray-500 mb-4">Section: {question.section}</p>
              )}

              <div className="space-y-2 mb-4">
                {question.options.map((option, optIdx) => {
                  const isSelected = userAnswers[idx] === option;
                  const isCorrectOption = option === question.correct_answer;

                  let buttonClass = 'w-full text-left px-4 py-3 rounded-lg border transition-all ';

                  if (quizMode === 'view') {
                    if (isCorrectOption) {
                      buttonClass += 'border-green-500 bg-green-50 text-green-900 font-medium';
                    } else {
                      buttonClass += 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100';
                    }
                  } else if (showResults) {
                    if (isSelected && isCorrect) {
                      buttonClass += 'border-green-500 bg-green-50 text-green-900 font-medium';
                    } else if (isSelected && !isCorrect) {
                      buttonClass += 'border-red-500 bg-red-50 text-red-900 font-medium';
                    } else if (isCorrectOption) {
                      buttonClass += 'border-green-500 bg-green-50 text-green-900 font-medium';
                    } else {
                      buttonClass += 'border-gray-200 bg-gray-50 text-gray-600';
                    }
                  } else {
                    if (isSelected) {
                      buttonClass += 'border-blue-500 bg-blue-50 text-blue-900 font-medium';
                    } else {
                      buttonClass += 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleAnswerSelect(idx, option)}
                      disabled={quizMode === 'view' || showResults}
                      className={buttonClass}
                    >
                      <div className="flex items-center justify-between">
                        <span>{option}</span>
                        {quizMode === 'view' && isCorrectOption && (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        )}
                        {showResults && isSelected && isCorrect && (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        )}
                        {showResults && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {(quizMode === 'view' || showResults) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-semibold text-gray-700 mb-1">Explanation:</p>
                  <p className="text-sm text-gray-600">{question.explanation}</p>
                </div>
              )}

              {quizMode === 'take' && showResults && isAnswered && !isCorrect && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-2">
                  <p className="text-sm text-yellow-800">
                    <strong>Correct answer:</strong> {question.correct_answer}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {quizMode === 'take' && !showResults && (
        <button
          onClick={handleSubmitQuiz}
          disabled={Object.keys(userAnswers).length < quizData.quiz.length}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          {Object.keys(userAnswers).length < quizData.quiz.length
            ? `Answer ${quizData.quiz.length - Object.keys(userAnswers).length} more question(s)`
            : 'Submit Quiz'}
        </button>
      )}

      {quizData.related_topics.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            <h3 className="text-lg font-bold text-gray-900">Related Topics for Further Reading</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {quizData.related_topics.map((topic, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-medium hover:bg-blue-100 transition-colors cursor-pointer"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
