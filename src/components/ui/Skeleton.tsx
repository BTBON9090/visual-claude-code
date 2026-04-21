// 加载骨架屏组件
import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  animate?: boolean;
}

export function Skeleton({
  className,
  variant = 'rectangular',
  width,
  height,
  animate = true,
}: SkeletonProps) {
  return (
    <div
      className={cn(
        'bg-white/5',
        animate && 'animate-pulse',
        variant === 'circular' && 'rounded-full',
        variant === 'text' && 'rounded-sm',
        variant === 'rectangular' && 'rounded-lg',
        className
      )}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    />
  );
}

// 消息骨架屏
export function MessageSkeleton() {
  return (
    <div className="flex gap-3 max-w-[92%]">
      <Skeleton variant="circular" width={28} height={28} className="flex-shrink-0 mt-0.5" />
      <div className="flex-1 space-y-2">
        <Skeleton width="80%" height={16} />
        <Skeleton width="60%" height={16} />
        <Skeleton width="70%" height={16} />
      </div>
    </div>
  );
}

// 文件树骨架屏
export function FileTreeSkeleton() {
  return (
    <div className="space-y-1 p-2">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="flex items-center gap-2" style={{ paddingLeft: `${(i % 3) * 14 + 8}px` }}>
          <Skeleton width={14} height={14} />
          <Skeleton width={`${60 + Math.random() * 40}%`} height={14} />
        </div>
      ))}
    </div>
  );
}

// 项目卡片骨架屏
export function ProjectCardSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3" style={{ background: 'var(--color-bg-panel)' }}>
      <Skeleton variant="circular" width={28} height={28} />
      <div className="flex-1 space-y-2">
        <Skeleton width="40%" height={14} />
        <Skeleton width="80%" height={12} />
      </div>
      <Skeleton width={60} height={12} />
    </div>
  );
}
