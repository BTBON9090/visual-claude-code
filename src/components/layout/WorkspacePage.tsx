// 三栏工作台主布局
import { useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useUIStore } from '@/stores';
import { TopBar } from './TopBar';
import { FileTree } from '@/components/filetree/FileTree';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { PreviewPanel } from '@/components/preview/PreviewPanel';
import { DiffViewer } from '@/components/ui/DiffViewer';

export function WorkspacePage() {
  const { leftPanelWidth, rightPanelWidth, showPreview, setLeftWidth, setRightWidth, activeDiff, setActiveDiff } = useUIStore();

  // 拖拽左侧分隔线
  const draggingLeft = useRef(false);
  const draggingRight = useRef(false);

  const onLeftMouseDown = useCallback(() => {
    draggingLeft.current = true;
    const onMove = (e: MouseEvent) => {
      if (!draggingLeft.current) return;
      setLeftWidth(e.clientX);
    };
    const onUp = () => {
      draggingLeft.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [setLeftWidth]);

  const onRightMouseDown = useCallback(() => {
    draggingRight.current = true;
    const onMove = (e: MouseEvent) => {
      if (!draggingRight.current) return;
      setRightWidth(window.innerWidth - e.clientX);
    };
    const onUp = () => {
      draggingRight.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [setRightWidth]);

  return (
    <motion.div
      className="flex-1 flex flex-col overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <TopBar />
      <div className="flex-1 flex overflow-hidden">
        {/* 左栏：文件树 */}
        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{ width: leftPanelWidth, borderRight: '1px solid var(--color-border)' }}
        >
          <FileTree />
        </div>

        {/* 拖拽手柄（左） */}
        <div className="resize-handle" onMouseDown={onLeftMouseDown} />

        {/* 中栏：对话 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <ChatPanel />
        </div>

        {/* 右栏：预览（可折叠） */}
        {showPreview && (
          <>
            <div className="resize-handle" onMouseDown={onRightMouseDown} />
            <div
              className="flex-shrink-0 flex flex-col overflow-hidden"
              style={{ width: rightPanelWidth, borderLeft: '1px solid var(--color-border)' }}
            >
              <PreviewPanel />
            </div>
          </>
        )}
      </div>

      {/* Diff 查看器 */}
      <DiffViewer
        isOpen={!!activeDiff}
        filePath={activeDiff}
        onClose={() => setActiveDiff(null)}
      />
    </motion.div>
  );
}
