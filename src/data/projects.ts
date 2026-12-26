export interface ProjectSpec {
  id: 'tomato-live' | 'gridlock' | 'ghost-protocol' | 'local-code-ai';
  chapterRoman: string;
  monumentTitle: string;
  name: string;
  subtitle: string;
  accentHex: string;
  description: string;
  highlights: string[];
  architectureLabel: string;
  architectureSteps: string[];
  statusNote?: string;
  plannedFeatures?: string[];
  githubUrl: string;
  liveUrl?: string;
  /** Optional Marketplace URL slot — hidden until supplied */
  marketplaceUrl?: string;
  jumpProgress: number;
  nextProgress: number;
}

export const PROJECTS: ProjectSpec[] = [
  {
    id: 'tomato-live',
    chapterRoman: '03',
    monumentTitle: 'The Crimson Monument',
    name: 'Tomato Live',
    subtitle: 'Real-Time Delivery & Dispatch System',
    accentHex: '#c9333e',
    description:
      'Developed and deployed a real-time delivery platform featuring automated rider dispatch, live location tracking and order lifecycle management.',
    highlights: [
      'Concurrency-safe rider assignment using database locking.',
      'Automated rider dispatch with duplicate assignment prevention.',
      'Assignment timeout handling across active order lifecycles.',
      'HMAC-secured payment webhooks.',
      'Automated CI/CD using GitHub Actions.',
      'Microsoft Azure cloud deployment.',
    ],
    architectureLabel: 'Illustrative Dispatch Architecture',
    architectureSteps: [
      'Order Placed → Payment Webhook verified via HMAC signature.',
      'Dispatch Queue locks available rider row (prevents double-assignment).',
      'Live Location Stream updates order state and ETA along active routes.',
      'Timeout Watchdog releases unaccepted assignments for safe re-dispatch.',
    ],
    githubUrl: 'https://github.com/CODY-FSAIML/Tomato-delivery-system',
    liveUrl: 'https://tomato-live-drh8f8f8e5bbgxdf.austriaeast-01.azurewebsites.net/',
    jumpProgress: 0.355,
    nextProgress: 0.505,
  },
  {
    id: 'gridlock',
    chapterRoman: '04',
    monumentTitle: 'The Broken Crossing',
    name: 'Gridlock 2.0 — Event-Driven Congestion',
    subtitle: 'Machine Learning–Driven Traffic Intelligence',
    accentHex: '#d9964e',
    description:
      'A machine learning traffic analysis system using Bengaluru traffic incidents and contextual data to identify congestion patterns.',
    highlights: [
      'Traffic data preprocessing & cleaning pipeline.',
      'Event-based and contextual feature engineering.',
      'CatBoost machine learning modeling.',
      'Chronological model evaluation to prevent leakage.',
      'Event-driven congestion pattern analysis.',
      'Interactive Streamlit intelligence dashboard.',
    ],
    architectureLabel: 'ML Pipeline (Illustrative Visualization)',
    architectureSteps: [
      'Bengaluru traffic incident & contextual datasets ingested and normalized.',
      'Temporal & event-based features engineered per corridor window.',
      'CatBoost regressor/classifier trained and validated chronologically.',
      'Congestion hotspots surfaced inside an interactive Streamlit dashboard.',
    ],
    statusNote:
      'The 3D miniature traffic network is an illustrative visualization, not a production traffic control system.',
    githubUrl: 'https://github.com/CODY-FSAIML/Gridlock_prototype',
    liveUrl: 'https://gridlockprototype-pgffvu7ddhvzzjdqw3tnh5.streamlit.app',
    jumpProgress: 0.515,
    nextProgress: 0.675,
  },
  {
    id: 'ghost-protocol',
    chapterRoman: '05',
    monumentTitle: 'The Forbidden Mausoleum',
    name: 'Ghost Protocol — SIH 2026',
    subtitle: 'AI-Driven Cybersecurity Intelligence Prototype',
    accentHex: '#c6cdd6',
    description:
      'A cybersecurity research prototype designed to analyze network traffic and explore intelligent threat detection through temporal and graph-based modeling.',
    highlights: [
      'PCAP, NetFlow and CSV traffic data normalization.',
      'Network flow feature extraction pipeline.',
      'Temporal window-based traffic analysis.',
      'Host communication graph construction.',
      'Exploration of Transformer architectures.',
      'Exploration of graph neural network (GNN) architectures.',
    ],
    architectureLabel: 'Research Architecture',
    architectureSteps: [
      'PCAP / NetFlow / CSV captures normalized into unified flow records.',
      'Statistical & temporal window features extracted across sessions.',
      'Host-to-host communication graphs constructed for structural inspection.',
      'Prototype explores temporal Transformer and GNN threat detection approaches.',
    ],
    statusNote:
      'Research prototype: Transformer and GNN architectures are active areas of exploration; check the repository for current implementation status.',
    githubUrl: 'https://github.com/CODY-FSAIML/SIH--GHOST-PROTOCOL--2026',
    liveUrl: 'https://sih--ghost-protocol--2026-mjxznfhgecrsazbzby6lqb.streamlit.app/',
    jumpProgress: 0.68,
    nextProgress: 0.835,
  },
  {
    id: 'local-code-ai',
    chapterRoman: '06',
    monumentTitle: 'The Hidden Intelligence',
    name: 'Local Code AI',
    subtitle: 'Offline AI Coding Assistant',
    accentHex: '#d8b46c',
    description:
      'A resource-efficient local AI coding assistant designed to provide private, offline coding assistance on consumer-grade hardware.',
    highlights: [
      'Local GGUF model inference (offline & private).',
      'Qwen2.5-Coder integration.',
      'Vulkan GPU acceleration with CPU fallback.',
      'VS Code extension integration.',
      'Resource-efficient inference architecture for consumer GPUs.',
    ],
    architectureLabel: 'Local Inference & Hardware Efficiency',
    architectureSteps: [
      'VS Code extension sends editor context strictly to local inference runtime.',
      'Quantized GGUF Qwen2.5-Coder weights load into modest VRAM / RAM budgets.',
      'Vulkan GPU backend accelerates token generation with graceful CPU fallback.',
      'Zero external cloud calls required for private offline assistance.',
    ],
    plannedFeatures: [
      'Repository-wide understanding & intelligent context extraction.',
      'Guarded file editing with user confirmation.',
      'Terminal and test execution workflows.',
      'Expanded local coding agent capabilities.',
    ],
    githubUrl: 'https://github.com/The-Rebelions/Rebelions_resolve',
    jumpProgress: 0.835,
    nextProgress: 0.945,
  },
];

export const SKILL_GROUPS = [
  {
    title: 'Backend & Cloud',
    items: ['System Architecture', 'Concurrency & Locking', 'HMAC Webhooks', 'CI/CD (GitHub Actions)', 'Microsoft Azure'],
  },
  {
    title: 'AI & Data Systems',
    items: ['Local GGUF Inference', 'Qwen2.5-Coder', 'Vulkan / CPU Fallback', 'CatBoost ML', 'Feature Engineering'],
  },
  {
    title: 'Security & Research',
    items: ['PCAP / NetFlow / CSV', 'Temporal Window Analysis', 'Host Graph Modeling', 'Streamlit Dashboards'],
  },
  {
    title: 'Interactive Web',
    items: ['TypeScript & React', 'Three.js / WebGL', 'Procedural GLSL Shaders', 'Performance Optimization'],
  },
];
