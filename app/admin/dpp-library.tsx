"use client";

import { useEffect, useState } from "react";
import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "../api/uploadthing/core";
import { readApiResponse } from "../lib/api-response";
import { dppSubjectOptions, moduleOptions } from "../lib/mock-tests";

const { useUploadThing } = generateReactHelpers<OurFileRouter>({ url: "/api/uploadthing" });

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
  published: boolean;
  questions: DppQuestion[];
};

type LibraryDocument = {
  id: string;
  title: string;
  module: string;
  subject: string;
  type: "DPP_PDF" | "MOCK_TEST_PDF";
  url: string;
  fileName: string;
};

type QuestionDraft = Omit<DppQuestion, "id">;

const emptyQuestion: QuestionDraft = {
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  explanation: "",
};

export default function DppLibrary() {
  const [quizzes, setQuizzes] = useState<DppQuiz[]>([]);
  const [documents, setDocuments] = useState<LibraryDocument[]>([]);
  const [title, setTitle] = useState("");
  const [module, setModule] = useState(moduleOptions[0]);
  const [subject, setSubject] = useState(dppSubjectOptions[0]);
  const [minutes, setMinutes] = useState(10);
  const [questions, setQuestions] = useState<QuestionDraft[]>([{ ...emptyQuestion, options: [...emptyQuestion.options] }]);
  const [uploadType, setUploadType] = useState<LibraryDocument["type"]>("DPP_PDF");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadModule, setUploadModule] = useState(moduleOptions[0]);
  const [uploadSubject, setUploadSubject] = useState(dppSubjectOptions[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingQuiz, setEditingQuiz] = useState<DppQuiz | null>(null);
  const [editingDocument, setEditingDocument] = useState<LibraryDocument | null>(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentModule, setDocumentModule] = useState(moduleOptions[0]);
  const [documentSubject, setDocumentSubject] = useState(dppSubjectOptions[0]);
  const [documentType, setDocumentType] = useState<LibraryDocument["type"]>("DPP_PDF");

  async function fetchLibrary() {
    const response = await fetch("/api/admin/library");
    return readApiResponse<{ quizzes: DppQuiz[]; documents: LibraryDocument[] }>(response);
  }

  async function loadLibrary() {
    const data = await fetchLibrary();
    setQuizzes(data.quizzes);
    setDocuments(data.documents);
  }

  useEffect(() => {
    fetchLibrary()
      .then((data) => {
        setQuizzes(data.quizzes);
        setDocuments(data.documents);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load the DPP library."))
      .finally(() => setLoading(false));
  }, []);

  const { startUpload, isUploading } = useUploadThing("pdfUploader", {
    onClientUploadComplete: async () => {
      setNotice("PDF uploaded successfully.");
      setUploadTitle("");
      await loadLibrary();
    },
    onUploadError: (uploadError) => setError(uploadError.message),
  });

  function updateQuestion(index: number, patch: Partial<QuestionDraft>) {
    setQuestions((current) => current.map((question, questionIndex) => questionIndex === index
      ? { ...question, ...patch }
      : question));
  }

  function updateOption(questionIndex: number, optionIndex: number, value: string) {
    const current = questions[questionIndex];
    updateQuestion(questionIndex, {
      options: current.options.map((option, index) => index === optionIndex ? value : option),
    });
  }

  async function createQuiz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/library", {
        method: editingQuiz ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingQuiz
          ? { kind: "quiz", id: editingQuiz.id, title, module, subject, minutes, questions }
          : { title, module, subject, minutes, questions }),
      });
      const data = await readApiResponse<DppQuiz>(response);
      setQuizzes((current) => editingQuiz
        ? current.map((quiz) => quiz.id === data.id ? data : quiz)
        : [data, ...current]);
      setTitle("");
      setMinutes(10);
      setQuestions([{ ...emptyQuestion, options: [...emptyQuestion.options] }]);
      setEditingQuiz(null);
      setNotice(editingQuiz ? "DPP quiz updated." : "DPP quiz created and published.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this DPP quiz.");
    } finally {
      setSaving(false);
    }
  }

  function editQuiz(quiz: DppQuiz) {
    setEditingQuiz(quiz);
    setTitle(quiz.title);
    setModule(quiz.module);
    setSubject(quiz.subject || "General");
    setMinutes(quiz.minutes);
    setQuestions(quiz.questions.map((question) => ({
      prompt: question.prompt,
      options: [...question.options],
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    })));
    setError("");
    setNotice("");
    window.requestAnimationFrame(() => document.querySelector(".dpp-form-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function cancelQuizEdit() {
    setEditingQuiz(null);
    setTitle("");
    setMinutes(10);
    setModule(moduleOptions[0]);
    setSubject(dppSubjectOptions[0]);
    setQuestions([{ ...emptyQuestion, options: [...emptyQuestion.options] }]);
  }

  function editDocument(document: LibraryDocument) {
    setEditingDocument(document);
    setDocumentTitle(document.title);
    setDocumentModule(document.module);
    setDocumentSubject(document.subject || "General");
    setDocumentType(document.type);
  }

  async function saveDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingDocument) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/library", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "document",
          id: editingDocument.id,
          title: documentTitle,
          module: documentModule,
          subject: documentSubject,
          type: documentType,
        }),
      });
      const data = await readApiResponse<LibraryDocument>(response);
      setDocuments((current) => current.map((document) => document.id === data.id ? data : document));
      setEditingDocument(null);
      setNotice("PDF details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update the PDF.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadPdf(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setNotice("");
    try {
      const result = await startUpload([file], { title: uploadTitle, module: uploadModule, subject: uploadSubject, type: uploadType });
      if (!result?.length) setError("Upload did not complete. Please try again.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload the PDF.");
    } finally {
      event.target.value = "";
    }
  }

  async function deleteItem(kind: "quiz" | "document", id: string) {
    if (!window.confirm("Remove this item from the library?")) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/library", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id }),
      });
      await readApiResponse<{ deleted: boolean }>(response);
      if (kind === "quiz") setQuizzes((current) => current.filter((quiz) => quiz.id !== id));
      else setDocuments((current) => current.filter((document) => document.id !== id));
      setNotice("Item removed.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not remove this item.");
    }
  }

  return (
    <div className="dpp-library">
      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="dpp-notice" role="status">{notice}</p>}
      <section className="admin-panel dpp-form-panel">
        <div className="admin-panel-head"><div><h2>{editingQuiz ? "Edit DPP quiz" : "Create a DPP quiz"}</h2><p>{editingQuiz ? "Update the quiz details and questions." : "Add a short practice quiz with one or more questions."}</p></div>{editingQuiz && <button type="button" className="button button-outline small-button" onClick={cancelQuizEdit}>Cancel edit</button>}</div>
        <form className="test-form dpp-quiz-form" onSubmit={createQuiz}>
          <div className="form-row">
            <label>Quiz title<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={100} placeholder="e.g. DPP 01 — Computer basics" /></label>
            <label>Module<select value={module} onChange={(event) => setModule(event.target.value)}>{moduleOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value)}>{dppSubjectOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          </div>
          <label>Duration (minutes)<input type="number" value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} min={1} max={300} required /></label>
          {questions.map((question, index) => <fieldset className="dpp-question-form" key={index}>
            <legend>Question {index + 1}{questions.length > 1 && <button type="button" className="dpp-remove-question" onClick={() => setQuestions((current) => current.filter((_, questionIndex) => questionIndex !== index))}>Remove</button>}</legend>
            <label>Question<textarea value={question.prompt} onChange={(event) => updateQuestion(index, { prompt: event.target.value })} required maxLength={500} rows={2} placeholder="Write the question..." /></label>
            <div className="dpp-choice-grid">
              {question.options.map((option, optionIndex) => <label className="dpp-choice" key={optionIndex}>
                <input type="radio" name={`correct-${index}`} checked={question.correctIndex === optionIndex} onChange={() => updateQuestion(index, { correctIndex: optionIndex })} aria-label={`Set choice ${String.fromCharCode(65 + optionIndex)} as correct`} />
                <span>{String.fromCharCode(65 + optionIndex)}</span>
                <input value={option} onChange={(event) => updateOption(index, optionIndex, event.target.value)} required maxLength={200} placeholder={`Choice ${String.fromCharCode(65 + optionIndex)}`} aria-label={`Question ${index + 1}, choice ${String.fromCharCode(65 + optionIndex)}`} />
              </label>)}
            </div>
            <label>Explanation <span className="optional-label">Optional</span><textarea value={question.explanation} onChange={(event) => updateQuestion(index, { explanation: event.target.value })} maxLength={500} rows={2} placeholder="Explain the answer..." /></label>
          </fieldset>)}
          <button type="button" className="button button-outline small-button dpp-add-question" onClick={() => setQuestions((current) => [...current, { ...emptyQuestion, options: [...emptyQuestion.options] }])}>＋ Add another question</button>
          <div className="form-actions">{editingQuiz && <button className="button button-outline" type="button" onClick={cancelQuizEdit}>Cancel</button>}<button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingQuiz ? "Save quiz changes" : "Create DPP quiz"}</button></div>
        </form>
      </section>

      <section className="admin-panel dpp-upload-panel">
        <div className="admin-panel-head"><div><h2>Upload a PDF</h2><p>PDFs are stored with UploadThing and listed in the learner library.</p></div></div>
        <div className="dpp-upload-form">
          <label>PDF type<select value={uploadType} onChange={(event) => setUploadType(event.target.value as LibraryDocument["type"])}><option value="DPP_PDF">DPP PDF</option><option value="MOCK_TEST_PDF">Mock test PDF</option></select></label>
          <label>PDF title<input value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} required maxLength={100} placeholder="e.g. DPP 01 — Answer sheet" /></label>
          <label>Module<select value={uploadModule} onChange={(event) => setUploadModule(event.target.value)}>{moduleOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          <label>Subject<select value={uploadSubject} onChange={(event) => setUploadSubject(event.target.value)}>{dppSubjectOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          <label className={`dpp-file-picker ${isUploading ? "uploading" : ""}`}>
            <span>{isUploading ? "Uploading PDF…" : "Choose PDF to upload"}</span>
            <small>PDF only · Up to 16 MB</small>
            <input type="file" accept="application/pdf,.pdf" disabled={isUploading || !uploadTitle.trim()} onChange={uploadPdf} />
          </label>
          {!uploadTitle.trim() && <p className="form-note">Enter a title before selecting a PDF.</p>}
        </div>
      </section>

      {loading ? <div className="admin-loading">Loading DPP library…</div> : <>
        <section className="admin-panel dpp-items-panel">
          <div className="admin-panel-head"><div><h2>DPP quizzes <span className="inline-count">{quizzes.length}</span></h2><p>Published quizzes available to learners.</p></div></div>
          {quizzes.length === 0 ? <div className="table-empty"><strong>No DPP quizzes yet</strong><p>Create your first quiz above.</p></div> : <ul className="dpp-admin-list">{quizzes.map((quiz) => <li key={quiz.id}><span><strong>{quiz.title}</strong><small>{quiz.module} · {quiz.subject || "General"} · {quiz.questions.length} questions · {quiz.minutes} min</small></span><div className="dpp-item-actions"><button className="question-actions-button dpp-edit-button" onClick={() => editQuiz(quiz)}>Edit</button><button className="question-actions-button" onClick={() => deleteItem("quiz", quiz.id)}>Remove</button></div></li>)}</ul>}
        </section>
        <section className="admin-panel dpp-items-panel">
          <div className="admin-panel-head"><div><h2>PDF library <span className="inline-count">{documents.length}</span></h2><p>DPP and mock-test PDFs uploaded by admins.</p></div></div>
          {documents.length === 0 ? <div className="table-empty"><strong>No PDFs uploaded yet</strong><p>Upload a DPP or mock-test PDF above.</p></div> : <ul className="dpp-admin-list">{documents.map((document) => <li key={document.id}><span><strong>{document.title}</strong><small>{document.type === "DPP_PDF" ? "DPP PDF" : "Mock test PDF"} · {document.module} · {document.subject || "General"} · {document.fileName}</small></span><div className="dpp-item-actions"><button className="question-actions-button dpp-edit-button" onClick={() => editDocument(document)}>Edit</button><button className="question-actions-button" onClick={() => deleteItem("document", document.id)}>Remove</button></div></li>)}</ul>}
        </section>
      </>}
      {editingDocument && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingDocument(null); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="edit-document-title">
        <div className="admin-modal-head"><div><span className="eyebrow">PDF LIBRARY</span><h2 id="edit-document-title">Edit PDF details</h2></div><button className="icon-button" onClick={() => setEditingDocument(null)} aria-label="Close form">×</button></div>
        <form className="test-form" onSubmit={saveDocument}>
          <label>PDF title<input value={documentTitle} onChange={(event) => setDocumentTitle(event.target.value)} required maxLength={100} /></label>
          <label>PDF type<select value={documentType} onChange={(event) => setDocumentType(event.target.value as LibraryDocument["type"])}><option value="DPP_PDF">DPP PDF</option><option value="MOCK_TEST_PDF">Mock test PDF</option></select></label>
          <label>Module<select value={documentModule} onChange={(event) => setDocumentModule(event.target.value)}>{moduleOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          <label>Subject<select value={documentSubject} onChange={(event) => setDocumentSubject(event.target.value)}>{dppSubjectOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          <div className="form-actions"><button type="button" className="button button-outline" onClick={() => setEditingDocument(null)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save PDF changes"} <span>→</span></button></div>
        </form>
      </section></div>}
    </div>
  );
}
