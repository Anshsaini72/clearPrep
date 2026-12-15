"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import AdminGate from "./admin-gate";
import DppLibrary from "./dpp-library";
import { readApiResponse } from "../lib/api-response";
import {
  initialQuestions,
  initialTests,
  moduleOptions,
  readQuestions,
  readTests,
  writeQuestions,
  writeTests,
  type MockQuestion,
  type MockTest,
} from "../lib/mock-tests";

export default function AdminPage() {
  const [tests, setTests] = useState(initialTests);
  const [questions, setQuestions] = useState(initialQuestions);
  const [loaded, setLoaded] = useState(false);
  const [attemptCounts, setAttemptCounts] = useState<Record<string, number>>({});
  const [section, setSection] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<MockQuestion | null>(null);
  const [selectedQuestionTestId, setSelectedQuestionTestId] = useState(initialTests[0].id);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedTests = readTests();
        setTests(savedTests);
        setQuestions(readQuestions());
        setLoaded(true);
        setSelectedQuestionTestId(savedTests[0]?.id ?? "");
        fetch("/api/mock-test-attempts")
          .then((response) => readApiResponse<{ counts: Record<string, number> }>(response))
          .then((data) => setAttemptCounts(data.counts))
          .catch((loadError: unknown) => {
            console.error("Could not load mock test attempt counts.", loadError);
          });
      } catch (loadError) {
        console.error("Could not load saved practice tests.", loadError);
        setError("Saved test data could not be read. Clear this site's saved data to restore the starter tests.");
        setLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function persist(nextTests: MockTest[]) {
    try {
      writeTests(nextTests);
      setTests(nextTests);
      setError("");
      return true;
    } catch (saveError) {
      console.error("Could not save practice tests.", saveError);
      setError("Your changes could not be saved in this browser. Check storage settings and try again.");
      return false;
    }
  }

  function persistQuestions(nextQuestions: MockQuestion[]) {
    try {
      writeQuestions(nextQuestions);
      const testsWithQuestions = new Set(nextQuestions.map((question) => question.testId));
      const nextTests = tests.map((test) => test.published && !testsWithQuestions.has(test.id)
        ? { ...test, published: false }
        : test);
      writeTests(nextTests);
      setQuestions(nextQuestions);
      setTests(nextTests);
      setError("");
      return true;
    } catch (saveError) {
      console.error("Could not save mock test questions.", saveError);
      setError("Question changes could not be saved in this browser. Check storage settings and try again.");
      return false;
    }
  }

  function addTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newTest: MockTest = {
      id: `test-${Date.now()}`,
      title: String(formData.get("title")).trim(),
      module: String(formData.get("module")),
      minutes: Number(formData.get("minutes")),
      attempts: 0,
      published: false,
    };
    if (!newTest.title || newTest.minutes < 1) {
      setError("Enter a title and a positive test duration.");
      return;
    }
    if (persist([newTest, ...tests])) {
      setShowForm(false);
      event.currentTarget.reset();
    }
  }

  function updateTest(id: string, patch: Partial<MockTest>) {
    if (patch.published && questions.filter((question) => question.testId === id).length === 0) {
      setError("Add at least one question before publishing this test.");
      return;
    }
    persist(tests.map((test) => test.id === id ? { ...test, ...patch } : test));
  }

  function removeTest(test: MockTest) {
    if (window.confirm(`Delete “${test.title}”? This cannot be undone.`)) {
      const nextQuestions = questions.filter((question) => question.testId !== test.id);
      try {
        writeQuestions(nextQuestions);
        const nextTests = tests.filter((item) => item.id !== test.id);
        writeTests(nextTests);
        setQuestions(nextQuestions);
        setTests(nextTests);
        setSelectedQuestionTestId(nextTests[0]?.id ?? "");
        setError("");
      } catch (saveError) {
        console.error("Could not delete the mock test and its questions.", saveError);
        setError("The test could not be deleted. Check browser storage and try again.");
      }
    }
  }

  function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const prompt = String(formData.get("prompt")).trim();
    const options = [0, 1, 2, 3].map((index) => String(formData.get(`option-${index}`)).trim());
    const correctIndex = Number(formData.get("correctIndex"));
    const explanation = String(formData.get("explanation")).trim();
    if (!prompt || options.some((option) => !option) || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      setError("Add a question, four answer choices, and choose the correct answer.");
      return;
    }

    const question: MockQuestion = {
      id: editingQuestion?.id ?? `question-${Date.now()}`,
      testId: selectedQuestionTestId,
      prompt,
      options,
      correctIndex,
      explanation,
    };
    const nextQuestions = editingQuestion
      ? questions.map((item) => item.id === editingQuestion.id ? question : item)
      : [...questions, question];

    if (persistQuestions(nextQuestions)) {
      setShowQuestionForm(false);
      setEditingQuestion(null);
    }
  }

  function deleteQuestion(question: MockQuestion) {
    if (window.confirm("Delete this question from the mock test?")) {
      persistQuestions(questions.filter((item) => item.id !== question.id));
    }
  }

  function openQuestionForm(question: MockQuestion | null = null) {
    setEditingQuestion(question);
    setShowQuestionForm(true);
  }

  const publishedCount = tests.filter((test) => test.published).length;
  const totalAttempts = Object.values(attemptCounts).reduce((sum, count) => sum + count, 0);
  const questionCounts = Object.fromEntries(tests.map((test) => [
    test.id,
    questions.filter((question) => question.testId === test.id).length,
  ]));
  const selectedQuestions = questions.filter((question) => question.testId === selectedQuestionTestId);

  return <AdminGate>
    <main className="admin-shell flex min-h-screen bg-[#f7f8f7]">
      <aside className="admin-sidebar fixed inset-y-0 left-0 flex w-[230px] flex-col bg-white">
        <Link href="/" className="admin-brand"><span className="brand-mark">c</span><span>clearprep<span className="brand-dot">.</span></span></Link>
        <div className="admin-workspace"><span className="workspace-avatar">C</span><span><strong>ClearPrep</strong><small>Learning workspace</small></span><span className="workspace-chevron">⌄</span></div>
        <span className="sidebar-label">WORKSPACE</span>
        <nav className="admin-nav" aria-label="Admin navigation">
          {[["Overview", "▦"], ["Mock tests", "▤"], ["Question bank", "☷"], ["DPP & PDFs", "▧"], ["Settings", "⚙"]].map(([label, icon]) => <button key={label} className={section === label ? "selected" : ""} onClick={() => setSection(label)}><span className="admin-nav-icon">{icon}</span>{label}{label === "Mock tests" && <span className="nav-count">{tests.length}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom"><div className="support-card"><span className="support-icon">✳</span><strong>Need a hand?</strong><p>Keep your practice library organized from here.</p><button onClick={() => setSection("Settings")}>Workspace settings <span>→</span></button></div><Link href="/" className="back-to-site"><span>↖</span> View learner site</Link><div className="admin-profile"><span className="profile-avatar">AD</span><span><strong>Site administrator</strong><small>Admin workspace</small></span><button aria-label="Account options">···</button></div></div>
      </aside>

      <div className="admin-main ml-[230px] w-[calc(100%-230px)]">
        <header className="admin-topbar sticky top-0 z-[2] flex items-center justify-between bg-white"><div className="breadcrumb"><span>Workspace</span><span>/</span><strong>{section}</strong></div><div className="admin-top-actions"><span className="saved-indicator"><i /> Changes save on this device</span><Link className="button button-outline small-button" href="/">View site <span>↗</span></Link></div></header>
        <div className="admin-content mx-auto w-full max-w-[1130px]">
          <div className="admin-title-row"><div><span className="eyebrow">YOUR LEARNING WORKSPACE</span><h1>{section === "Overview" ? "Good morning, Admin." : section}</h1><p>{section === "Overview" ? "Here's a little snapshot of your exam prep library." : section === "Mock tests" ? "Create, update, and publish practice tests for your learners." : section === "Question bank" ? "Keep your questions organized for upcoming practice sets." : section === "DPP & PDFs" ? "Build daily practice quizzes and publish course PDFs." : "Manage your learning workspace preferences."}</p></div>{section !== "DPP & PDFs" && <button className="button button-primary" onClick={() => setShowForm(true)}>＋ Create mock test</button>}</div>
          {error && <div className="admin-error" role="alert">{error}</div>}
          {!loaded && <div className="admin-loading">Loading your workspace…</div>}
          {section === "Overview" && loaded && <>
            <div className="admin-metrics">
              <article className="metric-card"><div className="metric-card-head"><span>Total mock tests</span><span className="metric-icon mint">▤</span></div><strong>{tests.length.toString().padStart(2, "0")}</strong><small>Across all learning modules</small><span className="metric-decoration">↗</span></article>
              <article className="metric-card"><div className="metric-card-head"><span>Published tests</span><span className="metric-icon lavender">◉</span></div><strong>{publishedCount.toString().padStart(2, "0")}</strong><small>Visible on the learner site</small><span className="metric-decoration">✳</span></article>
              <article className="metric-card"><div className="metric-card-head"><span>Total attempts</span><span className="metric-icon peach">⌁</span></div><strong>{totalAttempts.toLocaleString()}</strong><small>Across your practice library</small><span className="metric-decoration">↗</span></article>
            </div>
            <section className="admin-panel">
              <div className="admin-panel-head"><div><h2>Recent mock tests</h2><p>A quick look at your practice library.</p></div><button className="text-button" onClick={() => setSection("Mock tests")}>Manage tests <span>→</span></button></div>
              <TestTable tests={tests.slice(0, 5)} questionCounts={questionCounts} attemptCounts={attemptCounts} onToggle={(test) => updateTest(test.id, { published: !test.published })} onDelete={removeTest} />
            </section>
            <section className="admin-tip"><span className="tip-mark">✦</span><div><strong>A little tip for your learners</strong><p>Published tests appear instantly in the public practice library. Drafts stay here until you’re ready to share.</p></div><button onClick={() => setSection("Mock tests")}>Got it</button></section>
          </>}
          {section === "Mock tests" && loaded && <section className="admin-panel full-panel"><div className="admin-panel-head"><div><h2>All mock tests <span className="inline-count">{tests.length}</span></h2><p>Manage tests and the questions in each test.</p></div><button className="button button-outline small-button" onClick={() => setShowForm(true)}>＋ Add a test</button></div><TestTable tests={tests} questionCounts={questionCounts} attemptCounts={attemptCounts} onToggle={(test) => updateTest(test.id, { published: !test.published })} onDelete={removeTest} /></section>}
          {section === "Question bank" && loaded && <section className="admin-panel question-manager">
            <div className="question-manager-head">
              <div><h2>Questions in mock tests</h2><p>Add, edit, or remove questions and their answer choices.</p></div>
              <button className="button button-primary small-button" disabled={tests.length === 0} onClick={() => openQuestionForm()}>＋ Add question</button>
            </div>
            <div className="question-filter-row">
              <label htmlFor="question-test">Mock test</label>
              <select id="question-test" value={selectedQuestionTestId} onChange={(event) => setSelectedQuestionTestId(event.target.value)}>
                {tests.map((test) => <option key={test.id} value={test.id}>{test.title}</option>)}
              </select>
              <span className="question-total">{selectedQuestions.length} {selectedQuestions.length === 1 ? "question" : "questions"}</span>
            </div>
            {selectedQuestions.length === 0 ? <div className="table-empty"><span>☷</span><strong>No questions in this test yet</strong><p>Add the first question to build this test.</p></div> : <div className="question-list">
              {selectedQuestions.map((question, index) => <article className="question-item" key={question.id}>
                <div className="question-item-top"><span className="question-number">QUESTION {String(index + 1).padStart(2, "0")}</span><div className="question-actions"><button onClick={() => openQuestionForm(question)}>Edit</button><button onClick={() => deleteQuestion(question)}>Delete</button></div></div>
                <h3>{question.prompt}</h3>
                <div className="question-options">{question.options.map((option, optionIndex) => <span className={optionIndex === question.correctIndex ? "answer-key" : ""} key={`${question.id}-${optionIndex}`}><b>{String.fromCharCode(65 + optionIndex)}</b>{option}{optionIndex === question.correctIndex && <small>Correct answer</small>}</span>)}</div>
                {question.explanation && <p className="question-explanation"><strong>Explanation:</strong> {question.explanation}</p>}
              </article>)}
            </div>}
          </section>}
          {section === "DPP & PDFs" && loaded && <DppLibrary />}
          {section === "Settings" && loaded && <section className="admin-panel settings-panel"><span className="eyebrow">WORKSPACE PREFERENCES</span><h2>Keep your study space focused.</h2><p>ClearPrep is ad-free by design. Learner-facing practice tests come from your published test list.</p><div className="setting-row"><span><strong>Public test catalog</strong><small>Only published mock tests appear to learners.</small></span><span className="setting-enabled"><i /> Enabled</span></div><div className="setting-row"><span><strong>Practice content storage</strong><small>DPP quizzes and PDFs use the shared PostgreSQL database.</small></span><span className="setting-enabled local-label">PostgreSQL</span></div><Link href="/" className="button button-outline small-button">Return to learner site <span>↗</span></Link></section>}
          <footer className="admin-footer"><span>ClearPrep workspace</span><span>Ad-free learning, by design.</span></footer>
        </div>
      </div>

      {showForm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
        <div className="admin-modal-head"><div><span className="eyebrow">PRACTICE LIBRARY</span><h2 id="create-title">Create a mock test</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form">×</button></div>
        <form className="test-form" onSubmit={addTest}>
          <label>Test title<input name="title" placeholder="e.g. Web Design · Practice Set 02" required maxLength={70} /></label>
          <label>Learning module<select name="module" defaultValue={moduleOptions[0]}>{moduleOptions.map((module) => <option key={module}>{module}</option>)}</select></label>
          <label>Duration (minutes)<input name="minutes" type="number" defaultValue={45} min={1} max={300} required /></label>
          <p className="form-note">Your new test starts as a draft. Add questions from the Question bank, then publish it for learners.</p>
          <div className="form-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-primary">Create draft <span>→</span></button></div>
        </form>
      </section></div>}
      {showQuestionForm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setShowQuestionForm(false); setEditingQuestion(null); } }}><section className="admin-modal question-modal" role="dialog" aria-modal="true" aria-labelledby="question-form-title">
        <div className="admin-modal-head"><div><span className="eyebrow">QUESTION BANK</span><h2 id="question-form-title">{editingQuestion ? "Edit question" : "Add a question"}</h2></div><button className="icon-button" onClick={() => { setShowQuestionForm(false); setEditingQuestion(null); }} aria-label="Close form">×</button></div>
        <form className="test-form" onSubmit={saveQuestion}>
          <label>Question<textarea name="prompt" defaultValue={editingQuestion?.prompt ?? ""} placeholder="Write the question..." required maxLength={500} rows={3} /></label>
          <fieldset className="answer-choice-fieldset"><legend>Answer choices <span>Choose the correct answer</span></legend>
            {[0, 1, 2, 3].map((index) => <label className="answer-choice-input" key={index}><input type="radio" name="correctIndex" value={index} defaultChecked={editingQuestion ? editingQuestion.correctIndex === index : index === 0} /><span className="answer-letter">{String.fromCharCode(65 + index)}</span><input aria-label={`Answer choice ${String.fromCharCode(65 + index)}`} name={`option-${index}`} defaultValue={editingQuestion?.options[index] ?? ""} placeholder={`Choice ${String.fromCharCode(65 + index)}`} required maxLength={200} /></label>)}
          </fieldset>
          <label>Explanation <span className="optional-label">Optional</span><textarea name="explanation" defaultValue={editingQuestion?.explanation ?? ""} placeholder="Explain why this answer is correct..." rows={2} maxLength={500} /></label>
          <div className="form-actions"><button type="button" className="button button-outline" onClick={() => { setShowQuestionForm(false); setEditingQuestion(null); }}>Cancel</button><button type="submit" className="button button-primary">{editingQuestion ? "Save changes" : "Add question"} <span>→</span></button></div>
        </form>
      </section></div>}
    </main>
  </AdminGate>;
}

