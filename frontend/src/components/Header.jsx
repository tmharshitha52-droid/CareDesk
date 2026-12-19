import { Cross } from 'lucide-react';

export default function Header({ activeSection, onSectionChange }) {
  return (
    <header className="header">
      <div className="header-inner">
        <span className="brand-mark" aria-hidden="true"><Cross size={20} strokeWidth={2.5} /></span>
        <div className="brand-copy">
          <span className="brand-name">CareDesk</span>
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-caption">Patient Admission Management</span>
        </div>
        <nav className="section-nav" aria-label="Main navigation">
          <button type="button" className={activeSection === 'overview' ? 'active' : ''} aria-current={activeSection === 'overview' ? 'page' : undefined} onClick={() => onSectionChange('overview')}>Overview</button>
          <button type="button" className={activeSection === 'patients' ? 'active' : ''} aria-current={activeSection === 'patients' ? 'page' : undefined} onClick={() => onSectionChange('patients')}>Patient Management</button>
        </nav>
      </div>
    </header>
  );
}
