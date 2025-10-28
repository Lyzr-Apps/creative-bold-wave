'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChevronDown, PlayCircle, ChevronRight, Home, History } from 'lucide-react'

// Types
interface Problem {
  problem_number: number
  statement: string
  problem_type?: string
  difficulty?: string
}

interface Quiz {
  quiz_id: string
  topic: string
  difficulty: string
  total_problems: number
  problems: Problem[]
  created_at: number
  answers: Record<number, string>
  status: 'draft' | 'in_progress' | 'completed'
}

interface HintData {
  hint_text: string
  hint_level: number
  guidance_type: string
  can_request_more: boolean
  encouragement: string
}

interface Solution {
  problem_number: number
  statements: string
  answers: string
  correctness?: string
  solution_steps: string[]
  key_concepts: string[]
  common_mistakes: string[]
  related_concepts: string[]
}

interface QuizSolution {
  quiz_id: string
  total_problems: number
  solutions: Solution[]
}

interface StoredQuiz extends Quiz {
  hints_used: Record<number, number>
}

// Utility: Local Storage
const StorageUtil = {
  getQuizzes: (): StoredQuiz[] => {
    if (typeof window === 'undefined') return []
    const data = localStorage.getItem('quizzes')
    return data ? JSON.parse(data) : []
  },
  saveQuizzes: (quizzes: StoredQuiz[]) => {
    if (typeof window === 'undefined') return
    localStorage.setItem('quizzes', JSON.stringify(quizzes))
  },
  getSolutions: (): Record<string, QuizSolution> => {
    if (typeof window === 'undefined') return {}
    const data = localStorage.getItem('solutions')
    return data ? JSON.parse(data) : {}
  },
  saveSolutions: (solutions: Record<string, QuizSolution>) => {
    if (typeof window === 'undefined') return
    localStorage.setItem('solutions', JSON.stringify(solutions))
  },
}

