"use client";

import { useState } from "react";
import { useBooks } from "@/hooks/useBooks";
import { quizApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Brain,
  Award,
  BookOpen,
  ChevronRight,
  Loader2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  TrendingUp,
} from "lucide-react";
import { Quiz, QuizDifficulty, QuestionType, QuizQuestion, QuizResult } from "@/types";
import toast from "react-hot-toast";

export default function QuizPage() {
  const { useBooksQuery } = useBooks();
  const { data: books = [] } = useBooksQuery();

  const [selectedBookId, setSelectedBookId] = useState("");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [numQuestions, setNumQuestions] = useState(5);
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(["mcq"]);

  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  const handleTypeToggle = (type: QuestionType) => {
    if (questionTypes.includes(type)) {
      if (questionTypes.length > 1) {
        setQuestionTypes(questionTypes.filter((t) => t !== type));
      }
    } else {
      setQuestionTypes([...questionTypes, type]);
    }
  };

  const handleGenerate = async () => {
    if (!selectedBookId) {
      toast.error("Please select a book first!");
      return;
    }

    setLoading(true);
    try {
      const data = await quizApi.generate({
        bookId: selectedBookId,
        difficulty,
        questionTypes,
        numQuestions,
      });
      setQuiz(data);
      setCurrentQuestionIndex(0);
      setUserAnswers({});
      setQuizResult(null);
      setShowExplanation(false);
    } catch {
      toast.error("Failed to generate quiz questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (option: string) => {
    if (!quiz) return;
    const currentQ = quiz.questions[currentQuestionIndex];
    setUserAnswers({
      ...userAnswers,
      [currentQ.id]: option,
    });
  };

  const handleTextAnswerChange = (val: string) => {
    if (!quiz) return;
    const currentQ = quiz.questions[currentQuestionIndex];
    setUserAnswers({
      ...userAnswers,
      [currentQ.id]: val,
    });
  };

  const handleNext = () => {
    if (!quiz) return;
    setShowExplanation(false);
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handleSubmit = async () => {
    if (!quiz) return;
    setLoading(true);

    const answersPayload = quiz.questions.map((q) => ({
      questionId: q.id,
      answer: userAnswers[q.id] || "",
    }));

    try {
      const result = await quizApi.submit(quiz.id, answersPayload);
      setQuizResult(result);
    } catch {
      toast.error("Failed to submit quiz results");
    } finally {
      setLoading(false);
    }
  };

  const resetQuiz = () => {
    setQuiz(null);
    setQuizResult(null);
    setUserAnswers({});
    setCurrentQuestionIndex(0);
  };

  // View state switches
  if (loading) {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
        <p className="text-sm text-slate-400">Generating customized quiz questions using BookBuddy RAG...</p>
      </div>
    );
  }

  if (quizResult && quiz) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="text-center space-y-2">
          <Award className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
          <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white">Quiz Attempt Completed!</h1>
          <p className="text-xs sm:text-sm text-slate-400">Here is your customized comprehension score breakdown</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 text-center space-y-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Score</span>
            <p className="text-3xl font-outfit font-black text-white">{quizResult.attempt.score} / {quiz.questions.length}</p>
          </Card>
          <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 text-center space-y-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Percentage</span>
            <p className="text-3xl font-outfit font-black text-brand-400">{Math.round(quizResult.attempt.percentage)}%</p>
          </Card>
          <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 text-center space-y-1.5">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Grade Status</span>
            <p className={`text-3xl font-outfit font-black ${quizResult.attempt.percentage >= 70 ? "text-emerald-400" : "text-rose-400"}`}>
              {quizResult.attempt.percentage >= 70 ? "Passed" : "Needs Review"}
            </p>
          </Card>
        </div>

        {/* Topic breakdown */}
        <div className="space-y-3">
          <h2 className="font-outfit font-bold text-lg text-white">Topic Breakdown</h2>
          <Card className="p-4 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-3">
            {quizResult.topicBreakdown.map((topic) => (
              <div key={topic.topic} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 font-semibold">{topic.topic}</span>
                  <span className="text-slate-400">{topic.correct} / {topic.total} ({Math.round(topic.percentage)}%)</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${topic.percentage >= 70 ? "bg-emerald-500" : "bg-brand-500"}`}
                    style={{ width: `${topic.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* Incorrect list review */}
        {quizResult.wrongQuestions && quizResult.wrongQuestions.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-outfit font-bold text-lg text-red-400">Review Incorrect Questions</h2>
            <div className="space-y-4">
              {quizResult.wrongQuestions.map((q) => (
                <Card key={q.id} className="p-5 bg-red-500/5 border border-red-500/10 rounded-xl space-y-2.5">
                  <h4 className="font-outfit font-bold text-sm text-white">{q.question}</h4>
                  <p className="text-xs text-slate-300">
                    <span className="font-semibold text-emerald-400">Correct Answer:</span> {q.correctAnswer}
                  </p>
                  <p className="text-xs text-slate-400 italic">
                    <span className="font-semibold text-slate-300">Explanation:</span> {q.explanation}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        )}

        <Button onClick={resetQuiz} className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow">
          Generate Another Quiz
        </Button>
      </div>
    );
  }

  if (quiz) {
    const currentQ = quiz.questions[currentQuestionIndex];
    const answered = !!userAnswers[currentQ.id];

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Progress bar */}
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>Question {currentQuestionIndex + 1} of {quiz.questions.length}</span>
          <span className="capitalize">{quiz.difficulty} Difficulty</span>
        </div>
        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-500 transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }}
          />
        </div>

        <Card className="p-6 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-6">
          <Badge className="bg-brand-500/20 text-brand-400 border border-brand-500/20 capitalize">
            {currentQ.type.replace("_", " ")}
          </Badge>

          <h2 className="font-outfit font-bold text-lg sm:text-xl text-white leading-relaxed">
            {currentQ.question}
          </h2>

          {/* Interactive Answer Input based on Question type */}
          {currentQ.type === "mcq" && currentQ.options && (
            <div className="grid grid-cols-1 gap-3">
              {currentQ.options.map((opt) => {
                const selected = userAnswers[currentQ.id] === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => handleOptionSelect(opt)}
                    className={`w-full text-left p-3.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                      selected
                        ? "bg-brand-500/15 border-brand-500 text-brand-300 shadow-glow-sm"
                        : "bg-white/4 border-white/6 text-slate-300 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === "true_false" && (
            <div className="grid grid-cols-2 gap-3">
              {["True", "False"].map((opt) => {
                const selected = userAnswers[currentQ.id] === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => handleOptionSelect(opt)}
                    className={`p-3.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                      selected
                        ? "bg-brand-500/15 border-brand-500 text-brand-300 shadow-glow-sm"
                        : "bg-white/4 border-white/6 text-slate-300 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {(currentQ.type === "fill_blank" || currentQ.type === "short_answer") && (
            <Input
              value={userAnswers[currentQ.id] || ""}
              onChange={(e) => handleTextAnswerChange(e.target.value)}
              placeholder="Type your answer here..."
              className="bg-white/4 border-white/8 text-white focus:border-brand-500/50"
            />
          )}

          {/* Explanation reveal */}
          {answered && (
            <div className="pt-4 border-t border-white/6 space-y-2">
              <button
                onClick={() => setShowExplanation(!showExplanation)}
                className="text-xs text-brand-400 font-bold hover:underline"
              >
                {showExplanation ? "Hide Explanation" : "Reveal Explanation"}
              </button>
              {showExplanation && (
                <p className="text-xs text-slate-400 leading-normal italic bg-white/2 p-3 rounded-lg border border-white/4">
                  {currentQ.explanation}
                </p>
              )}
            </div>
          )}
        </Card>

        {currentQuestionIndex < quiz.questions.length - 1 ? (
          <Button onClick={handleNext} disabled={!answered} className="w-full bg-gradient-to-r from-brand-600 to-violet-600 text-white font-semibold">
            Next Question
            <ChevronRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={!answered} className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold">
            Submit Quiz
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-outfit font-black text-2xl sm:text-3xl text-white flex items-center gap-2">
          <Brain className="w-7 h-7 text-brand-400" />
          AI Quiz Engine
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Generate customized revision tests directly from uploaded text chapters.
        </p>
      </div>

      <Card className="p-6 bg-[#11111f]/40 backdrop-blur-xl border border-white/6 space-y-5">
        {/* Book Selector */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">Select Textbook</label>
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="w-full h-10 px-3 py-2 rounded-lg bg-[#141424] border border-white/8 text-slate-200 text-sm focus:border-brand-500/50 outline-none"
          >
            <option value="">Select a book from library</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({b.category})
              </option>
            ))}
          </select>
        </div>

        {/* Difficulty */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-2">Difficulty</label>
          <div className="grid grid-cols-3 gap-2">
            {(["easy", "medium", "hard"] as QuizDifficulty[]).map((diff) => {
              const active = difficulty === diff;
              return (
                <button
                  key={diff}
                  onClick={() => setDifficulty(diff)}
                  className={`py-2 rounded-lg border text-xs font-semibold text-center capitalize transition-all ${
                    active
                      ? "bg-brand-500/10 border-brand-500/30 text-brand-300"
                      : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {diff}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question formats */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-2">Question Types</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "mcq", label: "Multiple Choice" },
              { id: "true_false", label: "True / False" },
              { id: "fill_blank", label: "Fill in Blanks" },
              { id: "short_answer", label: "Short Answer" },
            ].map((type) => {
              const active = questionTypes.includes(type.id as QuestionType);
              return (
                <button
                  key={type.id}
                  onClick={() => handleTypeToggle(type.id as QuestionType)}
                  className={`py-2 rounded-lg border text-xs font-semibold text-center transition-all ${
                    active
                      ? "bg-brand-500/10 border-brand-500/30 text-brand-300"
                      : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Number of questions */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-2">Number of Questions</label>
          <div className="grid grid-cols-4 gap-2">
            {[5, 10, 15, 20].map((num) => {
              const active = numQuestions === num;
              return (
                <button
                  key={num}
                  onClick={() => setNumQuestions(num)}
                  className={`py-2 rounded-lg border text-xs font-semibold text-center transition-all ${
                    active
                      ? "bg-brand-500/10 border-brand-500/30 text-brand-300"
                      : "bg-white/4 border-white/6 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={!selectedBookId}
          className="w-full bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-500 hover:to-violet-500 text-white font-semibold shadow-glow h-11"
        >
          Generate Study Quiz
        </Button>
      </Card>
    </div>
  );
}
