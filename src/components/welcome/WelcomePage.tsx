// 欢迎页 / 项目选择页
import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { FolderOpen, Plus, Clock, Trash2, FileCode, BarChart2, FormInput, Mail, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useProjectStore, useUIStore, useSessionStore } from '@/stores';
import { Button, IconButton, EmptyState, Tooltip } from '@/components/ui';
import { toast } from '@/components/ui/Toast';
import { formatRelativeTime } from '@/lib/utils';
import type { Template } from '@/types';

const TEMPLATES: Template[] = [
  {
    id: 'landing',
    name: '落地页',
    description: '产品介绍/活动推广落地页',
    icon: '🌐',
    prompt: '帮我创建一个现代化的产品落地页，包含导航栏、Hero 区域、特性介绍、和联系表单。使用 HTML + Tailwind CSS。',
  },
  {
    id: 'report',
    name: '数据报告',
    description: '数据分析可视化报告',
    icon: '📊',
    prompt: '帮我创建一个数据分析报告页面，包含图表、数据表格、和关键指标卡片。使用 HTML + Chart.js。',
  },
  {
    id: 'form',
    name: '表单应用',
    description: '信息收集/调查问卷表单',
    icon: '📋',
    prompt: '帮我创建一个用户调查表单，包含单选、多选、文本输入、和提交功能。使用 HTML + CSS。',
  },
  {
    id: 'email',
    name: '邮件模板',
    description: 'HTML 邮件模板设计',
    icon: '📧',
    prompt: '帮我创建一个专业的 HTML 邮件模板，包含 Logo、正文内容区、和底部信息。兼容主流邮件客户端。',
  },
];

const templateIcons: Record<string, React.ElementType> = {
  landing: FileCode,
  report: BarChart2,
  form: FormInput,
  email: Mail,
};

