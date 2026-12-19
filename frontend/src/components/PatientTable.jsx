import { BedDouble, Check, CheckCircle2, Clock3, Pencil, SearchX, Trash2 } from 'lucide-react';

function PatientStatus({ status }) {
  const discharged = status === 'Discharged';
  const Icon = discharged ? Check : Clock3;
  return <span className={`status-badge ${discharged ? 'status-discharged' : 'status-admitted'}`}><Icon size={14} />{status}</span>;
}

export default function PatientTable({ patients, hasRecords, isLoading, loadError, onRetry, onEdit, onDelete, onDischarge, onClear }) {
  if (isLoading || loadError || !patients.length) {
    const noRecords = !isLoading && !loadError && !hasRecords;
    const noMatches = !isLoading && !loadError && hasRecords && !patients.length;
    return (
      <div className="empty-state" aria-live="polite">
        <span className="empty-icon">{isLoading ? <Clock3 size={22} /> : loadError ? <SearchX size={22} /> : noRecords ? <BedDouble size={22} /> : <SearchX size={22} />}</span>
        <h2>{isLoading ? 'Loading patient records...' : loadError ? 'Could not load patient records' : noMatches ? 'No matching patient records' : 'No patient records yet'}</h2>
        <p>{loadError || (noMatches ? 'No patients matched your current search or filter criteria. Clear filters to view all records.' : noRecords ? 'Admit your first patient to begin tracking ward assignments, attending doctors, and discharges.' : '')}</p>
        {loadError && <button type="button" className="secondary-button" onClick={onRetry}>Try Again</button>}
        {noMatches && <button type="button" className="secondary-button" onClick={onClear}>Clear Filters</button>}
      </div>
    );
  }

  return (
    <>
    <div className="table-scroll">
      <table className="patient-table">
        <thead><tr><th>Patient Name</th><th>Age</th><th>Gender</th><th>Ward</th><th>Department</th><th>Doctor</th><th>Admission Date</th><th>Status</th><th className="actions-heading">Actions</th></tr></thead>
        <tbody>
          {patients.map((patient) => (
            <tr key={patient._id}>
              <td className="patient-name">{patient.name}</td><td>{patient.age}</td><td className="muted-cell">{patient.gender}</td><td>{patient.ward}</td><td>{patient.department}</td><td>{patient.doctor}</td><td className="muted-cell">{patient.admission_date}</td>
              <td><PatientStatus status={patient.status} /></td>
              <td><div className="row-actions">
                <button type="button" aria-label={`Edit ${patient.name}`} title="Edit patient" onClick={() => onEdit(patient)}><Pencil size={16} /></button>
                {patient.status === 'Admitted' && <button type="button" aria-label={`Discharge ${patient.name}`} title="Discharge patient" onClick={() => onDischarge(patient)}><CheckCircle2 size={17} /></button>}
                <button type="button" aria-label={`Delete ${patient.name}`} title="Delete patient" onClick={() => onDelete(patient)}><Trash2 size={16} /></button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="mobile-patient-list">
      {patients.map((patient) => (
        <article className="mobile-patient-card" key={patient._id}>
          <header className="mobile-card-header">
            <div><h2>{patient.name}</h2><p>{patient.age} yrs · {patient.gender}</p></div>
            <PatientStatus status={patient.status} />
          </header>
          <div className="mobile-card-details">
            <div><span>Ward</span><strong>{patient.ward}</strong></div>
            <div><span>Department</span><strong>{patient.department}</strong></div>
            <div><span>Doctor</span><strong>{patient.doctor}</strong></div>
            <div><span>Admission Date</span><strong>{patient.admission_date}</strong></div>
          </div>
          <footer className="mobile-card-actions">
            <button type="button" onClick={() => onEdit(patient)}><Pencil size={14} />Edit</button>
            {patient.status === 'Admitted' && <button type="button" className="mobile-discharge-action" onClick={() => onDischarge(patient)}><CheckCircle2 size={14} />Discharge</button>}
            <button type="button" className="mobile-delete-action" onClick={() => onDelete(patient)}><Trash2 size={14} />Delete</button>
          </footer>
        </article>
      ))}
    </div>
    </>
  );
}
