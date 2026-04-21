// 消息气泡组件（含步骤可视化 + 文件变更）
import { useState } from 'react';
import { Check, Loader2, Clock, AlertCircle, ChevronDown, ChevronRight, FileDiff } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useUIStore } from '@/stores';
import { Badge } from '@/components/ui';
import type { Message, TaskStep, FileChange } from '@/types';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [stepsExpanded, setStepsExpanded] = useState(true);
  const { setActiveDiff } = useUIStore();

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div
          className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-sm text-sm selectable"
          style={{ background: 'var(--color-brand)', color: 'white' }}
        >
          {message.content}
        </div>
      </div>
    );
  }

  // AI 消息
  const hasSteps = (message.steps?.length ?? 0) > 0;
  const hasFiles = (message.fileChanges?.length ?? 0) > 0;
  const isDone = !message.isStreaming;

  return (
    <div className="flex gap-3 max-w-[92%]">
      {/* Avatar */}
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center text-sm flex-shrink-0 mt-0.5"
        style={{ background: 'rgba(232,114,12,0.15)', color: 'var(--color-brand)' }}
      >
        ◆
      </div>

      <div className="flex-1 space-y-2 min-w-0">
        {/* 步骤卡片 */}
        {hasSteps && (
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: '1px solid var(--color-border)', background: 'var(--color-bg-panel)' }}
          >
            <button
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium cursor-pointer transition-colors"
              style={{ color: 'var(--color-text-secondary)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              onClick={() => setStepsExpanded(!stepsExpanded)}
            >
              <span className="flex items-center gap-1.5">
                {message.isStreaming ? (
                  <Loader2 size={12} className="animate-spin" style={{ color: 'var(--color-info)' }} />
                ) : (
                  <Check size={12} style={{ color: 'var(--color-success)' }} />
                )}
                执行计划
                <Badge variant={message.isStreaming ? 'info' : 'success'}>
                  {message.steps?.filter(s => s.status === 'done').length}/{message.steps?.length}
                </Badge>
              </span>
              {stepsExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>

            {stepsExpanded && (
              <div className="px-3 pb-2 space-y-1" style={{ borderTop: '1px solid var(--color-border)' }}>
                {message.steps!.map((step) => (
                  <StepItem key={step.id} step={step} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 文件变更 */}
        {hasFiles && isDone && (
          <div className="space-y-1">
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              已修改文件
            </p>
            {message.fileChanges!.map((fc) => (
              <FileChangeItem key={fc.path} change={fc} onClick={() => setActiveDiff(fc.path)} />
            ))}
          </div>
        )}

        {/* 正文内容 */}
        {message.content && (
          <div
            className="text-sm selectable leading-relaxed"
            style={{ color: 'var(--color-text-primary)' }}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isBlock = !!match;
                  if (isBlock) {
                    return (
                      <pre
                        className="rounded-lg p-3 overflow-x-auto text-xs my-2 selectable"
                        style={{ background: '#0D0D0D', border: '1px solid var(--color-border)' }}
                      >
                        <code style={{ fontFamily: 'var(--font-mono)', color: '#E8E8E8' }} {...props}>
                          {children}
                        </code>
                      </pre>
                    );
                  }
                  return (
                    <code
                      className="px-1.5 py-0.5 rounded text-xs selectable"
                      style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--color-brand-light)', fontFamily: 'var(--font-mono)' }}
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-0.5">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-0.5">{children}</ol>,
                li: ({ children }) => <li className="text-sm">{children}</li>,
                h1: ({ children }) => <h1 className="text-base font-bold mb-2">{children}</h1>,
                h2: ({ children }) => <h2 className="text-sm font-bold mb-1.5">{children}</h2>,
                h3: ({ children }) => <h3 className="text-sm font-semibold mb-1">{children}</h3>,
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer"
                    style={{ color: 'var(--color-brand-light)' }} className="underline">
                    {children}
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
            {message.isStreaming && <span className="cursor-blink" />}
          </div>
        )}

        {/* 空流式占位 */}
        {message.isStreaming && !message.content && !hasSteps && (
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            <Loader2 size={13} className="animate-spin" style={{ color: 'var(--color-brand)' }} />
            正在思考...
          </div>
        )}
      </div>
    </div>
  );
}

// ── 步骤行 ────────────────────────────────────────────────
function StepItem({ step }: { step: TaskStep }) {
  const iconMap = {
    done:    <Check size={12} className="step-done" />,
    running: <Loader2 size={12} className="step-running animate-spin" />,
    pending: <Clock size={12} className="step-pending" />,
    error:   <AlertCircle size={12} className="step-error" />,
  };
  return (
    <div className="flex items-center gap-2 py-1 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
      <span className="flex-shrink-0">{iconMap[step.status]}</span>
      <span className={step.status === 'pending' ? 'opacity-40' : ''}>{step.description}</span>
    </div>
  );
}

// ── 文件变更行 ───────────────────────────────────────────
function FileChangeItem({ change, onClick }: { change: FileChange; onClick: () => void }) {
  const colorMap = { create: 'file-added', modify: 'file-modified', delete: 'file-deleted' };
  const labelMap = { create: '+', modify: '~', delete: '-' };
  const shortPath = change.path.split('/').pop() ?? change.path;

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-left cursor-pointer transition-colors"
      style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-bg-hover)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-bg-panel)')}
    >
      <span className={`font-mono font-bold ${colorMap[change.type]}`}>
        {labelMap[change.type]}
      </span>
      <span className="flex-1 truncate" style={{ color: 'var(--color-text-primary)' }}>{shortPath}</span>
      {(change.linesAdded || change.linesRemoved) && (
        <span className="flex-shrink-0" style={{ color: 'var(--color-text-disabled)' }}>
          {change.linesAdded ? `+${change.linesAdded}` : ''}{' '}
          {change.linesRemoved ? `-${change.linesRemoved}` : ''}
        </span>
      )}
      <FileDiff size={12} style={{ color: 'var(--color-text-disabled)', flexShrink: 0 }} />
    </button>
  );
}
