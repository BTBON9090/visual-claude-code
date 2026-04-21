// 快捷键帮助面板
import { X, Command } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  {
    category: '通用',
    items: [
      { keys: ['Cmd', 'K'], desc: '打开命令面板' },
      { keys: ['Cmd', ','], desc: '打开设置' },
      { keys: ['Cmd', 'W'], desc: '关闭当前标签' },
      { keys: ['Cmd', 'Q'], desc: '退出应用' },
    ],
  },
  {
    category: '对话',
    items: [
      { keys: ['Cmd', 'Enter'], desc: '发送消息' },
      { keys: ['Shift', 'Enter'], desc: '换行' },
      { keys: ['Esc'], desc: '取消当前任务' },
      { keys: ['Cmd', 'N'], desc: '新建对话' },
    ],
  },
  {
    category: '文件',
    items: [
      { keys: ['Cmd', 'P'], desc: '快速打开文件' },
      { keys: ['Cmd', 'S'], desc: '保存文件' },
      { keys: ['Cmd', 'F'], desc: '搜索文件内容' },
      { keys: ['Cmd', 'Shift', 'F'], desc: '全局搜索' },
    ],
  },
  {
    category: '视图',
    items: [
      { keys: ['Cmd', 'B'], desc: '切换侧边栏' },
      { keys: ['Cmd', 'J'], desc: '切换预览面板' },
      { keys: ['Cmd', '+'], desc: '放大' },
      { keys: ['Cmd', '-'], desc: '缩小' },
    ],
  },
];

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          className="w-[600px] rounded-2xl overflow-hidden shadow-[var(--shadow-menu)]"
          style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 头部 */}
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-2">
              <Command size={18} style={{ color: 'var(--color-brand)' }} />
              <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                快捷键
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
              style={{ color: 'var(--color-text-secondary)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <X size={16} />
            </button>
          </div>

          {/* 内容 */}
          <div className="p-6 space-y-6 max-h-[500px] overflow-y-auto">
            {SHORTCUTS.map((section) => (
              <div key={section.category}>
                <h3 className="text-xs font-semibold uppercase tracking-wider mb-3"
                  style={{ color: 'var(--color-text-secondary)' }}>
                  {section.category}
                </h3>
                <div className="space-y-2">
                  {section.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2">
                      <span className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
                        {item.desc}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.keys.map((key, j) => (
                          <span key={j}>
                            <kbd
                              className="px-2 py-1 rounded text-xs font-medium"
                              style={{
                                background: 'var(--color-bg-base)',
                                border: '1px solid var(--color-border)',
                                color: 'var(--color-text-primary)',
                                fontFamily: 'var(--font-mono)',
                              }}
                            >
                              {key}
                            </kbd>
                            {j < item.keys.length - 1 && (
                              <span className="mx-1 text-xs" style={{ color: 'var(--color-text-disabled)' }}>
                                +
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* 底部 */}
          <div
            className="flex justify-end px-6 py-4"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <Button variant="ghost" onClick={onClose}>
              关闭
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
