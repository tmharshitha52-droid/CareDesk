import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { validatePatient } from '../utils/validation.js';
import { useDialogAccessibility } from '../utils/useDialogAccessibility.js';

const emptyPatient = {
  name: '', age: '', gender: '', ward: '', department: '', doctor: '',
  admission_date: '', status: 'Admitted',
};

function FormField({ label, name, value, onChange, error, type = 'text', options }) {
  const commonProps = {
    id: name,
    name,
    required: true,
    value,
    onChange,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${name}-error` : undefined,
  };

  return (
    <label className="form-field" htmlFor={name}>
      <span className="field-label">{label} <span className="required-mark">*</span></span>
      {options ? (
        <select {...commonProps}><option value="">Select {label.toLowerCase()}</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>
      ) : <input {...commonProps} type={type} min={type === 'number' ? 0 : undefined} max={type === 'number' ? 120 : undefined} />}
      {error && <span className="field-error" id={`${name}-error`} role="alert">{error}</span>}
    </label>
  );
}

export default function PatientForm({ patient, options, isSaving, onClose, onSave }) {
  const isEditing = Boolean(patient);
  const [formData, setFormData] = useState(patient ? { ...patient } : { ...emptyPatient });
  const [errors, setErrors] = useState({});
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((currentData) => ({ ...currentData, [name]: value }));
    if (errors[name]) setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validatePatient(formData, options);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    const saveErrors = await onSave({ ...formData, age: Number(formData.age) });
    if (saveErrors?.errors) setErrors((currentErrors) => ({ ...currentErrors, ...saveErrors.errors }));
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section ref={dialogRef} tabIndex={-1} className="modal form-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
        <header className="modal-header">
          <h2 id="patient-form-title">{isEditing ? 'Edit Patient' : 'Add Patient'}</h2>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose} disabled={isSaving}><X size={18} /></button>
        </header>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <FormField label="Patient Name" name="name" value={formData.name} onChange={handleChange} error={errors.name} />
            <FormField label="Age" name="age" type="number" value={formData.age} onChange={handleChange} error={errors.age} />
            <FormField label="Gender" name="gender" value={formData.gender} onChange={handleChange} error={errors.gender} options={options.genders} />
            <FormField label="Ward" name="ward" value={formData.ward} onChange={handleChange} error={errors.ward} options={options.wards} />
            <FormField label="Department" name="department" value={formData.department} onChange={handleChange} error={errors.department} options={options.departments} />
            <FormField label="Doctor" name="doctor" value={formData.doctor} onChange={handleChange} error={errors.doctor} options={options.doctors} />
            <FormField label="Admission Date" name="admission_date" type="date" value={formData.admission_date} onChange={handleChange} error={errors.admission_date} />
            <FormField label="Status" name="status" value={formData.status} onChange={handleChange} error={errors.status} options={options.statuses} />
          </div>
          <footer className="modal-footer">
            <button className="secondary-button" type="button" onClick={onClose} disabled={isSaving}>Cancel</button>
            <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Patient'}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