function TestTable({ tests, questionCounts, attemptCounts, onToggle, onDelete }: { tests: MockTest[]; questionCounts: Record<string, number>; attemptCounts: Record<string, number>; onToggle: (test: MockTest) => void; onDelete: (test: MockTest) => void }) {
  if (tests.length === 0) return <div className="table-empty"><span>▤</span><strong>No practice tests yet</strong><p>Create your first mock test to start building the library.</p></div>;
  return <div className="table-scroll"><table className="tests-table"><thead><tr><th>MOCK TEST</th><th>MODULE</th><th>QUESTIONS</th><th>ATTEMPTS</th><th>STATUS</th><th aria-label="Actions" /></tr></thead><tbody>
    {tests.map((test) => <tr key={test.id}><td><div className="table-title"><span className="table-file-icon">▤</span><span><strong>{test.title}</strong><small>{test.minutes} min · Practice test</small></span></div></td><td><span className="table-module">{test.module.replace(" & Network Basics", "").replace(" & Publishing", "")}</span></td><td>{questionCounts[test.id] ?? 0}</td><td>{(attemptCounts[test.id] ?? 0).toLocaleString()}</td><td><span className={`status-pill ${test.published ? "published" : "draft"}`}><i />{test.published ? "Published" : "Draft"}</span></td><td><div className="row-actions"><button onClick={() => onToggle(test)} aria-label={test.published ? "Unpublish test" : "Publish test"} title={test.published ? "Move to draft" : "Publish test"}>{test.published ? "↘" : "↗"}</button><button onClick={() => onDelete(test)} aria-label="Delete test" title="Delete test">×</button></div></td></tr>)}
  </tbody></table></div>;
}
