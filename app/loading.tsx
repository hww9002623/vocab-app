export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="text-center fade-in">
        <div className="relative inline-block mb-4">
          <div className="absolute inset-0 rounded-full bg-clay/20 pulse-ring" />
          <div className="w-12 h-12 rounded-full border-2 border-clay/30 border-t-clay animate-spin relative z-10" />
        </div>
        <p className="font-serif text-xl text-ink-soft">加载中</p>
        <p className="text-xs text-ink-muted mt-2">请稍候...</p>
      </div>
    </div>
  );
}
