import { useState, useRef, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { Send, Square, Paperclip, RotateCcw, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSessionStore, useSettingsStore, useProjectStore, useUIStore } from '@/stores';
import { Button, Spinner, EmptyState } from '@/components/ui';
import { toast } from '@/components/ui/Toast';
import { MessageBubble } from './MessageBubble';
import { generateId } from '@/lib/utils';
import type { Message } from '@/types';

// StreamChunk from Rust is camelCase after Tauri serialization
type TauriStreamChunk = { type: string; content: string; meta?: unknown };

export function ChatPanel() {
  const { session, addMessage, updateLastMessage, setStreaming, isStreaming, clearSession, initSession } = useSessionStore();
  const { settings } = useSettingsStore();
  const { currentProject } = useProjectStore();
  const { setShowSettings } = useUIStore();
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const unlistenRef = useRef<(() => void) | null>(null);
  // 用 ref 追踪最新消息内容，避免 stale closure
  const lastContentRef = useRef<string>('');

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      const lastMessage = listRef.current.lastElementChild;
      if (lastMessage) {
        lastMessage.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }
  }, [session?.messages, session?.messages.at(-1)?.content]);

  // 监听 Claude 流式输出
  useEffect(() => {
    let cleanup = false;

    listen<TauriStreamChunk>('claude-stream', (event) => {
      if (cleanup) return;
      const chunk = event.payload;

      if (chunk.type === 'text') {
        // 使用 ref 累积内容，避免 stale closure 导致内容覆盖
        lastContentRef.current += chunk.content;
        updateLastMessage({ content: lastContentRef.current });
      } else if (chunk.type === 'done' || chunk.type === 'error') {
        setStreaming(false);
        updateLastMessage({ isStreaming: false });
        lastContentRef.current = '';
        if (unlistenRef.current) {
          unlistenRef.current();
          unlistenRef.current = null;
        }
      } else if (chunk.type === 'step') {
        // 步骤更新 - 通过 useSessionStore.getState() 避免闭包过期
        const currentMsg = useSessionStore.getState().session?.messages.at(-1);
        updateLastMessage({
          steps: [
            ...(currentMsg?.steps ?? []),
            { id: generateId(), description: chunk.content, status: 'running' as const },
          ],
        });
      }
    }).then((fn) => {
      unlistenRef.current = fn;
    });

    return () => {
      cleanup = true;
      if (unlistenRef.current) {
        unlistenRef.current();
        unlistenRef.current = null;
      }
    };
  }, []);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming || !currentProject) return;

    setInput('');
    // 重置 textarea 高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    // 添加用户消息
    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    addMessage(userMsg);

    // 添加空 AI 消息（等待流式填充）
    const aiMsg: Message = {
      id: generateId(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
      steps: [],
    };
    addMessage(aiMsg);
    setStreaming(true);
    lastContentRef.current = ''; // 重置内容累积器

    try {
      await invoke('send_message', {
        projectPath: currentProject.path,
        message: text,
        provider: settings.provider,
        apiKey: settings.apiKey,
        model: settings.model,
        baseUrl: settings.baseUrl,
      });
    } catch (e) {
      const errorMsg = String(e);
      updateLastMessage({ content: `❌ 发送失败：${errorMsg}`, isStreaming: false });
      setStreaming(false);
      toast.error('发送失败', errorMsg);
    } finally {
      // 发送后重新聚焦输入框
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [input, isStreaming, currentProject, settings, addMessage, updateLastMessage, setStreaming]);

  const handleCancel = useCallback(async () => {
    await invoke('cancel_message').catch(() => {});
    setStreaming(false);
    updateLastMessage({ isStreaming: false, content: (session?.messages.at(-1)?.content ?? '') + '\n\n*[已取消]*' });
  }, [setStreaming, updateLastMessage, session]);

  // 自动调整高度
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  };

  // Cmd/Ctrl + Enter 发送
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  const messages = session?.messages ?? [];

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--color-bg-base)' }}>
      {/* 消息列表 */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <EmptyState
            icon={<span className="text-5xl">◆</span>}
            title="有什么我可以帮你的？"
            description="描述你想做的事，我来帮你完成"
          />
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <MessageBubble message={msg} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* 输入区 */}
      <div
        className="flex-shrink-0 p-3"
        style={{ borderTop: '1px solid var(--color-border)', background: 'var(--color-bg-panel)' }}
      >
        {/* 无 API Key 提示 */}
        {!settings.apiKey && (
          <div
            className="mb-2 px-3 py-2 rounded-lg text-xs flex items-center justify-between"
            style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--color-warning)', border: '1px solid rgba(245,158,11,0.2)' }}
          >
            <span>⚠️ 请先在设置中配置 API Key</span>
            <button
              className="underline cursor-pointer ml-2 font-medium"
              style={{ color: 'var(--color-warning)' }}
              onClick={() => setShowSettings(true)}
            >
              去设置
            </button>
          </div>
        )}

        <div
          className="flex flex-col gap-2 rounded-xl p-3"
          style={{ border: '1px solid var(--color-border-light)', background: 'var(--color-bg-base)' }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="描述你想做的事... (Cmd+Enter 发送)"
            rows={2}
            disabled={isStreaming || !settings.apiKey}
            className="selectable resize-none bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-disabled)] focus:outline-none w-full"
            style={{ minHeight: '48px', maxHeight: '160px' }}
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" disabled={isStreaming}>
                <Paperclip size={14} />
                附件
              </Button>
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (isStreaming) return;
                    clearSession();
                    if (currentProject) initSession(currentProject.path, currentProject.name);
                    lastContentRef.current = '';
                  }}
                  disabled={isStreaming}
                >
                  <RotateCcw size={14} />
                  新对话
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--color-text-disabled)]">
                {isStreaming ? 'AI 思考中...' : 'Cmd+Enter 发送'}
              </span>
              {isStreaming ? (
                <Button variant="danger" size="sm" onClick={handleCancel}>
                  <Square size={13} />
                  停止
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSend}
                  disabled={!input.trim() || !settings.apiKey}
                >
                  <Send size={13} />
                  发送
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
