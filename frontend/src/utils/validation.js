export function validatePatient(patient, options) {
  const errors = {};

  if (!patient.name.trim() || !/^[A-Za-z ]+$/.test(patient.name.trim())) {
    errors.name = 'Patient name is required and must contain only letters and spaces.';
  }

  const age = Number(patient.age);
  if (patient.age === '' || !Number.isInteger(age) || age < 0 || age > 120) {
    errors.age = 'Age is required and must be a whole number between 0 and 120.';
  }
  if (!options.genders.includes(patient.gender)) errors.gender = 'Please select a gender.';
  if (!options.wards.includes(patient.ward)) errors.ward = 'Please select a ward.';
  if (!options.departments.includes(patient.department)) errors.department = 'Please select a department.';
  if (!options.doctors.includes(patient.doctor)) errors.doctor = 'Please select a doctor.';

  const todayInIndia = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  if (!patient.admission_date) {
    errors.admission_date = 'Admission date is required.';
  } else {
    const parsedDate = new Date(`${patient.admission_date}T00:00:00Z`);
    const isValidCalendarDate = !Number.isNaN(parsedDate.getTime())
      && parsedDate.toISOString().slice(0, 10) === patient.admission_date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(patient.admission_date) || !isValidCalendarDate || patient.admission_date > todayInIndia) {
      errors.admission_date = 'Admission date must be valid and cannot be in the future.';
    }
  }
  if (!['Admitted', 'Discharged'].includes(patient.status)) {
    errors.status = 'Please select a valid patient status.';
  }

  return errors;
}
