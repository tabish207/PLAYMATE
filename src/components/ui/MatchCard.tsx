export function MatchCard({ match }: { match: any }) {
  return (
    <div className="group relative bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-[0_0_30px_rgba(16,185,129,0.1)] hover:-translate-y-1">
      
      {/* Top Header Row */}
      <div className="flex items-center justify-between mb-4">
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium border border-emerald-500/20">
          {match.sport || "Football"}
        </span>
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{match.spotsLeft || 2} spots left</span>
        </div>
      </div>

      {/* Match Title & Venue */}
      <h3 className="text-lg font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-1">
        {match.title || "Evening Turf Match"}
      </h3>
      <p className="text-sm text-slate-400 mt-1 flex items-center gap-1">
        📍 {match.venue || "F-7/2 Multi-Purpose Court, Islamabad"}
      </p>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-slate-800/80 text-xs text-slate-300">
        <div>
          <span className="text-slate-500 block mb-0.5">Date &amp; Time</span>
          <span className="font-semibold text-slate-200">{match.date || "Today, 8:00 PM"}</span>
        </div>
        <div>
          <span className="text-slate-500 block mb-0.5">Cost per person</span>
          <span className="font-semibold text-emerald-400">Rs. {match.price || "500"}</span>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-6">
        <button className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-emerald-500 text-white font-medium text-sm transition-colors duration-200 shadow-sm border border-slate-700/60 hover:border-emerald-400">
          View Details &amp; Join
        </button>
      </div>

    </div>
  );
}