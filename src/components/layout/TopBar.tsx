// 顶部导航栏
import { useState } from 'react';
import { Settings, Eye, EyeOff, ChevronLeft, ExternalLink, Command } from 'lucide-react';
import { useUIStore, useProjectStore, useSessionStore } from '@/stores';
import { IconButton, Tooltip } from '@/components/ui';
import { Spinner } from '@/components/ui';
import { ShortcutsModal } from '@/components/ui/ShortcutsModal';

export function TopBar() {
  const { showPreview, togglePreview, setShowSettings, setShowWelcome } = useUIStore();
  const { currentProject } = useProjectStore();
  const { isStreaming } = useSessionStore();
  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <>
    <div
      className="h-12 flex items-center px-4 gap-3 flex-shrink-0 titlebar-drag"
      style={{ background: 'var(--color-bg-panel)', borderBottom: '1px solid var(--color-border)' }}
    >
      {/* 返回欢迎页 */}
      <div className="titlebar-nodrag">
        <Tooltip content="返回项目列表">
          <IconButton label="返回" onClick={() => setShowWelcome(true)}>
            <ChevronLeft size={16} />
          </IconButton>
        </Tooltip>
      </div>

      {/* 项目名 + 状态 */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ background: isStreaming ? 'var(--color-info)' : 'var(--color-success)' }}
        />
        <span className="text-sm font-medium text-[var(--color-text-primary)] truncate">
          {currentProject?.name ?? '未命名项目'}
        </span>
        {isStreaming && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
            <Spinner size={12} className="text-[var(--color-info)]" />
            AI 思考中
          </div>
        )}
      </div>

      {/* 路径 */}
      {currentProject && (
        <span className="text-xs text-[var(--color-text-disabled)] truncate max-w-48 hidden md:block">
          {currentProject.path}
        </span>
      )}

      {/* 工具栏 */}
      <div className="flex items-center gap-1 titlebar-nodrag">
        <Tooltip content={showPreview ? '隐藏预览' : '显示预览'}>
          <IconButton label="切换预览" onClick={togglePreview} active={showPreview}>
            {showPreview ? <Eye size={16} /> : <EyeOff size={16} />}
          </IconButton>
        </Tooltip>

        <Tooltip content="在 Finder 中显示">
          <IconButton
            label="打开目录"
            onClick={() => currentProject && window.open(`file://${currentProject.path}`)}
          >
            <ExternalLink size={16} />
          </IconButton>
        </Tooltip>

        <div className="w-px h-5 mx-1" style={{ background: 'var(--color-border)' }} />

        <Tooltip content="快捷键">
          <IconButton label="快捷键" onClick={() => setShowShortcuts(true)}>
            <Command size={16} />
          </IconButton>
        </Tooltip>

        <Tooltip content="设置">
          <IconButton label="设置" onClick={() => setShowSettings(true)}>
            <Settings size={16} />
          </IconButton>
        </Tooltip>
      </div>
    </div>

    {/* 快捷键面板 */}
    <ShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
  </>
  );
}
