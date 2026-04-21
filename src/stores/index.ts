import { create } from 'zustand';
import { persist, type PersistOptions } from 'zustand/middleware';
import type { AppSettings, Project, Session, Message, FileNode } from '@/types';
import { generateId } from '@/lib/utils';
import { DEFAULT_PROVIDER, DEFAULT_MODEL_BY_PROVIDER } from '@/lib/providers';

// ── 应用设置 Store ─────────────────────────────────────────
interface SettingsStore {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: {
        provider: DEFAULT_PROVIDER,
        apiKey: '',
        model: DEFAULT_MODEL_BY_PROVIDER[DEFAULT_PROVIDER],
        theme: 'dark',
        language: 'zh',
      },
      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    { name: 'vcc-settings' }
  )
);

// ── 项目列表 Store ─────────────────────────────────────────
interface ProjectStore {
  projects: Project[];
  currentProject: Project | null;
  addProject: (project: Omit<Project, 'id' | 'lastOpenedAt'>) => Project;
  openProject: (project: Project) => void;
  removeProject: (id: string) => void;
}

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set) => ({
      projects: [] as Project[],
      currentProject: null,
      addProject: (data: Omit<Project, 'id' | 'lastOpenedAt'>) => {
        const project: Project = {
          ...data,
          id: generateId(),
          lastOpenedAt: new Date(),
        };
        set((s: ProjectStore) => ({ projects: [project, ...s.projects].slice(0, 20) }));
        return project;
      },
      openProject: (project: Project) => {
        set((s: ProjectStore) => ({
          currentProject: project,
          projects: s.projects.map((p: Project) =>
            p.id === project.id ? { ...p, lastOpenedAt: new Date() } : p
          ),
        }));
      },
      removeProject: (id: string) =>
        set((s: ProjectStore) => ({ projects: s.projects.filter((p: Project) => p.id !== id) })),
    }),
    {
      name: 'vcc-projects',
      partialize: (state: ProjectStore) => ({ projects: state.projects }),
    } as PersistOptions<ProjectStore, Pick<ProjectStore, 'projects'>>
  )
);

// ── 当前会话 Store ─────────────────────────────────────────
interface SessionStore {
  session: Session | null;
  isStreaming: boolean;

  initSession: (projectPath: string, projectName: string) => void;
  addMessage: (message: Message) => void;
  updateLastMessage: (patch: Partial<Message>) => void;
  setStreaming: (v: boolean) => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionStore>()((set) => ({
  session: null,
  isStreaming: false,

  initSession: (projectPath, projectName) =>
    set({
      session: {
        id: generateId(),
        projectPath,
        name: projectName,
        createdAt: new Date(),
        updatedAt: new Date(),
        messages: [],
        status: 'idle',
      },
    }),

  addMessage: (message) =>
    set((s) => ({
      session: s.session
        ? {
            ...s.session,
            messages: [...s.session.messages, message],
            updatedAt: new Date(),
          }
        : null,
    })),

  updateLastMessage: (patch) =>
    set((s) => {
      if (!s.session) return {};
      const msgs = [...s.session.messages];
      if (msgs.length === 0) return {};
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...patch };
      return { session: { ...s.session, messages: msgs } };
    }),

  setStreaming: (v) => set({ isStreaming: v }),

  clearSession: () => set({ session: null, isStreaming: false }),
}));

// ── 文件树 Store ───────────────────────────────────────────
interface FileTreeStore {
  tree: FileNode[];
  selectedFile: string | null;
  expandedDirs: Set<string>;

  setTree: (tree: FileNode[]) => void;
  selectFile: (path: string | null) => void;
  toggleDir: (path: string) => void;
  markFileChanged: (path: string, type: 'create' | 'modify' | 'delete') => void;
  clearChanges: () => void;
}

export const useFileTreeStore = create<FileTreeStore>()((set) => ({
  tree: [],
  selectedFile: null,
  expandedDirs: new Set(),

  setTree: (tree) => set({ tree }),

  selectFile: (path) => set({ selectedFile: path }),

  toggleDir: (path) =>
    set((s) => {
      const next = new Set(s.expandedDirs);
      next.has(path) ? next.delete(path) : next.add(path);
      return { expandedDirs: next };
    }),

  markFileChanged: (path, type) =>
    set((s) => {
      const markNode = (nodes: FileNode[]): FileNode[] =>
        nodes.map((n) => {
          if (n.path === path) return { ...n, changeType: type };
          if (n.children) return { ...n, children: markNode(n.children) };
          return n;
        });
      return { tree: markNode(s.tree) };
    }),

  clearChanges: () =>
    set((s) => {
      const clear = (nodes: FileNode[]): FileNode[] =>
        nodes.map((n) => {
          const { changeType: _, ...rest } = n;
          if (rest.children) return { ...rest, children: clear(rest.children) };
          return rest;
        });
      return { tree: clear(s.tree) };
    }),
}));

// ── UI 状态 Store ──────────────────────────────────────────
interface UIStore {
  leftPanelWidth: number;
  rightPanelWidth: number;
  showPreview: boolean;
  showSettings: boolean;
  showWelcome: boolean;
  activeDiff: string | null;

  setLeftWidth: (w: number) => void;
  setRightWidth: (w: number) => void;
  togglePreview: () => void;
  setShowSettings: (v: boolean) => void;
  setShowWelcome: (v: boolean) => void;
  setActiveDiff: (path: string | null) => void;
}

export const useUIStore = create<UIStore>()((set) => ({
  leftPanelWidth: 220,
  rightPanelWidth: 380,
  showPreview: true,
  showSettings: false,
  showWelcome: true,
  activeDiff: null,

  setLeftWidth: (w) => set({ leftPanelWidth: Math.max(160, Math.min(400, w)) }),
  setRightWidth: (w) => set({ rightPanelWidth: Math.max(240, Math.min(600, w)) }),
  togglePreview: () => set((s) => ({ showPreview: !s.showPreview })),
  setShowSettings: (v) => set({ showSettings: v }),
  setShowWelcome: (v) => set({ showWelcome: v }),
  setActiveDiff: (path) => set({ activeDiff: path }),
}));
