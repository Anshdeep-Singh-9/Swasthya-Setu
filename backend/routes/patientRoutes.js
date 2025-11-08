// backend/routes/patientRoutes.js

import express from "express";
import multer from "multer";
import {
  addPatientProfile,
  getPatientProfile,
  updatePatientProfile,
  savePrescriptionReport,
  getPrescriptionReports,
  listPatientAppointmentsHandler,
  bookPatientAppointmentHandler,
  createAppointmentRequestHandler,
  listAppointmentRequestsForPatientHandler,
  add_family_member,
  fetch_family_members,
  delete_family_member
} from "../controllers/patientController.js";
import { getNearbyHospitals } from "../controllers/hospitalController.js";

const router = express.Router();
const upload = multer();

router.post("/add_profile", addPatientProfile);

router.post("/get_profile", getPatientProfile);

router.post("/update_profile", updatePatientProfile);

router.post("/prescriptions/save", upload.single("file"), savePrescriptionReport);
router.post("/prescriptions/list", getPrescriptionReports);
router.post("/hospitals/nearby", getNearbyHospitals);
router.post("/appointments/list", listPatientAppointmentsHandler);
router.post("/appointments/book", bookPatientAppointmentHandler);
router.post("/appointments/request", createAppointmentRequestHandler);
router.get("/appointments/requests", listAppointmentRequestsForPatientHandler);
router.post("/family/add_member", add_family_member);
router.post("/family/fetch_members", fetch_family_members);
router.post("/family/delete_family_member", delete_family_member);

export default router;
