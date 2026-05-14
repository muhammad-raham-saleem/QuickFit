'use strict';

const SEED_RESUMES = {
  'AI Startup': `Muhammad Raham Saleem
(224) 600-9700 | rahumburni11@gmail.com | linkedin.com/in/muhammadrs1 | github.com/muhammad-raham-saleem

EDUCATION
Iowa State University | Ames, IA
B.S. Software Engineering, Minor in Data Science & CS | Major GPA: 3.4 | Dean's List | Aug 2022 - May 2026

EXPERIENCE
J.B. Hunt Transport Services | Lowell, AR
Software Engineer Intern | May 2025 - Aug 2025
- Eliminated 500+ lines of duplicated code by building a reusable TypeScript + React component library serving a platform with 35,000+ daily active users, accelerating feature delivery across multiple teams.
- Designed strongly typed data models and shared interfaces adopted across 3 engineering teams, reducing integration bugs and improving cross-team collaboration.
- Increased test coverage by 30% through comprehensive unit and integration tests, preventing regressions in a high-traffic production environment.

Iowa State University | Ames, IA
Teaching Assistant, Introduction to Software Testing | Sep 2024 - May 2026
- Evaluated assignments for 30+ students each semester on test case design, debugging strategy, and software verification best practices.
- Collaborated with course instructor on grading consistency and curriculum feedback.

AI Voice Agent Platform | Chicago, IL (Remote)
Founder & Independent Developer | 2025 - Present
- Built and shipped a production voice agent handling 100+ inbound calls for a paying client, integrating Twilio, OpenAI Whisper, GPT-4o, ElevenLabs, and FastAPI on AWS EC2.
- Implemented agentic pipeline with intent classification, FAQ retrieval, Google Calendar booking, and live call transfers, cutting client manual call handling to near zero.

PROJECTS
AI Billing Anomaly Detection Platform (Capstone) | 2025 - 2026
FastAPI, Next.js, React, TypeScript, LangChain, Pinecone, OpenAI, AWS
- Led ML integration and backend architecture for a 5-person team building a cloud-hosted anomaly detection platform, processing up to 5,000 customer records per batch on AWS EC2 + RDS + S3.
- Built hybrid detection engine combining rule-based logic with a RAG layer using GPT-4o-mini, LangChain, and Pinecone to surface plain-English findings and recommended actions.
- Engineered async FastAPI backend supporting JSON, batch JSON, and CSV ingestion with cost-optimized OpenAI usage.

RAG-Based AI Customer Support Agent | 2025
Python, LangChain, FAISS, OpenAI, Whisper, Streamlit
- Built RAG pipeline with OpenAI embeddings into a 1,536-dim FAISS vector store, achieving sub-6-second latency across 5 document categories with conversational memory and source attribution.
- Integrated Whisper for voice-based query input alongside text, deployed on Streamlit with full session memory.

Sign Language Detection System | 2024
Python, TensorFlow, Keras, OpenCV
- Trained 5-layer CNN on 27,000+ images achieving 99% accuracy, outperforming KNN and logistic regression baselines by 15% through hyperparameter tuning and data augmentation.

TECHNICAL SKILLS
Languages: Python, TypeScript, JavaScript, Java, C/C++, SQL, HTML/CSS, R
AI/ML: OpenAI GPT-4o, Whisper, LangChain, FAISS, Pinecone, TensorFlow, Keras, ElevenLabs, Prompt Engineering
Frameworks: FastAPI, Next.js, React, Node.js, Angular, Flask, JUnit, Streamlit, Pandas, Tailwind
Infrastructure: AWS (EC2, S3, RDS), Twilio, Docker, Git, GCP, Postgres, Azure DevOps, Agile/Scrum`,

  'Enterprise': `Muhammad Raham Saleem
(224) 600-9700 | rahumburni11@gmail.com | linkedin.com/in/muhammadrs1 | github.com/muhammad-raham-saleem

EDUCATION
Iowa State University | Ames, IA
B.S. Software Engineering, Minor: Data Science & CS | GPA: 3.3 (Major) | Dean's List | Aug 2022 - May 2026
Relevant: Data Structures, Algorithms, Cloud Computing, AI, Software Testing

EXPERIENCE
J.B. Hunt Transport Services | Lowell, AR
Software Engineer Intern | May 2025 - Aug 2025
- Eliminated 500+ lines of duplicated code by building a reusable TypeScript + React component library, accelerating feature delivery across a platform with 35,000+ daily active users.
- Designed strongly typed data models and shared interfaces adopted cross-team, reducing integration bugs and improving collaboration across 3 engineering teams.
- Increased test coverage by 30% through comprehensive unit and integration tests, preventing regressions in production and raising team-wide code quality standards.

Iowa State University | Ames, IA
Teaching Assistant, Intro to Software Testing | Sep 2024 - May 2026
- Evaluated assignments for 30+ students per semester on test case design, debugging strategy, and software verification, reinforcing QA methodology across the course.
- Collaborated directly with course instructor on grading consistency and curriculum feedback.

PROJECTS
AI Billing Anomaly Detection Platform (Capstone) | 2025 - 2026
FastAPI, Next.js, LangChain, Pinecone, OpenAI, AWS
- Led ML integration and backend architecture for a 5-person team building a cloud-hosted anomaly detection platform for telecom billing, processing up to 5,000 customer records per batch on AWS EC2 + RDS + S3.
- Built a hybrid detection engine combining rule-based logic (non-pay, chargebacks, churn scoring) with a RAG layer using GPT-4o-mini, LangChain, and Pinecone to surface plain-English findings and recommended actions.
- Engineered async FastAPI backend with JSON, batch JSON, and CSV ingestion; reduced OpenAI API costs by gating RAG calls behind rule-based pre-filtering.

AI Voice Agent Platform | 2024 - Present
FastAPI, Twilio, OpenAI GPT-4o, Whisper, ElevenLabs, AWS EC2
- Built and deployed a full-stack voice agent currently handling 100+ inbound calls for a paying client, integrating Twilio for telephony, Whisper for real-time STT, GPT-4o for reasoning, and ElevenLabs for TTS.
- Implemented agentic tool-calling pipeline: intent classification, FAQ retrieval, Google Calendar appointment booking, and live call transfer, reducing client manual call handling to near-zero.

RAG-Based AI Customer Support Agent | 2024
Python, LangChain, FAISS, OpenAI, Whisper, Streamlit
- Built a RAG pipeline ingesting company docs into a 1,536-dim FAISS vector store with OpenAI embeddings, achieving sub-6-second latency across 5 document categories with conversational memory and source attribution.
- Integrated Whisper for voice-based query input alongside text, deployed on Streamlit with full conversational memory.

Sign Language Detection System | 2024
Python, TensorFlow, Keras, OpenCV
- Trained a 5-layer CNN on 27,000+ images achieving 99% accuracy; outperformed KNN and logistic regression baselines by 15% through hyperparameter tuning and data augmentation.

TECHNICAL SKILLS
Languages: Python, TypeScript, JavaScript, Java, C/C++, SQL, HTML/CSS, R
AI/ML: OpenAI GPT-4o, Whisper, LangChain, FAISS, Pinecone, TensorFlow, Keras, ElevenLabs, Prompt Engineering
Frameworks: FastAPI, Next.js, React, Node.js, Angular, Flask, JUnit, Streamlit, Pandas, Tailwind
Infrastructure: AWS (EC2, S3, RDS), GCP, Azure DevOps, Postgres, Twilio, Docker, Git, GitLab, Figma, Agile/Scrum`
};

const VAULT_KEY  = 'quickfit_v2_resumes';
const INIT_KEY   = 'quickfit_v2_initialized';
const APIKEY_KEY = 'openai_api_key';

function loadVault() {
  try { return JSON.parse(localStorage.getItem(VAULT_KEY) || '{}'); }
  catch { return {}; }
}

function saveVault(v) { localStorage.setItem(VAULT_KEY, JSON.stringify(v)); }

function getApiKey() { return localStorage.getItem(APIKEY_KEY) || ''; }

function setApiKey(k) { localStorage.setItem(APIKEY_KEY, k.trim()); updateApiStatusBadge(); }

function seedIfNeeded() {
  if (localStorage.getItem(INIT_KEY)) return;
  const now = new Date().toISOString();
  const vault = {};
  Object.entries(SEED_RESUMES).forEach(([name, content]) => {
    vault[name] = { name, content, type: 'text', createdAt: now };
  });
  saveVault(vault);
  localStorage.setItem(INIT_KEY, '1');
}