// Hint Level UI Component
function HintBadge({ level }: { level: number }) {
  const colors = ['bg-blue-100 text-blue-800', 'bg-purple-100 text-purple-800', 'bg-indigo-100 text-indigo-800']
  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[Math.min(level - 1, 2)]}`}>
      Level {level}
    </span>
  )
}

// Dashboard View
function Dashboard({ onCreateQuiz, pastQuizzes }: { onCreateQuiz: () => void; pastQuizzes: StoredQuiz[] }) {
  return (
    <div className="min-h-screen p-8" style={{ backgroundColor: '#F8FBFF' }}>
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2" style={{ color: '#1a1a1a' }}>
            Math Quiz Master
          </h1>
          <p className="text-lg" style={{ color: '#666' }}>
            Learn math concepts step by step with personalized guidance
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <Card
            className="md:col-span-1 cursor-pointer hover:shadow-lg transition-all border-0"
            style={{ borderTop: `4px solid #4A90E2` }}
            onClick={onCreateQuiz}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: '#4A90E2' }}>
                <PlayCircle size={24} />
                Create New Quiz
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p style={{ color: '#666' }}>Start a new quiz and test your knowledge</p>
            </CardContent>
          </Card>

          <Card className="md:col-span-2 border-0" style={{ borderTop: `4px solid #5CB85C` }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: '#5CB85C' }}>
                <History size={24} />
                Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-3xl font-bold" style={{ color: '#4A90E2' }}>
                    {pastQuizzes.length}
                  </p>
                  <p style={{ color: '#999' }}>Quizzes Taken</p>
                </div>
                <div>
                  <p className="text-3xl font-bold" style={{ color: '#5CB85C' }}>
                    {pastQuizzes.filter(q => q.status === 'completed').length}
                  </p>
                  <p style={{ color: '#999' }}>Completed</p>
                </div>
                <div>
                  <p className="text-3xl font-bold" style={{ color: '#FF6B6B' }}>
                    {Math.round((pastQuizzes.filter(q => q.status === 'completed').length / Math.max(pastQuizzes.length, 1)) * 100)}%
                  </p>
                  <p style={{ color: '#999' }}>Completion Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {pastQuizzes.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4" style={{ color: '#1a1a1a' }}>
              Past Quizzes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastQuizzes.map(quiz => (
                <Card key={quiz.quiz_id} className="border-0 hover:shadow-md transition-all">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{quiz.topic}</CardTitle>
                    <CardDescription>
                      <span style={{ color: '#666' }}>
                        {quiz.total_problems} questions • {quiz.difficulty}
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="h-2 flex-1 rounded-full"
                        style={{
                          backgroundColor: '#E0E0E0',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          className="h-full"
                          style={{
                            width: `${(Object.keys(quiz.answers).length / quiz.total_problems) * 100}%`,
                            backgroundColor: quiz.status === 'completed' ? '#5CB85C' : '#4A90E2',
                          }}
                        />
                      </div>
                      <span style={{ color: '#666', fontSize: '0.875rem' }}>
                        {Object.keys(quiz.answers).length}/{quiz.total_problems}
                      </span>
                    </div>
                    <p style={{ color: '#999', fontSize: '0.875rem' }}>
                      {new Date(quiz.created_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Quiz Creation Dialog
function CreateQuizDialog({ open, onOpenChange, onCreateQuiz }: { open: boolean; onOpenChange: (open: boolean) => void; onCreateQuiz: (topic: string, difficulty: string, count: number) => void }) {
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [count, setCount] = useState('5')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    await onCreateQuiz(topic, difficulty, parseInt(count))
    setLoading(false)
    setTopic('')
    setCount('5')
    setDifficulty('medium')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Quiz</DialogTitle>
          <DialogDescription>Set up your quiz parameters and get started learning</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1a1a1a' }}>
              Topic
            </label>
            <Input
              placeholder="e.g., Algebra, Geometry, Calculus"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              style={{ borderColor: '#4A90E2' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1a1a1a' }}>
              Difficulty Level
            </label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger style={{ borderColor: '#4A90E2' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1a1a1a' }}>
              Number of Questions
            </label>
            <Select value={count} onValueChange={setCount}>
              <SelectTrigger style={{ borderColor: '#4A90E2' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 Questions</SelectItem>
                <SelectItem value="5">5 Questions</SelectItem>
                <SelectItem value="10">10 Questions</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleCreate}
            disabled={!topic.trim() || loading}
            className="w-full text-white font-semibold"
            style={{ backgroundColor: '#4A90E2' }}
          >
            {loading ? 'Generating Quiz...' : 'Create Quiz'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Quiz View
function QuizView({
  quiz,
  onAnswerChange,
  onGetHint,
  onComplete,
  onBack,
  currentHint,
  hintLoading,
}: {
  quiz: StoredQuiz
  onAnswerChange: (problemNum: number, answer: string) => void
  onGetHint: (problemNum: number) => void
  onComplete: () => void
  onBack: () => void
  currentHint: HintData | null
  hintLoading: boolean
}) {
  const [activeHintProblem, setActiveHintProblem] = useState<number | null>(null)
  const [completionConfirm, setCompletionConfirm] = useState(false)

  return (
    <div className="min-h-screen p-8" style={{ backgroundColor: '#F8FBFF' }}>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#1a1a1a' }}>
              {quiz.topic}
            </h1>
            <p style={{ color: '#666' }}>
              Difficulty: <span className="font-semibold">{quiz.difficulty.charAt(0).toUpperCase() + quiz.difficulty.slice(1)}</span>
            </p>
          </div>
          <Button variant="outline" onClick={onBack}>
            Back to Dashboard
          </Button>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <div style={{ color: '#666' }}>
            <span className="font-semibold">{Object.keys(quiz.answers).length}</span> of{' '}
            <span className="font-semibold">{quiz.total_problems}</span> answered
          </div>
          <div
            className="h-3 flex-1 rounded-full ml-4"
            style={{
              backgroundColor: '#E0E0E0',
              overflow: 'hidden',
            }}
          >
            <div
              className="h-full transition-all"
              style={{
                width: `${(Object.keys(quiz.answers).length / quiz.total_problems) * 100}%`,
                backgroundColor: '#4A90E2',
              }}
            />
          </div>
        </div>

        <div className="space-y-6">
          {quiz.problems.map((problem, idx) => (
            <Card key={problem.problem_number} className="border-0">
              <CardHeader>
                <CardTitle className="text-lg">
                  Problem {problem.problem_number} of {quiz.total_problems}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-base leading-relaxed" style={{ color: '#1a1a1a' }}>
                  {problem.statement}
                </p>

                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#1a1a1a' }}>
                    Your Answer
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter your answer..."
                    value={quiz.answers[problem.problem_number] || ''}
                    onChange={e => onAnswerChange(problem.problem_number, e.target.value)}
                    style={{ borderColor: '#4A90E2' }}
                  />
                </div>

                <Button
                  onClick={() => {
                    if (activeHintProblem === problem.problem_number) {
                      setActiveHintProblem(null)
                    } else {
                      setActiveHintProblem(problem.problem_number)
                      onGetHint(problem.problem_number)
                    }
                  }}
                  variant="outline"
                  className="w-full"
                  disabled={hintLoading}
                  style={{
                    color: '#FF6B6B',
                    borderColor: '#FF6B6B',
                  }}
                >
                  {hintLoading && activeHintProblem === problem.problem_number ? 'Loading Hint...' : 'Get Hint'}
                </Button>

                {activeHintProblem === problem.problem_number && currentHint && (
                  <Card className="border-0 p-4" style={{ backgroundColor: '#FFF5F5' }}>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold" style={{ color: '#FF6B6B' }}>
                          Hint - <HintBadge level={currentHint.hint_level} />
                        </p>
                        <p className="text-sm mt-1" style={{ color: '#666' }}>
                          Type: <span className="font-medium">{currentHint.guidance_type}</span>
                        </p>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed mb-3" style={{ color: '#1a1a1a' }}>
                      {currentHint.hint_text}
                    </p>
                    <p className="text-sm italic" style={{ color: '#5CB85C' }}>
                      {currentHint.encouragement}
                    </p>
                    {currentHint.can_request_more && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onGetHint(problem.problem_number)}
                        disabled={hintLoading}
                        className="mt-3"
                        style={{ color: '#FF6B6B', borderColor: '#FF6B6B' }}
                      >
                        Get Next Level Hint
                      </Button>
                    )}
                  </Card>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex gap-4">
          <Button variant="outline" onClick={onBack} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={() => setCompletionConfirm(true)}
            className="flex-1 text-white font-semibold"
            style={{ backgroundColor: '#5CB85C' }}
          >
            Complete Quiz
          </Button>
        </div>
      </div>

      <AlertDialog open={completionConfirm} onOpenChange={setCompletionConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Quiz?</AlertDialogTitle>
            <AlertDialogDescription>
              You have answered {Object.keys(quiz.answers).length} out of {quiz.total_problems} questions. You can still go back
              and make changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3">
            <AlertDialogCancel>Keep Solving</AlertDialogCancel>
            <AlertDialogAction
              onClick={onComplete}
              style={{ backgroundColor: '#5CB85C' }}
              className="text-white"
            >
              Submit Quiz
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// Solutions View
function SolutionsView({
  quiz,
  solutions,
  onBack,
}: {
  quiz: StoredQuiz
  solutions: QuizSolution
  onBack: () => void
}) {
  return (
    <div className="min-h-screen p-8" style={{ backgroundColor: '#F8FBFF' }}>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#1a1a1a' }}>
              Quiz Solutions
            </h1>
            <p style={{ color: '#666' }}>
              {quiz.topic} • {quiz.difficulty} • {quiz.total_problems} questions
            </p>
          </div>
          <Button variant="outline" onClick={onBack}>
            Back to Dashboard
          </Button>
        </div>

        <div className="space-y-6">
          {solutions.solutions.map((solution, idx) => (
            <Card key={solution.problem_number} className="border-0">
              <CardHeader>
                <CardTitle className="text-lg">Problem {solution.problem_number}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2" style={{ color: '#1a1a1a' }}>
                    Problem Statement
                  </h3>
                  <p style={{ color: '#1a1a1a' }}>{solution.statements}</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2" style={{ color: '#1a1a1a' }}>
                    Answer
                  </h3>
                  <p className="font-mono" style={{ color: '#5CB85C', backgroundColor: '#F0F8F0', padding: '0.75rem', borderRadius: '0.5rem' }}>
                    {solution.answers}
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold mb-3" style={{ color: '#1a1a1a' }}>
                    Solution Steps
                  </h3>
                  <ol className="space-y-2">
                    {solution.solution_steps.map((step, stepIdx) => (
                      <li key={stepIdx} className="flex gap-3">
                        <span
                          className="font-semibold min-w-6 text-center rounded-full w-6 h-6 flex items-center justify-center text-white text-sm"
                          style={{ backgroundColor: '#4A90E2' }}
                        >
                          {stepIdx + 1}
                        </span>
                        <span style={{ color: '#1a1a1a' }}>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Collapsible defaultOpen={false}>
                    <CollapsibleTrigger className="font-semibold flex items-center gap-2" style={{ color: '#4A90E2' }}>
                      <ChevronDown size={18} />
                      Key Concepts
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <ul className="space-y-1">
                        {solution.key_concepts.map((concept, idx) => (
                          <li key={idx} style={{ color: '#666' }} className="text-sm">
                            • {concept}
                          </li>
                        ))}
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>

                  <Collapsible defaultOpen={false}>
                    <CollapsibleTrigger className="font-semibold flex items-center gap-2" style={{ color: '#FF6B6B' }}>
                      <ChevronDown size={18} />
                      Common Mistakes
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <ul className="space-y-1">
                        {solution.common_mistakes.map((mistake, idx) => (
                          <li key={idx} style={{ color: '#666' }} className="text-sm">
                            • {mistake}
                          </li>
                        ))}
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>
                </div>

                {solution.related_concepts.length > 0 && (
                  <Collapsible defaultOpen={false}>
                    <CollapsibleTrigger className="font-semibold flex items-center gap-2" style={{ color: '#5CB85C' }}>
                      <ChevronDown size={18} />
                      Related Concepts
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <ul className="space-y-1">
                        {solution.related_concepts.map((concept, idx) => (
                          <li key={idx} style={{ color: '#666' }} className="text-sm">
                            • {concept}
                          </li>
                        ))}
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8">
          <Button
            onClick={onBack}
            className="w-full text-white font-semibold"
            style={{ backgroundColor: '#4A90E2' }}
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}

// Main App Component
export default function Home() {
  const [view, setView] = useState<'dashboard' | 'quiz' | 'solutions'>('dashboard')
  const [createQuizDialogOpen, setCreateQuizDialogOpen] = useState(false)
  const [quizzes, setQuizzes] = useState<StoredQuiz[]>([])
  const [currentQuiz, setCurrentQuiz] = useState<StoredQuiz | null>(null)
  const [currentSolutions, setCurrentSolutions] = useState<QuizSolution | null>(null)
  const [currentHint, setCurrentHint] = useState<HintData | null>(null)
  const [hintLoading, setHintLoading] = useState(false)
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null)

  // Load quizzes on mount
  useEffect(() => {
    setQuizzes(StorageUtil.getQuizzes())
  }, [])

  // Auto-save every 2 minutes
  useEffect(() => {
    if (autoSaveTimer.current) clearInterval(autoSaveTimer.current)

    autoSaveTimer.current = setInterval(() => {
      if (currentQuiz) {
        const updated = quizzes.map(q => (q.quiz_id === currentQuiz.quiz_id ? currentQuiz : q))
        setQuizzes(updated)
        StorageUtil.saveQuizzes(updated)
      }
    }, 2 * 60 * 1000)

    return () => {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current)
    }
  }, [currentQuiz, quizzes])

  const handleCreateQuiz = async (topic: string, difficulty: string, count: number) => {
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a ${difficulty} level math quiz on ${topic} with ${count} problems. Return the quiz as JSON with quiz_id, topic, difficulty, total_problems, and problems array.`,
          agent_id: '6900bb54fe3c45b82238bed1',
        }),
      })

      const data = await response.json()

      if (data.success && data.response?.result) {
        const quizData = data.response.result
        const newQuiz: StoredQuiz = {
          quiz_id: quizData.quiz_id || `quiz_${Date.now()}`,
          topic: quizData.topic || topic,
          difficulty: quizData.difficulty || difficulty,
          total_problems: quizData.total_problems || count,
          problems: quizData.problems || [],
          created_at: Date.now(),
          answers: {},
          status: 'in_progress',
          hints_used: {},
        }

        const updated = [...quizzes, newQuiz]
        setQuizzes(updated)
        StorageUtil.saveQuizzes(updated)
        setCurrentQuiz(newQuiz)
        setView('quiz')
      }
    } catch (error) {
      console.error('Error creating quiz:', error)
    }
  }

  const handleAnswerChange = (problemNum: number, answer: string) => {
    if (currentQuiz) {
      const updated = { ...currentQuiz, answers: { ...currentQuiz.answers, [problemNum]: answer } }
      setCurrentQuiz(updated)
    }
  }

  const handleGetHint = async (problemNum: number) => {
    if (!currentQuiz) return

    setHintLoading(true)
    try {
      const problem = currentQuiz.problems.find(p => p.problem_number === problemNum)
      const currentLevel = (currentQuiz.hints_used[problemNum] || 0) + 1

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Provide a hint for this math problem. Level ${currentLevel}. Problem: "${problem?.statement}". Student's answer so far: "${currentQuiz.answers[problemNum] || 'no answer yet'}". Return hint as JSON with hint_text, hint_level, guidance_type, can_request_more, and encouragement.`,
          agent_id: '6900bb5e1b450d08226c4244',
        }),
      })

      const data = await response.json()

      if (data.success && data.response?.result) {
        setCurrentHint(data.response.result)
        const updated = {
          ...currentQuiz,
          hints_used: { ...currentQuiz.hints_used, [problemNum]: currentLevel },
        }
        setCurrentQuiz(updated)
      }
    } catch (error) {
      console.error('Error getting hint:', error)
    } finally {
      setHintLoading(false)
    }
  }

  const handleCompleteQuiz = async () => {
    if (!currentQuiz) return

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Provide detailed step-by-step solutions for this completed math quiz. Quiz ID: ${currentQuiz.quiz_id}. Problems and answers: ${JSON.stringify(currentQuiz.problems.map((p, i) => ({ ...p, student_answer: currentQuiz.answers[p.problem_number] })))}. Return solutions as JSON with quiz_id, total_problems, and solutions array with problem_number, statements, answers, solution_steps array, key_concepts array, common_mistakes array, and related_concepts array.`,
          agent_id: '6900bb7bfe3c45b82238bed9',
        }),
      })

      const data = await response.json()

      if (data.success && data.response?.result) {
        const solutionData = data.response.result

        // Save solutions
        const solutions = StorageUtil.getSolutions()
        solutions[currentQuiz.quiz_id] = solutionData
        StorageUtil.saveSolutions(solutions)

        // Update quiz status
        const updated = {
          ...currentQuiz,
          status: 'completed' as const,
        }
        setCurrentQuiz(updated)
        const quizzesUpdated = quizzes.map(q => (q.quiz_id === updated.quiz_id ? updated : q))
        setQuizzes(quizzesUpdated)
        StorageUtil.saveQuizzes(quizzesUpdated)

        // Show solutions
        setCurrentSolutions(solutionData)
        setView('solutions')
      }
    } catch (error) {
      console.error('Error completing quiz:', error)
    }
  }

  const handleBackToDashboard = () => {
    setCurrentQuiz(null)
    setCurrentSolutions(null)
    setCurrentHint(null)
    setView('dashboard')
  }

  return (
    <>
      {view === 'dashboard' && (
        <>
          <Dashboard
            onCreateQuiz={() => setCreateQuizDialogOpen(true)}
            pastQuizzes={quizzes}
          />
          <CreateQuizDialog
            open={createQuizDialogOpen}
            onOpenChange={setCreateQuizDialogOpen}
            onCreateQuiz={handleCreateQuiz}
          />
        </>
      )}

      {view === 'quiz' && currentQuiz && (
        <QuizView
          quiz={currentQuiz}
          onAnswerChange={handleAnswerChange}
          onGetHint={handleGetHint}
          onComplete={handleCompleteQuiz}
          onBack={handleBackToDashboard}
          currentHint={currentHint}
          hintLoading={hintLoading}
        />
      )}

      {view === 'solutions' && currentQuiz && currentSolutions && (
        <SolutionsView
          quiz={currentQuiz}
          solutions={currentSolutions}
          onBack={handleBackToDashboard}
        />
      )}
    </>
  )
}
