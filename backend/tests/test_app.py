"""Backend API tests using an in-memory collection; no Atlas account is needed."""

import copy
import re
import unittest
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId
from pymongo.errors import ServerSelectionTimeoutError

import app as caredesk_app
from validation import india_today


class MemoryCursor(list):
    def sort(self, field, direction):
        return MemoryCursor(sorted(self, key=lambda item: item.get(field, ""), reverse=direction < 0))


class MemoryCollection:
    def __init__(self):
        self.documents = []
        self.database = SimpleNamespace(command=lambda name: {"ok": 1.0})

    def matches(self, document, query):
        for field, expected in query.items():
            actual = document.get(field)
            if isinstance(expected, dict) and "$regex" in expected:
                flags = re.IGNORECASE if expected.get("$options") == "i" else 0
                if not isinstance(actual, str) or re.search(expected["$regex"], actual, flags) is None:
                    return False
            elif actual != expected:
                return False
        return True

    def find(self, query):
        return MemoryCursor(copy.deepcopy([doc for doc in self.documents if self.matches(doc, query)]))

    def find_one(self, query):
        for document in self.documents:
            if self.matches(document, query):
                return copy.deepcopy(document)
        return None

    def insert_one(self, document):
        stored = copy.deepcopy(document)
        stored["_id"] = ObjectId()
        self.documents.append(stored)
        return SimpleNamespace(inserted_id=stored["_id"])

    def update_one(self, query, update):
        for document in self.documents:
            if self.matches(document, query):
                document.update(copy.deepcopy(update.get("$set", {})))
                return SimpleNamespace(modified_count=1)
        return SimpleNamespace(modified_count=0)

    def delete_one(self, query):
        for index, document in enumerate(self.documents):
            if self.matches(document, query):
                del self.documents[index]
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)


