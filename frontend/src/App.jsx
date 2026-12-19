import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import Header from './components/Header.jsx';
import DashboardCards from './components/DashboardCards.jsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx';
import PatientFilters from './components/PatientFilters.jsx';
import PatientTable from './components/PatientTable.jsx';
import PatientForm from './components/PatientForm.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import { addPatient, deletePatient, dischargePatient, getOptions, getPatients, updatePatient } from './services/api.js';

const emptyFilters = { search: '', ward: '', department: '', doctor: '' };
const emptyOptions = { genders: [], wards: [], departments: [], doctors: [], statuses: [] };

export default function App() {
  const [patients, setPatients] = useState([]);
  const [visiblePatients, setVisiblePatients] = useState([]);
  const [options, setOptions] = useState(emptyOptions);
  const [filters, setFilters] = useState(emptyFilters);
  const [formPatient, setFormPatient] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [isActionPending, setIsActionPending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');
  const filterRequestId = useRef(0);

  useEffect(() => {
    let active = true;
    getOptions()
      .then((patientOptions) => { if (active) setOptions(patientOptions); })
      .catch((error) => { if (active) setNotice({ message: error.message, type: 'error' }); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const requestId = ++filterRequestId.current;
    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const [allRecords, matchingRecords] = await Promise.all([getPatients(), getPatients(filters)]);
        if (filterRequestId.current === requestId) {
          setPatients(allRecords);
          setVisiblePatients(matchingRecords);
        }
      } catch (error) {
        if (filterRequestId.current === requestId) {
          setLoadError(error.message);
          setNotice({ message: error.message, type: 'error' });
        }
      } finally {
        if (filterRequestId.current === requestId) setIsLoading(false);
      }
    }, 200);
    return () => window.clearTimeout(timeoutId);
  }, [filters]);

  async function refreshPatients() {
    const [allRecords, matchingRecords] = await Promise.all([
      getPatients(),
      getPatients(filters),
    ]);
    setPatients(allRecords);
    setVisiblePatients(matchingRecords);
    setLoadError('');
  }

  function showNotice(message, type = 'success') {
    setNotice({ message, type });
  }

  function handleFilterChange(name, value) {
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }));
  }

  function handleClearFilters() {
    setFilters({ ...emptyFilters });
  }

  function handleAddPatient() {
    setFormPatient(null);
    setIsFormOpen(true);
  }

  function handleEditPatient(patient) {
    setFormPatient(patient);
    setIsFormOpen(true);
  }

  async function handleSavePatient(patientDetails) {
    setIsSaving(true);
    try {
      if (formPatient) {
        await updatePatient(formPatient._id, patientDetails);
      } else {
        await addPatient(patientDetails);
      }
    } catch (error) {
      showNotice(error.message, 'error');
      setIsSaving(false);
      return { errors: error.errors || {} };
    }

    setIsFormOpen(false);
    showNotice(formPatient ? 'Patient record updated successfully.' : 'Patient record added successfully.');
    try {
      await refreshPatients();
    } catch (error) {
      showNotice(error.message, 'error');
    }
    setIsSaving(false);
    return null;
  }

  function handleDeletePatient(patient) {
    setConfirmation({ type: 'delete', patient });
  }

  function handleDischargePatient(patient) {
    setConfirmation({ type: 'discharge', patient });
  }

  async function handleConfirmAction() {
    if (!confirmation || isActionPending) return;
    setIsActionPending(true);
    try {
      if (confirmation.type === 'delete') {
        await deletePatient(confirmation.patient._id);
      } else {
        await dischargePatient(confirmation.patient._id);
      }
      setConfirmation(null);
      showNotice(confirmation.type === 'delete' ? 'Patient record deleted successfully.' : 'Patient discharged successfully.');
      await refreshPatients();
    } catch (error) {
      showNotice(error.message, 'error');
    } finally {
      setIsActionPending(false);
    }
  }

  return (
    <div className="app-shell">
      <Header activeSection={activeSection} onSectionChange={setActiveSection} />
      <main className="page-content">
        {activeSection === 'overview' ? <>
          <section className="page-heading"><div><h1>Overview</h1><p>Patient admissions at a glance.</p></div></section>
          <AnalyticsDashboard patients={patients} wards={options.wards} isLoading={isLoading} loadError={loadError} onRetry={() => setFilters({ ...filters })} onViewPatients={() => setActiveSection('patients')} />
        </> : <>
        <section className="page-heading">
          <div>
            <h1>Patient Management</h1>
            <p>Manage patient admissions, records and discharges.</p>
          </div>
          <button className="primary-button add-button" type="button" onClick={handleAddPatient}><Plus size={17} />Add Patient</button>
        </section>

        <DashboardCards patients={patients} />

        <section className="records-panel" aria-label="Patient Records">
          <PatientFilters filters={filters} options={options} onFilterChange={handleFilterChange} onClear={handleClearFilters} resultCount={visiblePatients.length} totalCount={patients.length} />
          <PatientTable patients={visiblePatients} hasRecords={patients.length > 0} isLoading={isLoading} loadError={loadError} onRetry={() => setFilters({ ...filters })} onEdit={handleEditPatient} onDelete={handleDeletePatient} onDischarge={handleDischargePatient} onClear={handleClearFilters} />
        </section>
        </>}
      </main>

      {notice && <div className={`toast toast-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live="polite"><span>{notice.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={16} /></button></div>}
      {isFormOpen && <PatientForm patient={formPatient} options={options} isSaving={isSaving} onClose={() => setIsFormOpen(false)} onSave={handleSavePatient} />}
      {confirmation && <ConfirmModal type={confirmation.type} patient={confirmation.patient} isPending={isActionPending} onCancel={() => setConfirmation(null)} onConfirm={handleConfirmAction} />}
    </div>
  );
}
