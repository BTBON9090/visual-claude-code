import { useEffect, useCallback, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import {
  ChevronRight, ChevronDown, File, Folder, FolderOpen,
  RefreshCw, Plus, FolderPlus, Edit2, Trash2,
} from 'lucide-react';
import { useFileTreeStore, useProjectStore, useUIStore } from '@/stores';
import { IconButton, Tooltip, EmptyState } from '@/components/ui';
import { PromptDialog, ContextMenu } from '@/components/ui/Dialog';
import { toast } from '@/components/ui/Toast';
import { getFileExtension } from '@/lib/utils';
import type { FileNode } from '@/types';

const EXT_COLORS: Record<string, string> = {
  ts: '#3B82F6', tsx: '#3B82F6', js: '#F59E0B', jsx: '#F59E0B',
  css: '#8B5CF6', html: '#E8720C', json: '#22C55E', md: '#64748B',
  py: '#3B82F6', rs: '#E8720C', go: '#06B6D4', sh: '#22C55E',
  svg: '#EF4444', png: '#EF4444', jpg: '#EF4444', gif: '#EF4444',
};

export function FileTree() {
  const { tree, setTree, expandedDirs, toggleDir, selectFile, selectedFile } = useFileTreeStore();
  const { currentProject } = useProjectStore();
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: FileNode | null } | null>(null);
  const [promptDialog, setPromptDialog] = useState<{
    type: 'newFile' | 'newFolder' | 'rename';
    title: string;
    placeholder: string;
    defaultValue?: string;
    parentPath?: string;
    targetNode?: FileNode;
  } | null>(null);

  const loadTree = useCallback(async () => {
    if (!currentProject) return;
    try {
      const result = await invoke<FileNode[]>('read_file_tree', { root: currentProject.path });
      setTree(result);
    } catch (e) {
      console.error('加载文件树失败', e);
      toast.error('加载文件树失败', String(e));
    }
  }, [currentProject, setTree]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  const handleNewFile = (parentPath?: string) => {
    setPromptDialog({
      type: 'newFile',
      title: '新建文件',
      placeholder: '文件名（如：index.html）',
      parentPath: parentPath ?? currentProject?.path,
    });
  };

  const handleNewFolder = (parentPath?: string) => {
    setPromptDialog({
      type: 'newFolder',
      title: '新建文件夹',
      placeholder: '文件夹名',
      parentPath: parentPath ?? currentProject?.path,
    });
  };

  const handleRename = (node: FileNode) => {
    setPromptDialog({
      type: 'rename',
      title: '重命名',
      placeholder: '新名称',
      defaultValue: node.name,
      targetNode: node,
    });
  };

  const handleDelete = async (node: FileNode) => {
    if (!confirm(`确定要删除 "${node.name}" 吗？${node.isDirectory ? '（包含所有子文件）' : ''}`)) return;
    try {
      await invoke('delete_file', { path: node.path, isDirectory: node.isDirectory });
      toast.success('删除成功', `已删除 ${node.name}`);
      loadTree();
    } catch (e) {
      toast.error('删除失败', String(e));
    }
  };

  const handlePromptConfirm = async (value: string) => {
    if (!promptDialog) return;

    try {
      if (promptDialog.type === 'newFile') {
        const path = `${promptDialog.parentPath}/${value}`;
        await invoke('create_file', { path, content: '' });
        toast.success('创建成功', `已创建文件 ${value}`);
      } else if (promptDialog.type === 'newFolder') {
        const path = `${promptDialog.parentPath}/${value}`;
        await invoke('create_directory', { path });
        toast.success('创建成功', `已创建文件夹 ${value}`);
      } else if (promptDialog.type === 'rename' && promptDialog.targetNode) {
        const dir = promptDialog.targetNode.path.split('/').slice(0, -1).join('/');
        const newPath = `${dir}/${value}`;
        await invoke('rename_file', { oldPath: promptDialog.targetNode.path, newPath });
        toast.success('重命名成功', `已重命名为 ${value}`);
      }
      loadTree();
      setPromptDialog(null);
    } catch (e) {
      toast.error('操作失败', String(e));
    }
  };

  if (!currentProject) return null;

  return (
    <>
      <div className="flex flex-col h-full" style={{ background: 'var(--color-bg-panel)' }}>
        <div
          className="flex items-center justify-between px-3 h-10 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
            文件
          </span>
          <div className="flex items-center gap-0.5">
            <Tooltip content="新建文件">
              <IconButton label="新建文件" className="w-6 h-6" onClick={() => handleNewFile()}>
                <Plus size={13} />
              </IconButton>
            </Tooltip>
            <Tooltip content="新建文件夹">
              <IconButton label="新建文件夹" className="w-6 h-6" onClick={() => handleNewFolder()}>
                <FolderPlus size={13} />
              </IconButton>
            </Tooltip>
            <Tooltip content="刷新">
              <IconButton label="刷新" className="w-6 h-6" onClick={loadTree}>
                <RefreshCw size={13} />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {tree.length === 0 ? (
            <EmptyState title="空目录" description="此目录中没有文件" />
          ) : (
            tree.map((node) => (
              <FileTreeNode
                key={node.id}
                node={node}
                depth={0}
                expandedDirs={expandedDirs}
                selectedFile={selectedFile}
                onToggle={toggleDir}
                onSelect={selectFile}
                onContextMenu={(e, n) => {
                  e.preventDefault();
                  setContextMenu({ x: e.clientX, y: e.clientY, node: n });
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* 右键菜单 */}
      <ContextMenu
        isOpen={!!contextMenu}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        items={
          contextMenu?.node
            ? [
                ...(contextMenu.node.isDirectory
                  ? [
                      { type: 'item' as const, label: '新建文件', icon: <Plus size={14} />, onClick: () => handleNewFile(contextMenu.node!.path) },
                      { type: 'item' as const, label: '新建文件夹', icon: <FolderPlus size={14} />, onClick: () => handleNewFolder(contextMenu.node!.path) },
                      { type: 'divider' as const },
                    ]
                  : []),
                { type: 'item' as const, label: '重命名', icon: <Edit2 size={14} />, onClick: () => handleRename(contextMenu.node!) },
                { type: 'divider' as const },
                { type: 'item' as const, label: '删除', icon: <Trash2 size={14} />, onClick: () => handleDelete(contextMenu.node!), danger: true },
              ]
            : []
        }
        onClose={() => setContextMenu(null)}
      />

      {/* 输入弹窗 */}
      <PromptDialog
        isOpen={!!promptDialog}
        title={promptDialog?.title ?? ''}
        placeholder={promptDialog?.placeholder ?? ''}
        defaultValue={promptDialog?.defaultValue}
        onConfirm={handlePromptConfirm}
        onCancel={() => setPromptDialog(null)}
      />
    </>
  );
}

// ── 文件/文件夹节点 ─────────────────────────────────────
interface FileTreeNodeProps {
  node: FileNode;
  depth: number;
  expandedDirs: Set<string>;
  selectedFile: string | null;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
  onContextMenu: (e: React.MouseEvent, node: FileNode) => void;
}

function FileTreeNode({ node, depth, expandedDirs, selectedFile, onToggle, onSelect, onContextMenu }: FileTreeNodeProps) {
  const isExpanded = expandedDirs.has(node.path);
  const isSelected = selectedFile === node.path;
  const isDir = node.isDirectory;
  const ext = isDir ? '' : getFileExtension(node.name);
  const iconColor = EXT_COLORS[ext] ?? 'var(--color-text-secondary)';

  const changeColorMap = {
    create: 'var(--color-success)',
    modify: 'var(--color-warning)',
    delete: 'var(--color-error)',
  };
  const textColor = node.changeType ? changeColorMap[node.changeType] : 'var(--color-text-primary)';

  return (
    <>
      <div
        className="flex items-center gap-1.5 py-0.5 px-2 cursor-pointer rounded-sm mx-1 transition-colors duration-100 select-none"
        style={{
          paddingLeft: `${depth * 14 + 8}px`,
          background: isSelected ? 'rgba(232,114,12,0.12)' : 'transparent',
          color: textColor,
        }}
        onMouseEnter={e => {
          if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
        }}
        onMouseLeave={e => {
          if (!isSelected) e.currentTarget.style.background = 'transparent';
        }}
        onClick={() => {
          if (isDir) {
            onToggle(node.path);
          } else {
            onSelect(node.path);
          }
        }}
        onContextMenu={(e) => onContextMenu(e, node)}
      >
        <span className="flex-shrink-0 w-3.5 text-center">
          {isDir ? (
            isExpanded
              ? <ChevronDown size={12} style={{ color: 'var(--color-text-secondary)' }} />
              : <ChevronRight size={12} style={{ color: 'var(--color-text-secondary)' }} />
          ) : null}
        </span>

        <span className="flex-shrink-0">
          {isDir
            ? isExpanded
              ? <FolderOpen size={14} style={{ color: '#F59E0B' }} />
              : <Folder size={14} style={{ color: '#F59E0B' }} />
            : <File size={14} style={{ color: iconColor }} />}
        </span>

        <span className="text-xs truncate flex-1">{node.name}</span>

        {node.changeType && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ background: changeColorMap[node.changeType] }}
          />
        )}
      </div>

      {isDir && isExpanded && node.children && (
        <>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              expandedDirs={expandedDirs}
              selectedFile={selectedFile}
              onToggle={onToggle}
              onSelect={onSelect}
              onContextMenu={onContextMenu}
            />
          ))}
        </>
      )}
    </>
  );
}
