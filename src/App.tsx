import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useUIStore, useSettingsStore } from '@/stores';
import { WelcomePage } from '@/components/welcome/WelcomePage';
import { WorkspacePage } from '@/components/layout/WorkspacePage';
import { SettingsModal } from '@/components/settings/SettingsModal';
import { ToastContainer } from '@/components/ui/Toast';

export default function App() {
  const { showWelcome, showSettings, setShowSettings } = useUIStore();
  const { settings } = useSettingsStore();

  // 应用主题
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // 全局快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+, 或 Ctrl+, 打开设置
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setShowSettings(true);
      }
      // ESC 关闭设置
      if (e.key === 'Escape' && showSettings) {
        e.preventDefault();
        setShowSettings(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSettings, setShowSettings]);

  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--color-bg-base)' }}>
      <AnimatePresence mode="wait">
        {showWelcome ? (
          <WelcomePage key="welcome" />
        ) : (
          <WorkspacePage key="workspace" />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showSettings && <SettingsModal key="settings" />}
      </AnimatePresence>
      <ToastContainer />
    </div>
  );
}
