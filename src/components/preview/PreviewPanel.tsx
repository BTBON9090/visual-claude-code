// 实时预览面板
import { useState, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { RefreshCw, ExternalLink, Monitor, Tablet, Smartphone } from 'lucide-react';
import { useFileTreeStore, useProjectStore } from '@/stores';
import { IconButton, Tooltip, EmptyState } from '@/components/ui';

type DeviceSize = 'desktop' | 'tablet' | 'mobile';
const DEVICE_WIDTHS: Record<DeviceSize, string> = {
  desktop: '100%',
  tablet:  '768px',
  mobile:  '375px',
};

export function PreviewPanel() {
  const { selectedFile } = useFileTreeStore();
  const { currentProject } = useProjectStore();
  const [device, setDevice] = useState<DeviceSize>('desktop');
  const [key, setKey] = useState(0);
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // 加载文件内容到 iframe
  useEffect(() => {
    if (!selectedFile) { setSrcDoc(null); return; }

    const ext = selectedFile.split('.').pop()?.toLowerCase();
    if (ext === 'html' || ext === 'htm') {
      invoke<string>('read_file_content', { path: selectedFile })
        .then((content) => { setSrcDoc(content); setError(null); })
        .catch((e) => setError(String(e)));
    } else if (ext === 'md') {
      invoke<string>('read_file_content', { path: selectedFile })
        .then((content) => {
          setSrcDoc(`<!DOCTYPE html><html><head>
<meta charset="utf-8">
<style>
  body { font-family: -apple-system, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #F5F5F5; background: #0D0D0D; line-height: 1.7; }
  code { background: #1E1E1E; padding: 2px 6px; border-radius: 4px; font-family: monospace; }
  pre  { background: #1E1E1E; padding: 16px; border-radius: 8px; overflow: auto; }
  h1,h2,h3 { color: #E8720C; }
  a { color: #FF8C3A; }
  hr { border-color: #2A2A2A; }
</style>
<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
</head><body id="content"></body>
<script>document.getElementById('content').innerHTML = marked.parse(${JSON.stringify(content)});</script>
</html>`);
          setError(null);
        })
        .catch((e) => setError(String(e)));
    } else {
      setSrcDoc(null);
    }
  }, [selectedFile, key]);

  const handleRefresh = () => setKey((k) => k + 1);
  const handleOpenInBrowser = () => {
    if (selectedFile) invoke('reveal_in_finder', { path: selectedFile }).catch(() => {});
  };

  const filename = selectedFile?.split('/').pop() ?? selectedFile?.split('\\').pop();
  const ext = selectedFile?.split('.').pop()?.toLowerCase();
  const isPreviewable = ext === 'html' || ext === 'htm' || ext === 'md';

  return (
    <div className="flex flex-col h-full" style={{ background: '#0A0A0A' }}>
      {/* 头部工具栏 */}
      <div
        className="flex items-center gap-2 px-3 h-10 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-panel)' }}
      >
        <span className="text-xs font-semibold uppercase tracking-wider flex-1 truncate" style={{ color: 'var(--color-text-secondary)' }}>
          {filename ? `预览 · ${filename}` : '预览'}
        </span>

        {/* 设备切换 */}
        {isPreviewable && (
          <div className="flex items-center gap-0.5">
            {(['desktop', 'tablet', 'mobile'] as DeviceSize[]).map((d) => {
              const Icon = { desktop: Monitor, tablet: Tablet, mobile: Smartphone }[d];
              return (
                <Tooltip key={d} content={{ desktop: '桌面', tablet: '平板', mobile: '手机' }[d]}>
                  <IconButton
                    label={d}
                    active={device === d}
                    className="w-6 h-6"
                    onClick={() => setDevice(d)}
                  >
                    <Icon size={13} />
                  </IconButton>
                </Tooltip>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-0.5">
          <Tooltip content="刷新">
            <IconButton label="刷新" className="w-6 h-6" onClick={handleRefresh}>
              <RefreshCw size={13} />
            </IconButton>
          </Tooltip>
          <Tooltip content="在 Finder 中显示">
            <IconButton label="在外部打开" className="w-6 h-6" onClick={handleOpenInBrowser}>
              <ExternalLink size={13} />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* 预览区域 */}
      <div className="flex-1 overflow-hidden flex items-start justify-center p-0">
        {error ? (
          <EmptyState title="预览失败" description={error} />
        ) : !selectedFile ? (
          <EmptyState
            icon={<Monitor size={40} />}
            title="选择文件预览"
            description="选择 HTML 或 Markdown 文件后在此实时预览"
          />
        ) : !isPreviewable ? (
          <EmptyState
            icon={<span className="text-4xl">📄</span>}
            title={`${ext?.toUpperCase()} 文件`}
            description="该文件类型暂不支持预览"
          />
        ) : srcDoc ? (
          <div
            className="h-full transition-all duration-200 mx-auto"
            style={{ width: DEVICE_WIDTHS[device], maxWidth: '100%' }}
          >
            <iframe
              ref={iframeRef}
              key={key}
              srcDoc={srcDoc}
              sandbox="allow-scripts allow-same-origin allow-forms"
              className="w-full h-full border-0"
              title="预览"
              style={{ background: 'white' }}
            />
          </div>
        ) : (
          <EmptyState title="加载中..." />
        )}
      </div>
    </div>
  );
}
