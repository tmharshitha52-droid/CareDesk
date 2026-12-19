"""Manually seed CareDesk with fictional demo patients."""

from datetime import timedelta
import random

from constants import DEPARTMENTS, DOCTORS, GENDERS, STATUSES, WARDS
from database import get_patients_collection
from validation import india_today, validate_patient_data

# Adjust these values to change the size and status mix of the demo dataset.
PATIENT_COUNT = 100
ADMITTED_COUNT = 65
TODAY_ADMISSION_COUNT = 8
RANDOM_SEED = 2026

FIRST_NAMES = [
    "Aarav", "Aditi", "Aditya", "Akash", "Ananya", "Arjun", "Asha", "Dev",
    "Diya", "Harshitha", "Ishaan", "Karthik", "Kavya", "Meera", "Neha",
    "Nikhil", "Priya", "Rahul", "Rohan", "Saanvi", "Sameer", "Sneha",
    "Tanvi", "Vikram", "Yash",
]

LAST_NAMES = [
    "Agarwal", "Bansal", "Chatterjee", "Deshmukh", "Gowda", "Iyer", "Jain",
    "Joshi", "Kapoor", "Kulkarni", "Kumar", "Malhotra", "Menon", "Nair",
    "Patel", "Patil", "Rao", "Reddy", "Shah", "Sharma", "Shetty", "Singh",
    "Verma", "Das", "Banerjee", "Pillai", "Mukherjee", "Naidu", "Chauhan",
    "Khan",
]


def make_admission_dates(count, today, generator):
    """Return dates over the last 30 days, with a varied recent trend."""
    date_offsets = [0] * min(TODAY_ADMISSION_COUNT, count)
    recent_offsets = [1] * 3 + [2] * 6 + [3] * 2 + [4] * 5 + [5] * 4 + [6]
    date_offsets.extend(recent_offsets[:max(0, count - len(date_offsets))])

    remaining = count - len(date_offsets)
    # Spread older admissions unevenly over days 7 through 29.
    older_offsets = list(range(7, 30))
    weights = [generator.randint(1, 5) for _ in older_offsets]
    date_offsets.extend(generator.choices(older_offsets, weights=weights, k=remaining))
    generator.shuffle(date_offsets)
    return [(today - timedelta(days=offset)).isoformat() for offset in date_offsets]


def generate_demo_records(count=PATIENT_COUNT, admitted_count=ADMITTED_COUNT, today=None):
    """Build fictional records that pass the same rules as the API."""
    if count < 0 or admitted_count < 0 or admitted_count > count:
        raise ValueError("Patient and admitted counts must be non-negative and consistent.")
    today = today or india_today()
    generator = random.Random(RANDOM_SEED)

    # Pair shuffled first and last names so records are distinct and names span regions.
    name_pairs = [(first, last) for first in FIRST_NAMES for last in LAST_NAMES]
    generator.shuffle(name_pairs)
    names = [f"{first} {last}" for first, last in name_pairs[:count]]
    admission_dates = make_admission_dates(count, today, generator)
    statuses = ["Admitted"] * admitted_count + ["Discharged"] * (count - admitted_count)
    generator.shuffle(statuses)

    records = []
    for index, name in enumerate(names):
        candidate = {
            "name": name,
            "age": generator.randint(1, 90),
            "gender": generator.choice(GENDERS),
            "ward": generator.choice(WARDS),
            "department": generator.choice(DEPARTMENTS),
            "doctor": generator.choice(DOCTORS),
            "admission_date": admission_dates[index],
            "status": statuses[index],
        }
        cleaned, errors = validate_patient_data(candidate)
        if errors:
            raise ValueError(f"Generated record failed validation: {errors}")
        records.append(cleaned)

    return records


def seed_demo_data():
    """Insert only demo names that are not already present; never replace records."""
    records = generate_demo_records()
    collection = get_patients_collection()
    generated_names = [record["name"] for record in records]

    existing_names = {
        document.get("name", "").casefold()
        for document in collection.find(
            {"name": {"$in": generated_names}}, {"name": 1}
        )
    }
    records_to_insert = [
        record for record in records
        if record["name"].casefold() not in existing_names
    ]

    if records_to_insert:
        collection.insert_many(records_to_insert)

    skipped_count = len(records) - len(records_to_insert)
    print(f"Inserted {len(records_to_insert)} demo patient records; skipped {skipped_count} existing names.")


if __name__ == "__main__":
    seed_demo_data()
