export type MockTest = {
  id: string;
  title: string;
  module: string;
  minutes: number;
  attempts: number;
  published: boolean;
};

export type MockQuestion = {
  id: string;
  testId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export const STORAGE_KEY = "clearprep-mock-tests";
export const QUESTIONS_STORAGE_KEY = "clearprep-mock-questions";
export const moduleOptions = ["IT Tools & Network Basics", "Web Designing & Publishing", "Programming & Problem Solving"];
export const dppSubjectOptions = ["General", "HTML", "CSS", "JavaScript"];

export const initialTests: MockTest[] = [
  { id: "it-tools-01", title: "IT Tools · Full Mock Test 01", module: "IT Tools & Network Basics", minutes: 90, attempts: 2840, published: true },
  { id: "web-01", title: "Web Design · Practice Set 01", module: "Web Designing & Publishing", minutes: 45, attempts: 1624, published: true },
  { id: "python-01", title: "Python · Chapter-wise Test 01", module: "Programming & Problem Solving", minutes: 35, attempts: 931, published: true },
  { id: "it-tools-02", title: "IT Tools · Quick Revision", module: "IT Tools & Network Basics", minutes: 25, attempts: 710, published: true },
  { id: "web-02", title: "Web Design · Full Mock Test", module: "Web Designing & Publishing", minutes: 90, attempts: 0, published: false },
];

export const initialQuestions: MockQuestion[] = [
  { id: "it1-q1", testId: "it-tools-01", prompt: "What is the main function of a computer's CPU?", options: ["Process instructions", "Store files permanently", "Display images", "Connect to Wi-Fi"], correctIndex: 0, explanation: "The CPU executes instructions and performs calculations." },
  { id: "it1-q2", testId: "it-tools-01", prompt: "Which keyboard shortcut is commonly used to copy selected text?", options: ["Ctrl + X", "Ctrl + C", "Ctrl + V", "Ctrl + Z"], correctIndex: 1, explanation: "Ctrl + C copies the current selection." },
  { id: "it1-q3", testId: "it-tools-01", prompt: "What does LAN stand for?", options: ["Local Area Network", "Large Access Node", "Linked Application Name", "Long Area Number"], correctIndex: 0, explanation: "A LAN connects devices within a limited area, such as a home or office." },
  { id: "web1-q1", testId: "web-01", prompt: "Which language is used to structure content on a web page?", options: ["HTML", "SQL", "Python", "Bash"], correctIndex: 0, explanation: "HTML provides the structure and meaning of web page content." },
  { id: "web1-q2", testId: "web-01", prompt: "Which CSS property changes the text color?", options: ["font-style", "text-align", "color", "background-image"], correctIndex: 2, explanation: "The color property sets the foreground color of text." },
  { id: "web1-q3", testId: "web-01", prompt: "Which HTML element creates a hyperlink?", options: ["<a>", "<p>", "<img>", "<table>"], correctIndex: 0, explanation: "The anchor element (<a>) creates a hyperlink." },
  { id: "python1-q1", testId: "python-01", prompt: "Which Python collection is ordered and changeable?", options: ["tuple", "list", "frozenset", "str"], correctIndex: 1, explanation: "Lists preserve order and can be modified after creation." },
  { id: "python1-q2", testId: "python-01", prompt: "Which keyword begins a function definition in Python?", options: ["function", "define", "def", "fn"], correctIndex: 2, explanation: "Python uses the def keyword to define a function." },
  { id: "python1-q3", testId: "python-01", prompt: "Which symbol starts a single-line comment in Python?", options: ["//", "#", "/*", "--"], correctIndex: 1, explanation: "A hash symbol (#) starts a Python comment." },
  { id: "it2-q1", testId: "it-tools-02", prompt: "Which application is best suited to organize data in rows and columns?", options: ["Spreadsheet", "Paint program", "Media player", "Web browser"], correctIndex: 0, explanation: "Spreadsheet applications organize and calculate data in rows and columns." },
  { id: "it2-q2", testId: "it-tools-02", prompt: "Which device forwards network traffic between different networks?", options: ["Router", "Keyboard", "Monitor", "Scanner"], correctIndex: 0, explanation: "A router forwards packets between connected networks." },
  { id: "it2-q3", testId: "it-tools-02", prompt: "What does URL identify?", options: ["A resource's address on the web", "A computer's processor", "A spreadsheet formula", "A printer driver"], correctIndex: 0, explanation: "A URL is the address used to locate a resource on the internet." },
  { id: "web2-q1", testId: "web-02", prompt: "Which HTML element represents the main heading of a page?", options: ["<h1>", "<head>", "<meta>", "<title>"], correctIndex: 0, explanation: "The h1 element marks the primary heading in the page content." },
  { id: "web2-q2", testId: "web-02", prompt: "Which CSS layout system is designed for one-dimensional layouts?", options: ["Flexbox", "SQL", "SVG", "JSON"], correctIndex: 0, explanation: "Flexbox is intended for arranging items along one axis." },
  { id: "web2-q3", testId: "web-02", prompt: "Which attribute provides alternative text for an image?", options: ["alt", "src", "href", "class"], correctIndex: 0, explanation: "The alt attribute provides text alternatives for images." },
];

export function isMockTest(value: unknown): value is MockTest {
  if (!value || typeof value !== "object") return false;
  const test = value as Record<string, unknown>;
  return typeof test.id === "string"
    && typeof test.title === "string"
    && typeof test.module === "string"
    && typeof test.minutes === "number"
    && typeof test.attempts === "number"
    && typeof test.published === "boolean";
}

export function isMockQuestion(value: unknown): value is MockQuestion {
  if (!value || typeof value !== "object") return false;
  const question = value as Record<string, unknown>;
  return typeof question.id === "string"
    && typeof question.testId === "string"
    && typeof question.prompt === "string"
    && Array.isArray(question.options)
    && question.options.length >= 2
    && question.options.every((option) => typeof option === "string")
    && typeof question.correctIndex === "number"
    && question.correctIndex >= 0
    && question.correctIndex < question.options.length
    && typeof question.explanation === "string";
}

export function readTests(): MockTest[] {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === null) return initialTests;

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isMockTest)) {
    throw new Error("Saved test data is invalid.");
  }
  return parsed;
}

export function readQuestions(): MockQuestion[] {
  const saved = window.localStorage.getItem(QUESTIONS_STORAGE_KEY);
  if (saved === null) return initialQuestions;

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isMockQuestion)) {
    throw new Error("Saved question data is invalid.");
  }
  return parsed;
}

export function writeTests(tests: MockTest[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
}

export function writeQuestions(questions: MockQuestion[]) {
  window.localStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
}
