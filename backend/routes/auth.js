import express from "express";
import { signupPatient, signupDoctor } from "../controllers/authControllers.js"

const router= express.Router();


router.post("/signup/patient", signupPatient);
// router.post("/signin/patient", signinPatient);
router.post("/signup/doctor", signupDoctor);

export default router;