// 初始化检查和引导组件
import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useSettingsStore } from '@/stores';
import { Button } from '@/components/ui';
import { AI_PROVIDERS } from '@/lib/providers';

interface InitCheckProps {
  onComplete: () => void;
}

export function InitCheck({ onComplete }: InitCheckProps) {
  const { settings } = useSettingsStore();
  const [checking, setChecking] = useState(true);
  const [claudeCliStatus, setClaudeCliStatus] = useState<'checking' | 'ok' | 'missing'>('checking');
  const [apiKeyStatus, setApiKeyStatus] = useState<'ok' | 'missing'>('missing');

  useEffect(() => {
    checkInit();
  }, []);

  async function checkInit() {
    setChecking(true);

    // 检查 Claude CLI（仅当使用 Anthropic 时）
    if (settings.provider === 'anthropic') {
      try {
        await invoke('check_claude_cli');
        setClaudeCliStatus('ok');
      } catch {
        setClaudeCliStatus('missing');
      }
    } else {
      setClaudeCliStatus('ok'); // 其他服务商不需要 CLI
    }

    // 检查 API Key
    if (settings.apiKey) {
      setApiKeyStatus('ok');
    } else {
      setApiKeyStatus('missing');
    }

    setChecking(false);
  }

  const currentProvider = AI_PROVIDERS[settings.provider];
  const allOk = claudeCliStatus === 'ok' && apiKeyStatus === 'ok';

  if (checking) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="animate-spin" style={{ color: 'var(--color-brand)' }} />
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            正在检查环境...
          </p>
        </div>
      </div>
    );
  }

  if (allOk) {
    onComplete();
    return null;
  }

  return (
    <div className="flex items-center justify-center h-full p-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold"
              style={{ background: 'var(--color-brand)', color: 'white' }}>
              ◆
            </div>
            <span className="text-xl font-bold text-[var(--color-text-primary)]">Visual Claude Code</span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            首次使用需要完成以下配置
          </p>
        </div>

        <div className="space-y-3">
          {/* Claude CLI 检查（仅 Anthropic） */}
          {settings.provider === 'anthropic' && (
            <div
              className="flex items-start gap-3 p-4 rounded-xl"
              style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
            >
              {claudeCliStatus === 'ok' ? (
                <CheckCircle size={20} style={{ color: 'var(--color-success)' }} className="flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={20} style={{ color: 'var(--color-warning)' }} className="flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                  Claude CLI
                </p>
                {claudeCliStatus === 'ok' ? (
                  <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                    已安装
                  </p>
                ) : (
                  <div className="text-xs mt-1 space-y-1" style={{ color: 'var(--color-text-secondary)' }}>
                    <p>未检测到 Claude CLI，请先安装：</p>
                    <code className="block px-2 py-1 rounded text-xs selectable"
                      style={{ background: 'var(--color-bg-base)', fontFamily: 'var(--font-mono)' }}>
                      npm install -g @anthropic-ai/claude-code
                    </code>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* API Key 检查 */}
          <div
            className="flex items-start gap-3 p-4 rounded-xl"
            style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
          >
            {apiKeyStatus === 'ok' ? (
              <CheckCircle size={20} style={{ color: 'var(--color-success)' }} className="flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={20} style={{ color: 'var(--color-warning)' }} className="flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                {currentProvider.apiKeyLabel}
              </p>
              {apiKeyStatus === 'ok' ? (
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  已配置
                </p>
              ) : (
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  请在设置中配置 API Key
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <Button variant="primary" onClick={() => window.location.reload()}>
            重新检查
          </Button>
        </div>
      </div>
    </div>
  );
}
