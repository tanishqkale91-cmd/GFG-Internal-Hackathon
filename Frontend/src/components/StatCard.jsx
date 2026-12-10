export default function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="bg-[#111c2e] border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <p className="text-slate-400 text-sm">{title}</p>
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h3 className="text-3xl font-bold text-white mt-4">
        {value}
      </h3>

      <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
    </div>
  );
}
