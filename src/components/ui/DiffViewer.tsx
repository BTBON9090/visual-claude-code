// Diff 可视化查看器
import { useState, useEffect } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { invoke } from '@tauri-apps/api/core';
import { Button, IconButton } from '@/components/ui';
import { toast } from '@/components/ui/Toast';

interface DiffViewerProps {
  isOpen: boolean;
  filePath: string | null;
  onClose: () => void;
}

interface DiffLine {
  type: 'add' | 'remove' | 'context';
  oldLineNum?: number;
  newLineNum?: number;
  content: string;
}

export function DiffViewer({ isOpen, filePath, onClose }: DiffViewerProps) {
  const [oldContent, setOldContent] = useState<string>('');
  const [newContent, setNewContent] = useState<string>('');
  const [diffLines, setDiffLines] = useState<DiffLine[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && filePath) {
      loadFileDiff(filePath);
    }
  }, [isOpen, filePath]);

  async function loadFileDiff(path: string) {
    try {
      // 读取当前文件内容
      const content = await invoke<string>('read_file_content', { path });
      setNewContent(content);

      // 简化版：假设旧内容为空（实际应该从 git 或缓存读取）
      setOldContent('');

      // 生成简单的 diff
      const lines = content.split('\n');
      const diff: DiffLine[] = lines.map((line, i) => ({
        type: 'add' as const,
        newLineNum: i + 1,
        content: line,
      }));
      setDiffLines(diff);
    } catch (e) {
      toast.error('加载文件失败', String(e));
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(newContent);
    setCopied(true);
    toast.success('已复制到剪贴板');
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || !filePath) return null;

  const filename = filePath.split('/').pop() ?? filePath.split('\\').pop() ?? '';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          className="w-[90vw] h-[80vh] rounded-2xl overflow-hidden shadow-[var(--shadow-menu)] flex flex-col"
          style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 头部 */}
          <div
            className="flex items-center justify-between px-6 py-4 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div>
              <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                文件变更
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                {filename}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <IconButton label="复制内容" onClick={handleCopy}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </IconButton>
              <IconButton label="关闭" onClick={onClose}>
                <X size={16} />
              </IconButton>
            </div>
          </div>

          {/* Diff 内容 */}
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-2 h-full">
              {/* 左侧：旧版本 */}
              <div
                className="border-r overflow-auto"
                style={{ borderColor: 'var(--color-border)', background: '#0D0D0D' }}
              >
                <div className="px-4 py-2 text-xs font-semibold sticky top-0 z-10"
                  style={{ background: 'rgba(13,13,13,0.95)', color: 'var(--color-text-secondary)', borderBottom: '1px solid var(--color-border)' }}>
                  原始内容
                </div>
                {oldContent ? (
                  <pre className="p-4 text-xs selectable" style={{ fontFamily: 'var(--font-mono)', color: '#A3A3A3' }}>
                    {oldContent}
                  </pre>
                ) : (
                  <div className="p-4 text-xs" style={{ color: 'var(--color-text-disabled)' }}>
                    （新建文件）
                  </div>
                )}
              </div>

              {/* 右侧：新版本 */}
              <div className="overflow-auto" style={{ background: '#0D0D0D' }}>
                <div className="px-4 py-2 text-xs font-semibold sticky top-0 z-10"
                  style={{ background: 'rgba(13,13,13,0.95)', color: 'var(--color-text-secondary)', borderBottom: '1px solid var(--color-border)' }}>
                  当前内容
                </div>
                <div className="font-mono text-xs">
                  {diffLines.map((line, i) => (
                    <div
                      key={i}
                      className="flex hover:bg-white/5"
                      style={{
                        background: line.type === 'add' ? 'rgba(34,197,94,0.1)' :
                                   line.type === 'remove' ? 'rgba(239,68,68,0.1)' :
                                   'transparent',
                      }}
                    >
                      <span
                        className="inline-block w-12 text-right px-2 py-0.5 flex-shrink-0 select-none"
                        style={{ color: 'var(--color-text-disabled)', background: 'rgba(0,0,0,0.2)' }}
                      >
                        {line.newLineNum}
                      </span>
                      <span
                        className="inline-block w-6 text-center flex-shrink-0 select-none"
                        style={{
                          color: line.type === 'add' ? 'var(--color-success)' :
                                line.type === 'remove' ? 'var(--color-error)' :
                                'transparent',
                        }}
                      >
                        {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                      </span>
                      <pre className="flex-1 px-2 py-0.5 selectable" style={{ color: 'var(--color-text-primary)' }}>
                        {line.content}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 底部 */}
          <div
            className="flex justify-between items-center px-6 py-4 flex-shrink-0"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded" style={{ background: 'rgba(34,197,94,0.3)' }} />
                新增 {diffLines.filter(l => l.type === 'add').length} 行
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded" style={{ background: 'rgba(239,68,68,0.3)' }} />
                删除 {diffLines.filter(l => l.type === 'remove').length} 行
              </span>
            </div>
            <Button variant="ghost" onClick={onClose}>
              关闭
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
