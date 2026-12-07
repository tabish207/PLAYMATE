export function HeroBanner() {
  return (
    <div className="relative overflow-hidden bg-slate-950 py-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
      {/* Background Glow Effect */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500 via-slate-900 to-slate-950 pointer-events-none" />

      <div className="relative max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold tracking-wide uppercase">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Islamabad &amp; Rawalpindi&apos;s Sports Marketplace
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
          Find Your Game. <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">Play Today.</span>
        </h1>

        <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
          Connect with local players, book turfs, and organize matches for football, padel, cricket, and more instantly.
        </p>
      </div>
    </div>
  );
}