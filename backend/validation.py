"""Central patient validation used by every write endpoint."""

import re
from datetime import datetime, timedelta, timezone

from constants import DEPARTMENTS, DOCTORS, GENDERS, STATUSES, WARDS

INDIA_TIME = timezone(timedelta(hours=5, minutes=30))
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def india_today():
    """Return today's calendar date in India Standard Time (UTC+05:30)."""
    return datetime.now(INDIA_TIME).date()


def validate_patient_data(patient_data, status_required=True):
    """Return cleaned permitted fields and a field-to-error dictionary."""
    if not isinstance(patient_data, dict):
        return {}, {"body": "Request body must be a JSON object."}

    cleaned = {}
    errors = {}

    name = patient_data.get("name")
    if not isinstance(name, str):
        errors["name"] = "Name is required and must be text."
    else:
        name = name.strip()
        if not name:
            errors["name"] = "Name is required."
        elif not re.fullmatch(r"[A-Za-z ]+", name):
            errors["name"] = "Name may contain letters and spaces only."
        else:
            cleaned["name"] = name

    age = patient_data.get("age")
    if type(age) is not int:
        errors["age"] = "Age is required and must be a whole number."
    elif age < 0 or age > 120:
        errors["age"] = "Age must be between 0 and 120."
    else:
        cleaned["age"] = age

    option_fields = {
        "gender": (GENDERS, "Gender"),
        "ward": (WARDS, "Ward"),
        "department": (DEPARTMENTS, "Department"),
        "doctor": (DOCTORS, "Doctor"),
    }
    for field, (allowed_values, label) in option_fields.items():
        value = patient_data.get(field)
        if not isinstance(value, str) or not value:
            errors[field] = f"{label} is required."
        elif value not in allowed_values:
            errors[field] = f"Choose a valid {label.lower()} from the options."
        else:
            cleaned[field] = value

    admission_date = patient_data.get("admission_date")
    if not isinstance(admission_date, str) or not admission_date:
        errors["admission_date"] = "Admission date is required."
    elif not DATE_PATTERN.fullmatch(admission_date):
        errors["admission_date"] = "Admission date must use YYYY-MM-DD format."
    else:
        try:
            parsed_date = datetime.strptime(admission_date, "%Y-%m-%d").date()
        except ValueError:
            errors["admission_date"] = "Admission date must be a valid calendar date."
        else:
            if parsed_date > india_today():
                errors["admission_date"] = "Admission date cannot be in the future."
            else:
                cleaned["admission_date"] = admission_date

    status = patient_data.get("status")
    if "status" not in patient_data and not status_required:
        cleaned["status"] = "Admitted"
    elif not isinstance(status, str) or status not in STATUSES:
        errors["status"] = "Status must be Admitted or Discharged."
    else:
        cleaned["status"] = status

    return cleaned, errors
