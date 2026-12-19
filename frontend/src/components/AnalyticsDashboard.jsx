import { BedDouble, CalendarDays, UserCheck, Users } from 'lucide-react';
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const COLORS = ['#005eb8', '#007f3b'];
const dateKey = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(date);

export default function AnalyticsDashboard({ patients, wards: availableWards = [], isLoading, loadError, onRetry, onViewPatients }) {
  if (isLoading || loadError) return <section className="dashboard-state"><h2>{loadError ? 'Dashboard data is unavailable' : 'Loading dashboard...'}</h2><p>{loadError || 'Connecting to patient records. This may take a moment.'}</p>{loadError && <button className="secondary-button" onClick={onRetry}>Try Again</button>}</section>;
  const admitted = patients.filter((p) => p.status === 'Admitted');
  const discharged = patients.filter((p) => p.status === 'Discharged');
  const today = dateKey(new Date());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const key = dateKey(d); return { date: key.slice(5), count: patients.filter((p) => p.admission_date === key).length }; });
  const wards = availableWards.map((ward) => ({ ward, count: admitted.filter((p) => p.ward === ward).length }));
  const recent = [...patients].sort((a, b) => b.admission_date.localeCompare(a.admission_date)).slice(0, 5);
  const cards = [[Users, 'Total Patients', patients.length, 'icon-blue'], [BedDouble, 'Currently Admitted', admitted.length, 'icon-amber'], [UserCheck, 'Discharged', discharged.length, 'icon-green'], [CalendarDays, "Today's Admissions", patients.filter((p) => p.admission_date === today).length, 'icon-blue']];
  return <div className="analytics-dashboard">
    <section className="dashboard analytics-summary">{cards.map(([Icon, label, value, color]) => <article className="summary-card" key={label}><div><p className="summary-label">{label}</p><p className="summary-value">{value}</p></div><span className={'summary-icon ' + color}><Icon size={21} /></span></article>)}</section>
    {!patients.length ? <section className="dashboard-state"><h2>No patient records yet</h2><p>Dashboard statistics will appear when records are available.</p></section> : <>
      <div className="analytics-grid">
        <section className="analytics-panel"><h2>Patient Status Distribution</h2><div className="chart-area donut-chart"><ResponsiveContainer><PieChart><Pie data={[{ name: 'Admitted', value: admitted.length }, { name: 'Discharged', value: discharged.length }]} dataKey="value" innerRadius="58%" outerRadius="82%">{COLORS.map((color) => <Cell key={color} fill={color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><p>Admitted: {admitted.length} ({Math.round(admitted.length / patients.length * 100)}%) · Discharged: {discharged.length} ({Math.round(discharged.length / patients.length * 100)}%)</p></section>
        <section className="analytics-panel"><h2>Currently Admitted by Ward</h2><div className="chart-area"><ResponsiveContainer><BarChart data={wards} layout="vertical"><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="ward" width={80} /><Tooltip /><Bar dataKey="count" fill="#005eb8" /></BarChart></ResponsiveContainer></div></section>
        <section className="analytics-panel analytics-wide"><h2>Admissions · Last 7 Days</h2><div className="chart-area"><ResponsiveContainer><LineChart data={days}><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line dataKey="count" name="Admissions" stroke="#005eb8" strokeWidth={2} /></LineChart></ResponsiveContainer></div></section>
      </div>
      <section className="analytics-panel recent-panel"><div className="recent-heading"><h2>Recent Admissions</h2><button className="text-button" onClick={onViewPatients}>View All Patients</button></div><div className="recent-table-wrap"><table className="patient-table"><thead><tr><th>Patient</th><th>Ward</th><th>Department</th><th>Admission Date</th><th>Status</th></tr></thead><tbody>{recent.map((p) => <tr key={p._id}><td>{p.name}</td><td>{p.ward}</td><td>{p.department}</td><td>{p.admission_date}</td><td>{p.status}</td></tr>)}</tbody></table></div></section>
    </>}
  </div>;
}