export function WelcomePage() {
  const { projects, addProject, openProject, removeProject } = useProjectStore();
  const { setShowWelcome, setShowSettings } = useUIStore();
  const { initSession } = useSessionStore();
  const [hoverTemplate, setHoverTemplate] = useState<string | null>(null);

  async function handleOpenDirectory() {
    try {
      const dir = await invoke<string | null>('open_directory');
      if (!dir) return;
      const name = dir.split('/').pop() ?? dir.split('\\').pop() ?? '新项目';
      const project = addProject({ name, path: dir });
      openProject(project);
      initSession(project.path, project.name);
      setShowWelcome(false);
      toast.success('项目已打开', name);
    } catch (e) {
      console.error('打开目录失败', e);
      toast.error('打开目录失败', String(e));
    }
  }

  async function handleNewProject() {
    try {
      const dir = await invoke<string | null>('open_directory');
      if (!dir) return;
      const name = dir.split('/').pop() ?? '新项目';
      const project = addProject({ name, path: dir });
      openProject(project);
      initSession(project.path, project.name);
      setShowWelcome(false);
      toast.success('项目已创建', name);
    } catch (e) {
      console.error('新建项目失败', e);
      toast.error('新建项目失败', String(e));
    }
  }

  async function handleTemplate(template: Template) {
    try {
      const dir = await invoke<string | null>('open_directory');
      if (!dir) return;
      const project = addProject({ name: template.name, path: dir, templateId: template.id });
      openProject(project);
      initSession(project.path, project.name);
      setShowWelcome(false);
      toast.success('从模板创建成功', template.name);
    } catch (e) {
      console.error('从模板创建失败', e);
      toast.error('从模板创建失败', String(e));
    }
  }

  function handleRecentProject(project: (typeof projects)[0]) {
    openProject(project);
    initSession(project.path, project.name);
    setShowWelcome(false);
  }

  return (
    <motion.div
      className="flex-1 flex flex-col"
      style={{ background: 'var(--color-bg-base)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      {/* 顶部栏：右上角设置按钮 */}
      <div className="flex justify-end px-4 py-3 titlebar-drag" style={{ borderBottom: '1px solid var(--color-border)' }}>
        <div className="titlebar-nodrag">
          <Tooltip content="设置">
            <IconButton label="设置" onClick={() => setShowSettings(true)}>
              <Settings size={16} />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-2xl space-y-8"
      >
        {/* Logo & 标题 */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-bold"
              style={{ background: 'var(--color-brand)', color: 'white' }}>
              ◆
            </div>
            <span className="text-xl font-bold text-[var(--color-text-primary)]">Visual Claude Code</span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            用说话的方式，完成以前只有工程师才能做的事
          </p>
        </div>

        {/* 主操作按钮 */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleNewProject}
            className="flex items-center gap-3 p-4 rounded-xl border border-dashed transition-all duration-150 cursor-pointer text-left group"
            style={{ borderColor: 'var(--color-border-light)', background: 'transparent' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-brand)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border-light)')}
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(232,114,12,0.12)' }}>
              <Plus size={18} style={{ color: 'var(--color-brand)' }} />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">新建项目</p>
              <p className="text-xs text-[var(--color-text-secondary)]">选择一个空文件夹开始</p>
            </div>
          </button>

          <button
            onClick={handleOpenDirectory}
            className="flex items-center gap-3 p-4 rounded-xl border transition-all duration-150 cursor-pointer text-left"
            style={{ borderColor: 'var(--color-border-light)', background: 'transparent' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-brand)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border-light)')}
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(59,130,246,0.12)' }}>
              <FolderOpen size={18} style={{ color: 'var(--color-info)' }} />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">打开目录</p>
              <p className="text-xs text-[var(--color-text-secondary)]">打开已有的项目目录</p>
            </div>
          </button>
        </div>

        {/* 模板库 */}
        <div>
          <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-3 uppercase tracking-wider">
            从模板开始
          </p>
          <div className="grid grid-cols-4 gap-2">
            {TEMPLATES.map((tpl) => {
              const Icon = templateIcons[tpl.id];
              return (
                <button
                  key={tpl.id}
                  onClick={() => handleTemplate(tpl)}
                  onMouseEnter={() => setHoverTemplate(tpl.id)}
                  onMouseLeave={() => setHoverTemplate(null)}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-150 cursor-pointer text-center"
                  style={{
                    borderColor: hoverTemplate === tpl.id ? 'var(--color-brand)' : 'var(--color-border)',
                    background: hoverTemplate === tpl.id ? 'rgba(232,114,12,0.06)' : 'var(--color-bg-panel)',
                  }}
                >
                  <span className="text-2xl">{tpl.icon}</span>
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-primary)]">{tpl.name}</p>
                    <p className="text-[10px] text-[var(--color-text-disabled)] mt-0.5 leading-tight">
                      {tpl.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 最近项目 */}
        {projects.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={12} />
              最近打开
            </p>
            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--color-border)' }}>
              {projects.slice(0, 5).map((project, i) => (
                <div key={project.id}>
                  {i > 0 && <div className="h-px" style={{ background: 'var(--color-border)' }} />}
                  <div
                    className="flex items-center gap-3 px-4 py-3 group cursor-pointer transition-colors duration-150"
                    style={{ background: 'var(--color-bg-panel)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-bg-panel)')}
                    onClick={() => handleRecentProject(project)}
                  >
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm flex-shrink-0"
                      style={{ background: 'rgba(232,114,12,0.12)' }}>
                      🗂️
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                        {project.name}
                      </p>
                      <p className="text-xs text-[var(--color-text-disabled)] truncate">{project.path}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-[var(--color-text-disabled)]">
                        {formatRelativeTime(new Date(project.lastOpenedAt))}
                      </span>
                      <IconButton
                        label="移除"
                        className="opacity-0 group-hover:opacity-100 h-6 w-6"
                        onClick={(e) => { e.stopPropagation(); removeProject(project.id); }}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {projects.length === 0 && (
          <div className="text-center">
            <EmptyState title="还没有最近项目" description="新建或打开一个目录开始使用" />
          </div>
        )}
      </motion.div>
      </div>
    </motion.div>
  );
}
