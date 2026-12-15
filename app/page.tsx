"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import DppLibrary from "./components/dpp-library";
import { readApiResponse } from "./lib/api-response";
import { normalizeResourceTitle, type LibraryDocument } from "./lib/library-resources";
import { initialQuestions, initialTests, readQuestions, readTests, type MockQuestion, type MockTest } from "./lib/mock-tests";

const modules = [
  { name: "IT Tools & Network Basics", short: "IT Tools", code: "M1", color: "mint", icon: "▦", detail: "Computer basics, office tools & networking" },
  { name: "Web Designing & Publishing", short: "Web Design", code: "M2", color: "lavender", icon: "⌘", detail: "HTML, CSS, JavaScript & web publishing" },
  { name: "Programming & Problem Solving", short: "Python", code: "M3", color: "peach", icon: "⌁", detail: "Build logic and solve problems with Python" },
];

function Logo() {
  return <Link href="/" className="brand" aria-label="ClearPrep home"><span className="brand-mark">c</span><span>clearprep<span className="brand-dot">.</span></span></Link>;
}

function TestCard({ test, questionCount, attemptCount, pdf, onStart }: { test: MockTest; questionCount: number; attemptCount: number; pdf?: LibraryDocument; onStart: (test: MockTest) => void }) {
  const courseModule = modules.find((item) => item.name === test.module) ?? modules[0];
  return (
    <article className="test-card">
      <div className="test-card-top">
        <span className={`module-chip ${courseModule.color}`}>{courseModule.code}</span>
        <span className="level-chip">Mock test</span>
      </div>
      <h3>{test.title}</h3>
      <p className="test-module">{test.module}</p>
      <div className="test-meta"><span>◷ &nbsp;{test.minutes} min</span><span>▤ &nbsp;{questionCount} questions</span></div>
      <div className="test-card-bottom">
        <span className="attempt-count">{attemptCount.toLocaleString()} attempts</span>
        <div className="test-card-actions">
          <button className="text-button" disabled={questionCount === 0} onClick={() => onStart(test)}>{questionCount === 0 ? "Questions coming soon" : "Start test"} <span aria-hidden="true">→</span></button>
          {pdf && <a className="text-button" href={pdf.url} target="_blank" rel="noreferrer">Open PDF <span aria-hidden="true">↗</span></a>}
        </div>
      </div>
    </article>
  );
}

function QuizModal({ test, questions, onClose, onAttemptRecorded }: { test: MockTest; questions: MockQuestion[]; onClose: () => void; onAttemptRecorded: (testId: string, count: number) => void }) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(test.minutes * 60);
  const recordedAttempt = useRef(false);
  const question = questions[step];

  useEffect(() => {
    setRemainingSeconds(test.minutes * 60);
  }, [test.id, test.minutes]);

  useEffect(() => {
    if (finished || remainingSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finished, remainingSeconds]);

  useEffect(() => {
    if (finished || remainingSeconds !== 0) return;
    setScore((current) => current + (answered && selected === question?.correctIndex ? 1 : 0));
    setFinished(true);
  }, [answered, finished, question?.correctIndex, remainingSeconds, selected]);

  function formatRemaining(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  useEffect(() => {
    if (!finished || recordedAttempt.current) return;
    recordedAttempt.current = true;

    fetch("/api/mock-test-attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testId: test.id, score, total: questions.length }),
    })
      .then((response) => readApiResponse<{ testId: string; count: number }>(response))
      .then((data) => onAttemptRecorded(data.testId, data.count))
      .catch((error: unknown) => {
        console.error("Could not record mock test attempt.", error);
      });
  }, [finished, onAttemptRecorded, questions.length, score, test.id]);

  function continueQuiz() {
    if (!answered) {
      setAnswered(true);
      return;
    }
    const nextScore = score + (selected === question.correctIndex ? 1 : 0);
    setScore(nextScore);
    if (step === questions.length - 1) {
      setFinished(true);
    } else {
      setStep(step + 1);
      setSelected(null);
      setAnswered(false);
    }
  }

  if (questions.length === 0) {
    return <div className="modal-backdrop"><section className="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quiz-title"><div className="quiz-modal-head"><span className="eyebrow">PRACTICE MODE</span><button className="icon-button" onClick={onClose} aria-label="Close test">×</button></div><div className="empty-state"><span>▤</span><h2 id="quiz-title">This test has no questions yet</h2><p>Check back after the course team adds questions.</p><button className="button button-outline" onClick={onClose}>Back to practice</button></div></section></div>;
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
        <div className="quiz-modal-head"><span className="eyebrow">PRACTICE MODE</span><button className="icon-button" onClick={onClose} aria-label="Close test">×</button></div>
        {!finished ? <>
          <div className="quiz-progress-copy"><span>Question {step + 1} of {questions.length}</span><span className="quiz-running-time" role="timer" aria-live="off">{formatRemaining(remainingSeconds)} remaining</span></div>
          <div className="progress-track"><span style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div>
          <h2 id="quiz-title">{question.prompt}</h2>
          <div className="answer-list">{question.options.map((option, index) => <button key={`${question.id}-${index}`} disabled={answered} className={`answer-option ${selected === index ? "selected" : ""} ${answered && index === question.correctIndex ? "correct" : ""} ${answered && selected === index && index !== question.correctIndex ? "incorrect" : ""}`} onClick={() => setSelected(index)}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{option}</button>)}</div>
          <div className="quiz-footer"><span>{answered ? question.explanation || (selected === question.correctIndex ? "Correct answer." : "Review the correct answer and keep practicing.") : "Your progress is saved on this device."}</span><button className="button button-primary" disabled={selected === null} onClick={continueQuiz}>{answered ? (step === questions.length - 1 ? "Finish test" : "Next question") : "Check answer"} <span>→</span></button></div>
        </> : <div className="quiz-result"><div className="result-icon">✓</div><span className="eyebrow">NICE WORK</span><h2 id="quiz-title">Practice complete</h2><p>You got <strong>{score} out of {questions.length}</strong> questions right.</p><button className="button button-primary" onClick={onClose}>Back to practice</button></div>}
      </section>
    </div>
  );
}

