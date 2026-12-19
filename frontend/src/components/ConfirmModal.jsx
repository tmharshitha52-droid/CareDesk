import { useRef } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useDialogAccessibility } from '../utils/useDialogAccessibility.js';

export default function ConfirmModal({ type, patient, isPending, onCancel, onConfirm }) {
  const isDelete = type === 'delete';
  const Icon = isDelete ? AlertCircle : CheckCircle2;
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onCancel);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !isPending) onCancel(); }}>
      <section ref={dialogRef} tabIndex={-1} className="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description">
        <header className="modal-header">
          <div className="confirm-heading">
            <span className={`confirm-icon ${isDelete ? 'danger-icon' : 'teal-icon'}`}><Icon size={20} /></span>
            <h2 id="confirm-title">{isDelete ? 'Delete Patient?' : 'Discharge Patient?'}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onCancel} disabled={isPending}><X size={18} /></button>
        </header>
        <div className="confirm-content" id="confirm-description">
          <div className="confirm-patient"><strong>{patient.name}</strong><span>{patient.ward} · {patient.department}</span></div>
          <p>{isDelete ? 'This patient record will be permanently removed from the current list.' : <>The patient&apos;s status will change to <strong className="text-success">Discharged</strong> while their admission record remains available for review.</>}</p>
        </div>
        <footer className="modal-footer">
          <button className="secondary-button" type="button" onClick={onCancel} disabled={isPending}>Cancel</button>
          <button className={isDelete ? 'danger-button' : 'primary-button'} type="button" onClick={onConfirm} disabled={isPending}>{isPending ? 'Please wait...' : isDelete ? 'Delete Patient' : 'Confirm Discharge'}</button>
        </footer>
      </section>
    </div>
  );
}
