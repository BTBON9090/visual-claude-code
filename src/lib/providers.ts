// AI 服务商配置
import type { ProviderConfig, AIProvider } from '@/types';

export const AI_PROVIDERS: Record<AIProvider, ProviderConfig> = {
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    apiKeyLabel: 'Anthropic API Key',
    apiKeyPlaceholder: 'sk-ant-api03-...',
    baseUrl: 'https://api.anthropic.com/v1',
    supportsStreaming: true,
    models: [
      { value: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', desc: '速度与能力的最佳平衡（推荐）' },
      { value: 'claude-opus-4-5', label: 'Claude Opus 4.5', desc: '最强能力，适合复杂任务' },
      { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', desc: '最快响应，适合简单任务' },
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    apiKeyLabel: 'OpenAI API Key',
    apiKeyPlaceholder: 'sk-...',
    baseUrl: 'https://api.openai.com/v1',
    supportsStreaming: true,
    models: [
      { value: 'gpt-4o', label: 'GPT-4o', desc: '最新多模态模型（推荐）' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo', desc: '高性能，128K 上下文' },
      { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo', desc: '快速且经济' },
    ],
  },
  kimi: {
    id: 'kimi',
    name: 'Moonshot Kimi',
    apiKeyLabel: 'Moonshot API Key',
    apiKeyPlaceholder: 'sk-...',
    baseUrl: 'https://api.moonshot.cn/v1',
    supportsStreaming: true,
    models: [
      { value: 'moonshot-v1-8k', label: 'Kimi 8K', desc: '8K 上下文' },
      { value: 'moonshot-v1-32k', label: 'Kimi 32K', desc: '32K 上下文（推荐）' },
      { value: 'moonshot-v1-128k', label: 'Kimi 128K', desc: '超长上下文' },
    ],
  },
  doubao: {
    id: 'doubao',
    name: '字节豆包',
    apiKeyLabel: '豆包 API Key',
    apiKeyPlaceholder: '...',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    supportsStreaming: true,
    models: [
      { value: 'ep-20241217...', label: 'Doubao-pro-32k', desc: '32K 上下文（推荐）' },
      { value: 'ep-20241217...', label: 'Doubao-lite-32k', desc: '轻量快速版本' },
    ],
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    apiKeyLabel: 'DeepSeek API Key',
    apiKeyPlaceholder: 'sk-...',
    baseUrl: 'https://api.deepseek.com/v1',
    supportsStreaming: true,
    models: [
      { value: 'deepseek-chat', label: 'DeepSeek Chat', desc: '通用对话模型（推荐）' },
      { value: 'deepseek-coder', label: 'DeepSeek Coder', desc: '代码专用模型' },
    ],
  },
  qwen: {
    id: 'qwen',
    name: '阿里通义千问',
    apiKeyLabel: '通义千问 API Key',
    apiKeyPlaceholder: 'sk-...',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    supportsStreaming: true,
    models: [
      { value: 'qwen-max', label: 'Qwen Max', desc: '最强性能（推荐）' },
      { value: 'qwen-plus', label: 'Qwen Plus', desc: '平衡性能与成本' },
      { value: 'qwen-turbo', label: 'Qwen Turbo', desc: '快速响应' },
    ],
  },
};

export const DEFAULT_PROVIDER: AIProvider = 'anthropic';
export const DEFAULT_MODEL_BY_PROVIDER: Record<AIProvider, string> = {
  anthropic: 'claude-sonnet-4-5',
  openai: 'gpt-4o',
  kimi: 'moonshot-v1-32k',
  doubao: 'ep-20241217...',
  deepseek: 'deepseek-chat',
  qwen: 'qwen-max',
};
