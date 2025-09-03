import supabase from "../main_server.js"
import { add_patient_profile } from "../models/patient.js";
import { add_doctor_profile } from "../models/doctor.js";

const signupPatient = async (req, res) => {
	//This is to check if everything is still working!
  try {
    const { email, password, firstName, lastName, gender = null, age = null, phone_no = null } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email and password are required" });

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      return res.json({
        status: error.status,
        code: error.code,
        reason: error.reason || error.message || "none"
      });
    }

    const result = await add_patient_profile(data.user.id, firstName, lastName, email, gender, phone_no, age);
    if (result?.startsWith?.("Error")) {
      return res.status(400).json({ error: result });
    }

    return res.json({
      message: "Signup Successful",
      user: {
        id: data.user.id,
        email: data.user.email,
        phone_no: data.user.phone || null
      },
      session: data.session ? {
        access_token: data.session.access_token,
        expires_in: data.session.expires_in,
        refresh_token: data.session.refresh_token
      } : null
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

const signinPatient = async (req, res) => {
  // implement later
}

const signupDoctor = async (req, res) => {
  try {
    const { email, password, firstName, lastName, gender = null, age = null, spec = null } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email and password are required" });

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      return res.json({
        status: error.status,
        code: error.code,
        reason: error.reason || error.message || "none"
      });
    }

    const result = await add_doctor_profile(data.user.id, firstName, lastName, email, gender, spec, age);
    if (result?.startsWith?.("Error")) {
      return res.status(400).json({ error: result });
    }
    return res.json({
      message: "Signup Successful",
      user: {
        id: data.user.id,
        email: data.user.email,
        spec: spec || null
      },
      session: data.session ? {
        access_token: data.session.access_token,
        expires_in: data.session.expires_in,
        refresh_token: data.session.refresh_token
      } : null
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

export { signinPatient, signupPatient, signupDoctor };
