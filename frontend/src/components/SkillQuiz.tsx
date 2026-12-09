import { useState } from 'react'
import { useData, useSave } from '../hooks/data'
import { api } from '../services/api'
import { DataState } from './Domain'
import { Field, Panel, Tag } from './UI'

type Question = { id: number; prompt: string; options: string[] }
type Feedback = { correct: number; total: number; feedback: { id: number; correct: boolean; answer: number; explanation: string }[] }

function Questions({ id, questions }: { id: number; questions: Question[] }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const verify = useSave(async () => (await api.post<Feedback>(`/skills/${id}/quiz`, { answers })).data)
  const result = verify.data
  return <form className="form-stack" onSubmit={(event) => { event.preventDefault(); verify.mutate() }}>
    {questions.map((question) => {
      const feedback = result?.feedback.find((row) => row.id === question.id)
      return <fieldset key={question.id} className="task-row">
        <legend className="font-semibold">{question.prompt}</legend>
        {question.options.map((option, index) => <label key={option} className="check-label">
          <input type="radio" name={String(question.id)} required value={index} checked={answers[question.id] === index} disabled={verify.isPending}
            onChange={() => { verify.reset(); setAnswers({ ...answers, [question.id]: index }) }} />{option}
        </label>)}
        {feedback && <p><Tag tone={feedback.correct ? 'good' : 'attention'}>{feedback.correct ? 'Correct' : 'Review'}</Tag> {feedback.explanation}</p>}
      </fieldset>
    })}
    {result && <p role="status">{result.correct} of {result.total} correct.</p>}
    <div><button className="button secondary" disabled={verify.isPending || questions.some((question) => answers[question.id] === undefined)}>Check answers</button></div>
  </form>
}

export function SkillQuiz() {
  const catalogue = useData<{ id: number; name: string; count: number }[]>('/skills/quizzes')
  const [skill, setSkill] = useState<number | null>(null)
  const quiz = useData<Question[]>(skill ? `/skills/${skill}/quiz` : null)
  return <Panel title="Optional knowledge check"><div className="stack">
    <p className="muted">Practice a concept before rating yourself. Your proficiency changes when you submit a self-assessment.</p>
    <DataState query={catalogue}>{(skills) => <Field label="Quiz skill"><select value={skill ?? ''} onChange={(event) => setSkill(Number(event.target.value) || null)}>
      <option value="">Choose a practice quiz</option>{skills.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.count})</option>)}
    </select></Field>}</DataState>
    <DataState query={quiz}>{(questions) => skill && <Questions key={skill} id={skill} questions={questions} />}</DataState>
  </div></Panel>
}
