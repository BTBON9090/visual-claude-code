// ── 共享类型定义 ──────────────────────────────────────────

export type MessageRole = 'user' | 'assistant' | 'system';

export type StepStatus = 'pending' | 'running' | 'done' | 'error';

export type FileChangeType = 'create' | 'modify' | 'delete';

export type SessionStatus = 'idle' | 'running' | 'error';

// AI 服务商类型
export type AIProvider = 'anthropic' | 'openai' | 'kimi' | 'doubao' | 'deepseek' | 'qwen';

export interface ProviderConfig {
  id: AIProvider;
  name: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  baseUrl: string;
  models: { value: string; label: string; desc: string }[];
  supportsStreaming: boolean;
}

export interface TaskStep {
  id: string;
  description: string;
  status: StepStatus;
}

export interface FileChange {
  path: string;
  type: FileChangeType;
  diff?: string;
  linesAdded?: number;
  linesRemoved?: number;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  steps?: TaskStep[];
  fileChanges?: FileChange[];
  isStreaming?: boolean;
}

export interface Session {
  id: string;
  projectPath: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
  status: SessionStatus;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  lastOpenedAt: Date;
  templateId?: string;
}

export interface AppSettings {
  provider: AIProvider;
  apiKey: string;
  model: string;
  theme: 'dark' | 'light';
  language: 'zh' | 'en';
  baseUrl?: string; // 自定义 API 端点
}

export interface FileNode {
  id: string;
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileNode[];
  changeType?: FileChangeType;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  prompt: string;
  files?: { path: string; content: string }[];
}
