// 设置弹窗（增强版：支持多服务商）
import { useState } from 'react';
import { X, Key, Cpu, Palette, Globe, ChevronRight, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSettingsStore, useUIStore } from '@/stores';
import { Button, Input } from '@/components/ui';
import { AI_PROVIDERS, DEFAULT_MODEL_BY_PROVIDER } from '@/lib/providers';
import type { AIProvider } from '@/types';

type SettingSection = 'provider' | 'api' | 'model' | 'appearance';

export function SettingsModal() {
  const { settings, updateSettings } = useSettingsStore();
  const { setShowSettings } = useUIStore();
  const [activeSection, setActiveSection] = useState<SettingSection>('provider');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);

  const currentProvider = AI_PROVIDERS[settings.provider];
  const availableModels = currentProvider.models;

  const handleProviderChange = (provider: AIProvider) => {
    updateSettings({
      provider,
      model: DEFAULT_MODEL_BY_PROVIDER[provider],
    });
  };

  const SECTIONS: { id: SettingSection; label: string; icon: React.ReactNode }[] = [
    { id: 'provider',   label: 'AI 服务商',  icon: <Building2 size={15} /> },
    { id: 'api',        label: 'API 配置',  icon: <Key size={15} /> },
    { id: 'model',      label: '模型选择',  icon: <Cpu size={15} /> },
    { id: 'appearance', label: '外观',      icon: <Palette size={15} /> },
  ];

  return (
    <motion.div
      key="overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={() => setShowSettings(false)}
    >
      <motion.div
        key="modal"
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2 }}
        className="w-[680px] rounded-2xl overflow-hidden shadow-[var(--shadow-menu)]"
        style={{ background: 'var(--color-bg-panel)', border: '1px solid var(--color-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
          {/* 头部 */}
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              设置
            </h2>
            <button
              onClick={() => setShowSettings(false)}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
              style={{ color: 'var(--color-text-secondary)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex">
            {/* 左侧导航 */}
            <div
              className="w-44 flex-shrink-0 py-2"
              style={{ borderRight: '1px solid var(--color-border)' }}
            >
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm cursor-pointer transition-colors text-left"
                  style={{
                    background: activeSection === s.id ? 'rgba(232,114,12,0.10)' : 'transparent',
                    color: activeSection === s.id ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                  }}
                  onMouseEnter={e => {
                    if (activeSection !== s.id) e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                  }}
                  onMouseLeave={e => {
                    if (activeSection !== s.id) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    {s.icon}
                    {s.label}
                  </span>
                  {activeSection === s.id && <ChevronRight size={13} />}
                </button>
              ))}
            </div>

            {/* 右侧内容 */}
            <div className="flex-1 p-6 space-y-5 max-h-[500px] overflow-y-auto">
              {activeSection === 'provider' && (
                <div>
                  <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                    选择 AI 服务商
                  </h3>
                  <div className="space-y-2">
                    {Object.values(AI_PROVIDERS).map((provider) => (
                      <button
                        key={provider.id}
                        onClick={() => handleProviderChange(provider.id)}
                        className="w-full flex items-center gap-3 p-3.5 rounded-xl text-left cursor-pointer transition-all"
                        style={{
                          border: settings.provider === provider.id
                            ? '1px solid var(--color-brand)'
                            : '1px solid var(--color-border)',
                          background: settings.provider === provider.id
                            ? 'rgba(232,114,12,0.08)'
                            : 'var(--color-bg-base)',
                        }}
                      >
                        <div
                          className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                          style={{ borderColor: settings.provider === provider.id ? 'var(--color-brand)' : 'var(--color-border-light)' }}
                        >
                          {settings.provider === provider.id && (
                            <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-brand)' }} />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                            {provider.name}
                          </p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                            {provider.baseUrl}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'api' && (
                <div>
                  <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                    {currentProvider.name} API 配置
                  </h3>
                  <div className="space-y-4">
                    <div className="relative">
                      <Input
                        label={currentProvider.apiKeyLabel}
                        type={apiKeyVisible ? 'text' : 'password'}
                        value={settings.apiKey}
                        onChange={(e) => updateSettings({ apiKey: e.target.value })}
                        placeholder={currentProvider.apiKeyPlaceholder}
                        hint={`前往 ${currentProvider.name} 官网获取 API Key`}
                        className="pr-16"
                      />
                      <button
                        className="absolute right-3 bottom-2 text-xs cursor-pointer"
                        style={{ color: 'var(--color-text-secondary)' }}
                        onClick={() => setApiKeyVisible(!apiKeyVisible)}
                      >
                        {apiKeyVisible ? '隐藏' : '显示'}
                      </button>
                    </div>

                    {settings.baseUrl !== undefined && (
                      <Input
                        label="自定义 API 端点（可选）"
                        value={settings.baseUrl || ''}
                        onChange={(e) => updateSettings({ baseUrl: e.target.value })}
                        placeholder={currentProvider.baseUrl}
                        hint="留空使用默认端点"
                      />
                    )}

                    <div
                      className="flex items-start gap-2 p-3 rounded-lg text-xs"
                      style={{ background: 'rgba(59,130,246,0.08)', color: 'var(--color-text-secondary)', border: '1px solid rgba(59,130,246,0.15)' }}
                    >
                      <Globe size={13} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--color-info)' }} />
                      <span>
                        API Key 仅存储在本地设备，不会上传到任何服务器。
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'model' && (
                <div>
                  <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                    选择模型
                  </h3>
                  <div className="space-y-2">
                    {availableModels.map((m) => (
                      <button
                        key={m.value}
                        onClick={() => updateSettings({ model: m.value })}
                        className="w-full flex items-center gap-3 p-3.5 rounded-xl text-left cursor-pointer transition-all"
                        style={{
                          border: settings.model === m.value
                            ? '1px solid var(--color-brand)'
                            : '1px solid var(--color-border)',
                          background: settings.model === m.value
                            ? 'rgba(232,114,12,0.08)'
                            : 'var(--color-bg-base)',
                        }}
                      >
                        <div
                          className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                          style={{ borderColor: settings.model === m.value ? 'var(--color-brand)' : 'var(--color-border-light)' }}
                        >
                          {settings.model === m.value && (
                            <div className="w-2 h-2 rounded-full" style={{ background: 'var(--color-brand)' }} />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                            {m.label}
                          </p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                            {m.desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'appearance' && (
                <div>
                  <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
                    外观设置
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--color-text-secondary)' }}>主题</p>
                      <div className="flex gap-2">
                        {(['dark', 'light'] as const).map((t) => (
                          <button
                            key={t}
                            onClick={() => updateSettings({ theme: t })}
                            className="flex-1 py-3 rounded-xl text-sm cursor-pointer transition-all"
                            style={{
                              border: settings.theme === t ? '1px solid var(--color-brand)' : '1px solid var(--color-border)',
                              background: settings.theme === t ? 'rgba(232,114,12,0.08)' : 'var(--color-bg-base)',
                              color: settings.theme === t ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                            }}
                          >
                            {t === 'dark' ? '🌙 深色' : '☀️ 浅色'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 底部 */}
          <div
            className="flex justify-end px-6 py-4"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <Button variant="primary" onClick={() => setShowSettings(false)}>
              保存并关闭
            </Button>
          </div>
        </motion.div>
      </motion.div>
  );
}
