export function BrandMark() {
  return (
    <div className="fixed bottom-6 right-6 z-50 hidden md:block">
      <a
        href="https://deerflow.tech"
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-2 rounded-full border border-rule/20 bg-paper/80 px-3 py-1.5 text-[10px] text-ink-muted backdrop-blur-sm transition-all duration-500 hover:border-clay/40 hover:text-clay"
        title="Created by Deerflow"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-clay/60 transition-colors duration-500 group-hover:bg-clay" />
        <span className="smallcaps tracking-[0.15em]">词脉</span>
      </a>
    </div>
  );
}
