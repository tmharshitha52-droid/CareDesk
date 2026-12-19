import { BedDouble, UserCheck, Users } from 'lucide-react';

const cards = [
  { key: 'total', label: 'Total Patients', icon: Users, iconClass: 'icon-blue' },
  { key: 'admitted', label: 'Admitted Patients', icon: BedDouble, iconClass: 'icon-amber' },
  { key: 'discharged', label: 'Discharged Patients', icon: UserCheck, iconClass: 'icon-green' },
];

export default function DashboardCards({ patients }) {
  const counts = {
    total: patients.length,
    admitted: patients.filter((patient) => patient.status === 'Admitted').length,
    discharged: patients.filter((patient) => patient.status === 'Discharged').length,
  };

  return (
    <section className="dashboard" aria-label="Patient Overview">
      {cards.map(({ key, label, icon: Icon, iconClass }) => (
        <article className="summary-card" key={key}>
          <div>
            <p className="summary-label">{label}</p>
            <p className="summary-value">{counts[key]}</p>
          </div>
          <span className={`summary-icon ${iconClass}`} aria-hidden="true"><Icon size={21} /></span>
        </article>
      ))}
    </section>
  );
}
