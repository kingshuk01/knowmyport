// All portfolio copy lives here so the 3D world, the panels and the
// plain resume view stay in sync.

export const profile = {
  name: 'Kingshuk Mukherjee',
  role: 'Software Engineer',
  intro:
    "I'm Kingshuk Mukherjee, a software engineer with 3+ years of hands-on experience building backend systems, distributed APIs, and AI-driven knowledge products for enterprise environments.",
  email: 'kingshukmukherjee2001@gmail.com',
  linkedin: 'https://linkedin.com/in/kingshuk-mukherjee',
  github: 'https://github.com/kingshuk01',
  stats: [
    { value: '3+', label: 'years building systems' },
    { value: '1M+', label: 'daily transactions' },
    { value: '35%', label: 'faster issue resolution' },
    { value: '100%', label: 'migration consistency' },
  ],
};

export const experience = [
  {
    period: 'Feb 2023 – Present',
    title: 'Software Engineer',
    org: 'Societe Generale Global Solution Center',
    points: [
      'Built cloud-native booking and amendment systems serving 1M+ daily transactions.',
      'Developed latency-sensitive compliance ingestion pipelines under 200ms.',
      'Improved production resolution efficiency by 35% through triage and distributed debugging.',
      'Led migration of data flows from Fidessa to TMS with 100% consistency across 5+ modules.',
      'Created React + TypeScript trading detail interfaces to improve ingestion efficiency by 20%.',
    ],
  },
  {
    period: 'May 2022 – Jul 2022',
    title: 'Frontend Intern',
    org: 'Codewalla',
    points: [
      'Built admin dashboard features that reduced manual work by 40%.',
      'Implemented centralized auth routing improving security and reducing load time by 25%.',
    ],
  },
];

export const projects = [
  {
    title: 'Enterprise Knowledge Assistant',
    stack: ['Python', 'LangChain', 'Pinecone', 'Ollama'],
    summary: 'RAG-powered assistant for enterprise search across internal documents and knowledge sources.',
    points: [
      'Designed ingestion, embeddings, semantic retrieval, and prompt construction pipelines.',
      'Used LangChain, Pinecone, sentence-transformer models, and Ollama Phi-3 for contextual Q&A.',
      'Optimized retrieval and inference to improve answer quality while reducing cost.',
    ],
  },
  {
    title: 'Distributed Event Processing Platform',
    stack: ['Spring Boot', 'Kafka', 'Docker', 'PostgreSQL'],
    summary: 'Event-driven platform for scalable ingestion, processing, and retry-safe workflows.',
    points: [
      'Built producer-consumer services with Kafka-based asynchronous communication.',
      'Implemented retry logic, DLQ handling, and idempotent processing patterns.',
      'Containerized services and exposed REST APIs for integration and orchestration.',
    ],
  },
];

export const skills = [
  { group: 'Languages', items: ['Java', 'Python', 'SQL', 'C++', 'JavaScript', 'TypeScript', 'Shell'] },
  { group: 'Backend', items: ['Spring Boot', 'REST APIs', 'Microservices', 'Distributed Systems'] },
  { group: 'Streaming', items: ['Kafka', 'RabbitMQ'] },
  { group: 'Data', items: ['PostgreSQL', 'MongoDB', 'Pinecone', 'SQL'] },
  { group: 'DevOps', items: ['Docker', 'Azure', 'Terraform', 'Linux', 'Jenkins'] },
  { group: 'AI', items: ['LangChain', 'Ollama', 'RAG', 'Embeddings', 'LLMs'] },
];

export const education = {
  period: 'Aug 2019 – Jun 2023',
  school: 'VIT Chennai',
  degree: 'B.Tech in Computer Science, Cyber Physical Systems',
  gpa: '8.28',
};