class PatientApiTests(unittest.TestCase):
    def setUp(self):
        caredesk_app.app.config["TESTING"] = True
        self.client = caredesk_app.app.test_client()
        self.collection = MemoryCollection()
        self.collection_patch = patch(
            "app.get_patients_collection", return_value=self.collection
        )
        self.collection_patch.start()
        self.addCleanup(self.collection_patch.stop)

    def valid_patient(self, **changes):
        patient = {
            "name": "Rahul Kumar",
            "age": 32,
            "gender": "Male",
            "ward": "Ward 1A",
            "department": "Cardiology",
            "doctor": "Dr. Aris Thorne",
            "admission_date": india_today().isoformat(),
        }
        patient.update(changes)
        return patient

    def add_patient(self, **changes):
        return self.client.post("/api/patients", json=self.valid_patient(**changes))

    def test_health_and_options(self):
        health = self.client.get("/api/health")
        options = self.client.get("/api/options")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.get_json()["data"]["database"], "connected")
        self.assertIn("ICU", options.get_json()["data"]["wards"])
        self.assertIn("Dr. Aris Thorne", options.get_json()["data"]["doctors"])

    def test_cors_allows_configured_local_frontend(self):
        response = self.client.get(
            "/api/options", headers={"Origin": "http://localhost:5173"}
        )
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), "http://localhost:5173")

    def test_add_patient_defaults_status_and_returns_string_id(self):
        response = self.client.post("/api/patients", json=self.valid_patient())
        body = response.get_json()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(body["data"]["status"], "Admitted")
        self.assertIsInstance(body["data"]["_id"], str)
        self.assertNotIn("_id", self.valid_patient())

    def test_add_patient_preserves_allowed_status_and_ignores_extra_fields(self):
        response = self.client.post(
            "/api/patients", json=self.valid_patient(status="Discharged", is_admin=True)
        )
        body = response.get_json()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(body["data"]["status"], "Discharged")
        self.assertNotIn("is_admin", body["data"])

    def test_rejects_missing_malformed_and_non_object_json(self):
        missing = self.client.post("/api/patients", data="not json", content_type="application/json")
        scalar = self.client.post("/api/patients", json=[1, 2])
        self.assertEqual(missing.status_code, 400)
        self.assertEqual(scalar.status_code, 400)

    def test_rejects_invalid_patient_fields(self):
        invalid_cases = [
            ({"name": ""}, "name"),
            ({"name": "Rahul2"}, "name"),
            ({"age": -1}, "age"),
            ({"age": 121}, "age"),
            ({"age": 2.5}, "age"),
            ({"age": True}, "age"),
            ({"age": "32"}, "age"),
            ({"gender": "Unknown"}, "gender"),
            ({"ward": "General"}, "ward"),
            ({"department": "Unknown"}, "department"),
            ({"doctor": "Dr. Nobody"}, "doctor"),
            ({"status": None}, "status"),
            ({"admission_date": "2026-02-30"}, "admission_date"),
            ({"admission_date": (india_today() + timedelta(days=1)).isoformat()}, "admission_date"),
        ]
        for changes, field in invalid_cases:
            with self.subTest(changes=changes):
                response = self.client.post("/api/patients", json=self.valid_patient(**changes))
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.get_json()["errors"])

    def test_accepts_age_boundaries(self):
        for age in (0, 120):
            with self.subTest(age=age):
                response = self.client.post("/api/patients", json=self.valid_patient(age=age))
                self.assertEqual(response.status_code, 201)

    def test_get_all_patients_sorts_by_admission_date_newest_first(self):
        yesterday = (india_today() - timedelta(days=1)).isoformat()
        today = india_today().isoformat()
        self.client.post("/api/patients", json=self.valid_patient(name="Older Patient", admission_date=yesterday))
        self.client.post("/api/patients", json=self.valid_patient(name="Newer Patient", admission_date=today))

        response = self.client.get("/api/patients")
        names = [patient["name"] for patient in response.get_json()["data"]]
        self.assertEqual(response.status_code, 200)
        self.assertEqual(names, ["Newer Patient", "Older Patient"])

    def test_list_search_filters_and_combines_parameters(self):
        self.client.post("/api/patients", json=self.valid_patient())
        self.client.post(
            "/api/patients",
            json=self.valid_patient(name="Ravi Kumar", ward="ICU", department="Neurology", doctor="Dr. Priya Nair"),
        )
        self.client.post(
            "/api/patients",
            json=self.valid_patient(name="Rahul Singh", ward="ICU", department="Cardiology"),
        )

        search = self.client.get("/api/patients?search=RAHUL")
        combined = self.client.get("/api/patients?search=rahul&ward=ICU&department=Cardiology")
        escaped = self.client.get("/api/patients?search=.*")
        self.assertEqual(len(search.get_json()["data"]), 2)
        self.assertEqual(len(combined.get_json()["data"]), 1)
        self.assertEqual(escaped.get_json()["data"], [])

    def test_get_patient_handles_invalid_and_missing_ids(self):
        invalid = self.client.get("/api/patients/not-an-object-id")
        missing = self.client.get(f"/api/patients/{ObjectId()}")
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(missing.status_code, 404)

    def test_update_patient_and_reject_missing_record(self):
        created = self.add_patient().get_json()["data"]
        updated = self.client.put(
            f"/api/patients/{created['_id']}",
            json=self.valid_patient(name="Rahul Updated", age=33, status="Admitted"),
        )
        missing = self.client.put(
            f"/api/patients/{ObjectId()}", json=self.valid_patient(status="Admitted")
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["data"]["name"], "Rahul Updated")
        self.assertEqual(missing.status_code, 404)

    def test_discharge_keeps_record_and_is_idempotent(self):
        created = self.add_patient().get_json()["data"]
        url = f"/api/patients/{created['_id']}/discharge"
        first = self.client.patch(url)
        repeated = self.client.patch(url)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(repeated.get_json()["data"]["status"], "Discharged")
        self.assertIsNotNone(self.collection.find_one({"_id": ObjectId(created["_id"])}))

    def test_delete_and_missing_record(self):
        created = self.add_patient().get_json()["data"]
        response = self.client.delete(f"/api/patients/{created['_id']}")
        missing = self.client.delete(f"/api/patients/{created['_id']}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(missing.status_code, 404)

    def test_database_configuration_and_connection_errors_are_safe(self):
        with patch("app.get_patients_collection", side_effect=RuntimeError("MONGO_URI is missing. Add it to backend/.env.")):
            missing_config = self.client.get("/api/health")
        with patch("app.get_patients_collection", side_effect=ServerSelectionTimeoutError("private connection details")):
            unavailable = self.client.get("/api/health")
        self.assertEqual(missing_config.status_code, 503)
        self.assertIn("backend/.env", missing_config.get_json()["message"])
        self.assertEqual(unavailable.status_code, 503)
        self.assertNotIn("private connection details", unavailable.get_data(as_text=True))


if __name__ == "__main__":
    unittest.main()
