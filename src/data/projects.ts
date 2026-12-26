import storyContent from './storyContent.json';

export interface ProjectSpec {
  id: 'tomato-live' | 'gridlock' | 'ghost-protocol' | 'local-code-ai';
  chapterRoman: string;
  monumentTitle: string;
  name: string;
  subtitle: string;
  accentHex: string;
  description: string;
  highlights: string[];
  discoveryHighlights: string[];
  architectureLabel: string;
  architectureSteps: string[];
  statusNote?: string;
  plannedFeatures?: string[];
  githubUrl: string;
  liveUrl?: string;
  marketplaceUrl?: string;
  jumpProgress: number;
  nextProgress: number;
}

export const STORY_IDENTITY = storyContent.identity;

export const PROJECTS: ProjectSpec[] = storyContent.projects.map((p) => ({
  ...p,
  id: p.id as ProjectSpec['id'],
  monumentTitle: p.chapterTitle,
}));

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
    items: ['TypeScript & React', 'Three.js / WebGL', 'Transparent PNG Spatial UI', 'Performance Optimization'],
  },
];
