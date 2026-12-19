"""CareDesk patient management REST API."""

import os
import re
from pathlib import Path

from bson import ObjectId
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import DESCENDING
from pymongo.errors import PyMongoError

from constants import DEPARTMENTS, DOCTORS, GENDERS, STATUSES, WARDS
from database import get_patients_collection
from validation import validate_patient_data

load_dotenv(Path(__file__).resolve().parent / ".env")

app = Flask(__name__)
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").strip()
CORS(app, resources={r"/api/*": {"origins": frontend_url}})


def success_response(message, data=None, status_code=200):
    response_data = {"success": True, "message": message}
    if data is not None:
        response_data["data"] = data
    return jsonify(response_data), status_code


def error_response(message, status_code=400, errors=None):
    response_data = {"success": False, "message": message}
    if errors:
        response_data["errors"] = errors
    return jsonify(response_data), status_code


def database_error_response(error):
    if isinstance(error, RuntimeError):
        return error_response(str(error), 503)
    if isinstance(error, PyMongoError):
        return error_response("MongoDB is unavailable. Check the Atlas connection and try again.", 503)
    return error_response("An unexpected server error occurred.", 500)


def patient_to_json(patient):
    """Convert the MongoDB ObjectId to a string for JSON responses."""
    result = dict(patient)
    result["_id"] = str(result["_id"])
    return result


def parse_patient_id(patient_id):
    if not ObjectId.is_valid(patient_id):
        return None
    return ObjectId(patient_id)


def get_json_object():
    if not request.is_json:
        return None, error_response("Request body must be valid JSON.")

    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return None, error_response("Request body must be a JSON object.")

    return body, None


@app.get("/api/health")
def health_check():
    try:
        collection = get_patients_collection()
        collection.database.command("ping")
        return success_response(
            "Backend and database are available.",
            {"backend": "running", "database": "connected"},
        )
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.get("/api/options")
def get_options():
    options = {
        "genders": GENDERS,
        "wards": WARDS,
        "departments": DEPARTMENTS,
        "doctors": DOCTORS,
        "statuses": STATUSES,
    }
    return success_response("Options retrieved successfully.", options)


@app.get("/api/patients")
def get_patients():
    query = {}
    search = request.args.get("search", "").strip()
    ward = request.args.get("ward", "").strip()
    department = request.args.get("department", "").strip()
    doctor = request.args.get("doctor", "").strip()

    if search:
        query["name"] = {"$regex": re.escape(search), "$options": "i"}
    if ward:
        query["ward"] = ward
    if department:
        query["department"] = department
    if doctor:
        query["doctor"] = doctor

    try:
        collection = get_patients_collection()
        documents = collection.find(query).sort("admission_date", DESCENDING)
        patients = [patient_to_json(patient) for patient in documents]
        return success_response("Patients retrieved successfully.", patients)
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.get("/api/patients/<patient_id>")
def get_patient(patient_id):
    object_id = parse_patient_id(patient_id)
    if object_id is None:
        return error_response("Patient ID is invalid.")

    try:
        patient = get_patients_collection().find_one({"_id": object_id})
        if patient is None:
            return error_response("Patient was not found.", 404)
        return success_response("Patient retrieved successfully.", patient_to_json(patient))
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.post("/api/patients")
def add_patient():
    body, body_error = get_json_object()
    if body_error:
        return body_error

    cleaned_patient, errors = validate_patient_data(body, status_required=False)
    if errors:
        return error_response("Please correct the patient details.", 400, errors)

    try:
        collection = get_patients_collection()
        insert_result = collection.insert_one(cleaned_patient)
        patient = collection.find_one({"_id": insert_result.inserted_id})
        return success_response("Patient added successfully.", patient_to_json(patient), 201)
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.put("/api/patients/<patient_id>")
def update_patient(patient_id):
    object_id = parse_patient_id(patient_id)
    if object_id is None:
        return error_response("Patient ID is invalid.")

    try:
        collection = get_patients_collection()
        existing_patient = collection.find_one({"_id": object_id})
        if existing_patient is None:
            return error_response("Patient was not found.", 404)

        body, body_error = get_json_object()
        if body_error:
            return body_error

        cleaned_patient, errors = validate_patient_data(body)
        if errors:
            return error_response("Please correct the patient details.", 400, errors)

        collection.update_one({"_id": object_id}, {"$set": cleaned_patient})
        updated_patient = collection.find_one({"_id": object_id})
        return success_response("Patient updated successfully.", patient_to_json(updated_patient))
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.delete("/api/patients/<patient_id>")
def delete_patient(patient_id):
    object_id = parse_patient_id(patient_id)
    if object_id is None:
        return error_response("Patient ID is invalid.")

    try:
        collection = get_patients_collection()
        existing_patient = collection.find_one({"_id": object_id})
        if existing_patient is None:
            return error_response("Patient was not found.", 404)

        collection.delete_one({"_id": object_id})
        return success_response("Patient deleted successfully.")
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


@app.patch("/api/patients/<patient_id>/discharge")
def discharge_patient(patient_id):
    object_id = parse_patient_id(patient_id)
    if object_id is None:
        return error_response("Patient ID is invalid.")

    try:
        collection = get_patients_collection()
        patient = collection.find_one({"_id": object_id})
        if patient is None:
            return error_response("Patient was not found.", 404)

        if patient.get("status") != "Discharged":
            collection.update_one(
                {"_id": object_id},
                {"$set": {"status": "Discharged"}},
            )
            patient = collection.find_one({"_id": object_id})

        return success_response("Patient is discharged.", patient_to_json(patient))
    except (RuntimeError, PyMongoError) as error:
        return database_error_response(error)
    except Exception:
        return error_response("An unexpected server error occurred.", 500)


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
