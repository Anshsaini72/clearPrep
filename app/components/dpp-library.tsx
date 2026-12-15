"use client";

import { useEffect, useState } from "react";
import { readApiResponse } from "../lib/api-response";
import { normalizeResourceTitle, type LibraryDocument } from "../lib/library-resources";

type DppQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

type DppQuiz = {
  id: string;
  title: string;
  module: string;
  subject: string;
  minutes: number;
  questions: DppQuestion[];
};

export default function DppLibrary() {
  const [quizzes, setQuizzes] = useState<DppQuiz[]>([]);
  const [documents, setDocuments] = useState<LibraryDocument[]>([]);
  const [error, setError] = useState("");
  const [activeQuiz, setActiveQuiz] = useState<DppQuiz | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [activeSubject, setActiveSubject] = useState("All");

  useEffect(() => {
    fetch("/api/library")
      .then((response) => readApiResponse<{ quizzes: DppQuiz[]; documents: LibraryDocument[] }>(response))
      .then((data: { quizzes: DppQuiz[]; documents: LibraryDocument[] }) => {
        setQuizzes(data.quizzes);
        setDocuments(data.documents);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "The DPP library could not be loaded."));
  }, []);

  function beginQuiz(quiz: DppQuiz) {
    setActiveQuiz(quiz);
    setStep(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
    setRemainingSeconds(quiz.minutes * 60);
  }

  useEffect(() => {
    if (!activeQuiz || finished || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, finished, remainingSeconds]);

  useEffect(() => {
    if (!activeQuiz || finished || remainingSeconds !== 0) return;
    setScore((current) => current + (answered && selected === activeQuiz.questions[step]?.correctIndex ? 1 : 0));
    setFinished(true);
  }, [activeQuiz, answered, finished, remainingSeconds, selected, step]);

  function formatRemaining(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  function advanceQuiz() {
    if (!activeQuiz) return;
    if (!answered) {
      setAnswered(true);
      return;
    }
    const nextScore = score + (selected === activeQuiz.questions[step].correctIndex ? 1 : 0);
    setScore(nextScore);
    if (step === activeQuiz.questions.length - 1) {
      setFinished(true);
      return;
    }
    setStep((current) => current + 1);
    setSelected(null);
    setAnswered(false);
  }

  const question = activeQuiz?.questions[step];
  const quizDocuments = quizzes.map((quiz) => documents.find((document) => (
    document.module === quiz.module
    && normalizeResourceTitle(document.title) === normalizeResourceTitle(quiz.title)
  )));
  const quizDocumentIds = new Set(quizDocuments.flatMap((document) => document ? [document.id] : []));
  const subjects = ["All", "HTML", "CSS", "JavaScript", "General"];
  const visibleQuizzes = quizzes.filter((quiz) => activeSubject === "All" || (quiz.subject || "General") === activeSubject);
  const visibleDocuments = documents.filter((document) => (
    !quizDocumentIds.has(document.id)
    && (activeSubject === "All" || (document.subject || "General") === activeSubject)
  ));

  return (
    <>
      <section className="dpp-public-section" id="dpp-library">
        <div className="section-heading">
          <div><span className="eyebrow">DAILY PRACTICE</span><h2>Daily practice, all in one place.</h2><p>Try a DPP quiz or open a practice PDF from your course team.</p></div>
          <span className="dpp-public-count">{quizzes.length + documents.length} resources</span>
        </div>
        <div className="dpp-subject-tabs" role="group" aria-label="Filter DPP subjects">
          {subjects.map((subject) => <button key={subject} type="button" className={activeSubject === subject ? "active" : ""} onClick={() => setActiveSubject(subject)}>{subject}</button>)}
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <div className="dpp-public-grid">
          {visibleQuizzes.map((quiz) => <article className="dpp-public-card" key={quiz.id}>
            <span className="dpp-public-kind">{quiz.subject || "General"} DPP · {quiz.questions.length} QUESTIONS</span>
            <h3>{quiz.title}</h3>
            <p>{quiz.module}</p>
            <div className="dpp-public-card-bottom">
              <small>{quiz.minutes} min</small>
              <div className="dpp-card-actions">
                <button className="text-button" disabled={quiz.questions.length === 0} onClick={() => beginQuiz(quiz)}>Start quiz <span aria-hidden="true">→</span></button>
                {documents.find((document) => document.module === quiz.module && normalizeResourceTitle(document.title) === normalizeResourceTitle(quiz.title)) && <a className="text-button" href={documents.find((document) => document.module === quiz.module && normalizeResourceTitle(document.title) === normalizeResourceTitle(quiz.title))?.url} target="_blank" rel="noreferrer">Open PDF <span aria-hidden="true">↗</span></a>}
              </div>
            </div>
          </article>)}
          {visibleDocuments.map((document) => <article className="dpp-public-card dpp-document-card" key={document.id}>
            <span className="dpp-public-kind">{document.type === "DPP_PDF" ? "DPP PDF" : "MOCK TEST PDF"}</span>
            <h3>{document.title}</h3>
            <p>{document.module}</p>
            <div className="dpp-public-card-bottom"><small>PDF · {document.fileName}</small><a className="text-button" href={document.url} target="_blank" rel="noreferrer">Open PDF <span aria-hidden="true">↗</span></a></div>
          </article>)}
          {!error && quizzes.length === 0 && documents.length === 0 && <div className="dpp-empty">New DPP quizzes and PDFs will appear here when published by your course team.</div>}
        </div>
      </section>
      {activeQuiz && question && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveQuiz(null); }}>
        <section className="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="dpp-quiz-title">
          <div className="quiz-modal-head"><span className="eyebrow">{activeQuiz.title}</span><button className="icon-button" onClick={() => setActiveQuiz(null)} aria-label="Close quiz">×</button></div>
          {!finished ? <>
            <div className="quiz-progress-copy"><span>Question {step + 1} of {activeQuiz.questions.length}</span><span className="quiz-running-time" role="timer" aria-live="off">{formatRemaining(remainingSeconds)} remaining</span></div>
            <div className="progress-track"><span style={{ width: `${((step + 1) / activeQuiz.questions.length) * 100}%` }} /></div>
            <h2 id="dpp-quiz-title">{question.prompt}</h2>
            <div className="answer-list">{question.options.map((option, index) => <button key={`${question.id}-${index}`} disabled={answered} className={`answer-option ${selected === index ? "selected" : ""} ${answered && index === question.correctIndex ? "correct" : ""} ${answered && selected === index && index !== question.correctIndex ? "incorrect" : ""}`} onClick={() => setSelected(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{option}</button>)}</div>
            <div className="quiz-footer"><span>{answered ? question.explanation || (selected === question.correctIndex ? "Correct answer." : "Review the correct answer and keep practicing.") : "Choose the best answer."}</span><button className="button button-primary" disabled={selected === null} onClick={advanceQuiz}>{answered ? (step === activeQuiz.questions.length - 1 ? "Finish quiz" : "Next question") : "Check answer"} <span>→</span></button></div>
          </> : <div className="quiz-result"><div className="result-icon">✓</div><span className="eyebrow">DPP COMPLETE</span><h2 id="dpp-quiz-title">Nice work!</h2><p>You got <strong>{score} out of {activeQuiz.questions.length}</strong> questions right.</p><button className="button button-primary" onClick={() => setActiveQuiz(null)}>Back to library</button></div>}
        </section>
      </div>}
    </>
  );
}