export default function Home() {
  const [tests, setTests] = useState(initialTests.filter((test) => test.published));
  const [activeFilter, setActiveFilter] = useState("All tests");
  const [query, setQuery] = useState("");
  const [showAllTests, setShowAllTests] = useState(false);
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [questions, setQuestions] = useState(initialQuestions);
  const [mockTestDocuments, setMockTestDocuments] = useState<LibraryDocument[]>([]);
  const [attemptCounts, setAttemptCounts] = useState<Record<string, number>>({});
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setTests(readTests().filter((test) => test.published));
        setQuestions(readQuestions());
      } catch (error) {
        console.error("Could not load saved practice content.", error);
        setLoadError("Saved practice tests or questions could not be loaded. Please clear this site’s saved data and try again.");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    fetch("/api/library")
      .then((response) => readApiResponse<{ documents: LibraryDocument[] }>(response))
      .then((data) => setMockTestDocuments(data.documents.filter((document) => document.type === "MOCK_TEST_PDF")))
      .catch((error: unknown) => {
        console.error("Could not load mock test PDFs.", error);
      });
  }, []);

  useEffect(() => {
    fetch("/api/mock-test-attempts")
      .then((response) => readApiResponse<{ counts: Record<string, number> }>(response))
      .then((data) => setAttemptCounts(data.counts))
      .catch((error: unknown) => {
        console.error("Could not load mock test attempt counts.", error);
      });
  }, []);

  function recordAttempt(testId: string, count: number) {
    setAttemptCounts((current) => ({ ...current, [testId]: count }));
  }

  const filteredTests = useMemo(() => tests.filter((test) => {
    const matchesFilter = activeFilter === "All tests" || test.module === activeFilter;
    const matchesSearch = `${test.title} ${test.module}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesSearch;
  }), [activeFilter, query, tests]);
  const activeQuestions = activeTest ? questions.filter((question) => question.testId === activeTest.id) : [];
  const testDocuments = tests.map((test) => mockTestDocuments.find((document) => (
    document.module === test.module
    && normalizeResourceTitle(document.title) === normalizeResourceTitle(test.title)
  )));

  return (
    <main className="min-h-screen bg-white text-[#1d2925]">
      <header className="site-header sticky top-0 z-10">
        <div className="header-inner mx-auto flex w-full max-w-[1190px] items-center justify-between px-8"><Logo />
          <nav className="main-nav" aria-label="Main navigation"><a href="#modules">Modules</a><a href="#dpp-library">DPP & PDFs</a><a href="#practice">Mock tests</a><a href="#how-it-works">How it works</a></nav>
          <div className="header-actions"><a className="login-link" href="#practice">Explore tests</a><a className="button button-dark header-cta" href="#practice">Start learning <span>↗</span></a><button className="menu-toggle" aria-label="Open menu" onClick={() => document.querySelector(".main-nav")?.classList.toggle("nav-open")}>☰</button></div>
        </div>
      </header>

      <section className="hero bg-[#f6f7f3]">
        <div className="hero-inner mx-auto grid w-full max-w-[1190px] items-center px-8">
          <div className="hero-copy">
            <div className="hero-label"><span className="live-dot" /> MADE FOR YOUR O LEVEL JOURNEY</div>
            <h1>One clear path<br />to <span>exam ready.</span></h1>
            <p className="hero-description">Focused practice, helpful explanations, and a little more confidence with every question. Your NIELIT O Level prep starts here.</p>
            <div className="hero-actions"><a href="#practice" className="button button-primary">Explore mock tests <span>→</span></a><a href="#modules" className="play-link"><span className="play-icon">▶</span> Find your module</a></div>
            <div className="hero-proof"><div className="avatar-stack"><span>R</span><span>A</span><span>S</span><span>+</span></div><p><strong>Made for steady progress</strong><br />Practice at your own pace, anytime.</p></div>
          </div>
          <div className="hero-art" aria-label="Your weekly learning progress">
            <div className="art-glow" />
            <div className="study-card">
              <div className="study-card-head"><div><span className="eyebrow">YOUR STUDY SPACE</span><h2>Small steps add up.</h2></div><span className="sparkle">✳</span></div>
              <div className="weekly-label"><span>This week</span><span className="weekly-change">↑ 18%</span></div>
              <div className="chart-area"><div className="chart-y-labels"><span>12</span><span>8</span><span>4</span><span>0</span></div><div className="chart-content"><div className="chart-grid"><i /><i /><i /><i /></div><div className="chart-bars"><span style={{ height: "36%" }} /><span style={{ height: "58%" }} /><span style={{ height: "47%" }} /><span style={{ height: "76%" }} /><span style={{ height: "53%" }} /><span style={{ height: "88%" }} /><span className="bar-today" style={{ height: "67%" }} /></div><div className="chart-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div></div></div>
              <div className="study-card-foot"><span className="foot-icon">✓</span><span><strong>You&apos;re building a habit</strong><small>Keep your momentum going</small></span><span className="foot-arrow">↗</span></div>
            </div>
            <div className="float-note"><span className="float-note-icon">✦</span><span><strong>You&apos;ve got this.</strong><small>One question at a time.</small></span></div>
            <span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" />
          </div>
        </div>
        <div className="hero-bottom-line"><span>BUILT FOR NIELIT O LEVEL</span><span>STUDY SMARTER, NOT LONGER <span className="line-star">✳</span></span><span>YOUR PACE. YOUR PROGRESS.</span></div>
      </section>

      <section className="trust-strip" aria-label="Platform features"><div><span className="trust-icon mint">✓</span><span><strong>Exam-focused practice</strong><small>Stay on what matters</small></span></div><div><span className="trust-icon yellow">◷</span><span><strong>Learn at your pace</strong><small>Short sessions, big wins</small></span></div><div><span className="trust-icon lilac">◎</span><span><strong>Progress that feels good</strong><small>See how far you&apos;ve come</small></span></div><div><span className="trust-icon coral">♡</span><span><strong>Always ad-free</strong><small>Just you and your learning</small></span></div></section>

      <section className="section mx-auto w-full max-w-[1126px] px-0" id="modules">
        <div className="section-heading"><div><span className="eyebrow">YOUR COURSE MAP</span><h2>Pick up where you are.</h2><p>Choose a module to explore your practice options.</p></div><a className="section-link" href="#practice">Browse all tests <span>→</span></a></div>
        <div className="module-grid">{modules.map((module, index) => <a className="module-card" href="#practice" key={module.code} onClick={() => setActiveFilter(module.name)}>
          <div className="module-card-top"><span className={`module-icon ${module.color}`}>{module.icon}</span><span className="module-index">0{index + 1} / 04</span></div><h3>{module.short}</h3><p>{module.detail}</p><div className="module-card-bottom"><span>Explore module</span><span className="round-arrow">↗</span></div>
        </a>)}</div>
      </section>

      <DppLibrary />

      <section className="practice-section bg-[#f7f8f5]" id="practice">
        <div className="practice-inner mx-auto w-full max-w-[1126px]">
          <div className="section-heading practice-heading"><div><span className="eyebrow">PRACTICE THAT COUNTS</span><h2>Ready when you are.</h2><p>Get a feel for the exam, one question at a time.</p></div><div className="practice-stats"><strong>{tests.length.toString().padStart(2, "0")}</strong><span>practice sets<br />to explore</span></div></div>
          <div className="filter-toolbar"><div className="filter-tabs" role="group" aria-label="Filter practice tests">{["All tests", ...modules.map((module) => module.name)].map((filter) => <button key={filter} className={activeFilter === filter ? "active" : ""} onClick={() => { setActiveFilter(filter); setShowAllTests(false); }}>{filter === "All tests" ? filter : modules.find((module) => module.name === filter)?.short}</button>)}</div><label className="search-field"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => { setQuery(event.target.value); setShowAllTests(false); }} placeholder="Find a practice test..." aria-label="Search practice tests" /><kbd>⌘ K</kbd></label></div>
          {loadError && <p className="inline-error" role="alert">{loadError}</p>}
          {filteredTests.length > 0 ? <div className="test-grid">{(showAllTests ? filteredTests : filteredTests.slice(0, 4)).map((test) => <TestCard key={test.id} test={test} pdf={testDocuments[tests.indexOf(test)]} attemptCount={attemptCounts[test.id] ?? 0} questionCount={questions.filter((question) => question.testId === test.id).length} onStart={setActiveTest} />)}</div> : <div className="empty-state"><span>⌕</span><h3>No tests found</h3><p>Try a different search or module.</p><button className="text-button" onClick={() => { setQuery(""); setActiveFilter("All tests"); setShowAllTests(false); }}>Clear filters</button></div>}
          {filteredTests.length > 4 && !showAllTests && <div className="center-link"><button className="button button-outline" onClick={() => { setActiveFilter("All tests"); setQuery(""); setShowAllTests(true); }}>See all practice tests <span>→</span></button></div>}
          <p className="ad-free-note"><span>✦</span> A distraction-free space to focus on what matters.</p>
        </div>
      </section>

      <section className="how-section mx-auto w-full max-w-[1126px]" id="how-it-works">
        <div className="how-heading"><span className="eyebrow">A LITTLE STRUCTURE GOES A LONG WAY</span><h2>Good prep, made simple.</h2></div>
        <div className="steps-grid"><div className="step-card"><span className="step-number">01</span><span className="step-symbol mint">⌖</span><h3>Choose a module</h3><p>Start with the subject you&apos;re studying right now.</p></div><div className="step-card"><span className="step-number">02</span><span className="step-symbol lilac">✳</span><h3>Try a practice set</h3><p>Get comfortable with the format, without the pressure.</p></div><div className="step-card"><span className="step-number">03</span><span className="step-symbol peach">↗</span><h3>Notice your progress</h3><p>Review your answers and keep moving forward.</p></div></div>
      </section>

      <section className="closing-cta mx-auto flex max-w-[1126px] items-center justify-between rounded-xl bg-[#eaf1e9]"><div><span className="eyebrow">YOUR NEXT STEP IS A SMALL ONE</span><h2>Ready to give it a go?</h2><p>Your next study session is right here.</p></div><a href="#practice" className="button button-dark">Find a practice test <span>→</span></a><span className="cta-spark">✳</span></section>

      <footer className="site-footer mx-auto w-full max-w-[1126px]"><div className="footer-top flex items-center"><Logo /><p>A calmer way to prepare for your O Level exam.</p><div className="footer-links ml-auto flex"><a href="#modules">Modules</a><a href="#practice">Practice tests</a><Link href="/admin">Admin panel ↗</Link></div></div><div className="footer-bottom flex items-center justify-between"><span>© 2026 ClearPrep. Learn at your own pace.</span><span>Thoughtful practice. No distractions. made by ansh saini</span></div></footer>
      {activeTest && <QuizModal test={activeTest} questions={activeQuestions} onClose={() => setActiveTest(null)} onAttemptRecorded={recordAttempt} />}
    </main>
  );
}
