// doctor_models.js (updated and corrected)

import supabase from "../main_server.js";
import { register_patient } from "./receptionist_models.js";
import {
  computeAppointmentWindow,
  DEFAULT_DURATION_MINUTES,
  windowsOverlap,
} from "../utils/appointmentTime.js";

// =================== Utility Functions ===================

const generateMeetingLink = (appointmentId) => {
  const roomName = `SwasthyaSetu-Consultation-${appointmentId}-${Date.now()}`;
  return `https://meet.jit.si/${roomName}`;
};

const saveMeetingLink = async (appointmentId, meetingLink) => {
  return supabase
    .from("appointments")
    .update({ meeting_link: meetingLink })
    .eq("id", appointmentId)
    .select()
    .single();
};

// =================== Doctor Profile ===================

const getDoctorProfile = async (doctorId) => {
  return supabase.from("Doctor_Profile").select("*").eq("id", doctorId).single();
};

const updateDoctorProfile = async (doctorId, updates) => {
  const payload = {};

  if (updates.firstName !== undefined) payload.firstName = updates.firstName;
  if (updates.lastName !== undefined) payload.lastName = updates.lastName;
  if (updates.email !== undefined) payload.email = updates.email;
  if (updates.specialty !== undefined) payload.specs = updates.specialty;
  if (updates.gender !== undefined) payload.gender = updates.gender;
  if (updates.age !== undefined) payload.age = updates.age;

  if (Object.keys(payload).length === 0) return { data: null, error: null };

  const { data, error } = await supabase
    .from("Doctor_Profile")
    .update(payload)
    .eq("id", doctorId)
    .select()
    .single();

  return { data, error };
};

// =================== Doctor Analytics ===================

const getDoctorAnalytics = async (doctorId) => {
  try {
    const baseQuery = supabase.from("appointments");

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0]; // only date part

    const [totalResp, recentResp, patientResp] = await Promise.all([
      baseQuery
        .select("id", { count: "exact", head: true })
        .eq("doctor_id", doctorId),
      baseQuery
        .select("id", { count: "exact", head: true })
        .eq("doctor_id", doctorId)
        .gte("appointment_date", thirtyDaysAgo),
      baseQuery.select("patient_id, patient_name").eq("doctor_id", doctorId),
    ]);

    if (totalResp.error) return { data: null, error: totalResp.error };
    if (recentResp.error) return { data: null, error: recentResp.error };

    const patientRows = patientResp.data || [];
    const uniquePatients = new Set();

    patientRows.forEach((row) => {
      if (row.patient_id) uniquePatients.add(row.patient_id);
      else if (row.patient_name)
        uniquePatients.add(row.patient_name.trim().toLowerCase());
    });

    return {
      data: {
        totalAppointments: totalResp.count || 0,
        recentAppointments: recentResp.count || 0,
        totalUniquePatients: uniquePatients.size,
      },
      error: null,
    };
  } catch (error) {
    return { data: null, error };
  }
};

// =================== Appointments ===================

const ACTIVE_APPOINTMENT_STATUSES = ["confirmed", "pending", "in-progress"];

const autoCompleteExpiredAppointments = async (doctorId) => {
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("appointments")
    .update({ status: "completed" })
    .eq("doctor_id", doctorId)
    .in("status", ACTIVE_APPOINTMENT_STATUSES)
    .not("end_at", "is", null)
    .lte("end_at", nowIso);

  if (error) console.error("autoCompleteExpiredAppointments error:", error);
};

const getDoctorAppointments = async (doctorId, options = {}) => {
  await autoCompleteExpiredAppointments(doctorId);

  let query = supabase
    .from("appointments")
    .select("*")
    .eq("doctor_id", doctorId)
    .order("start_at", { ascending: true });

  if (options.date) query = query.eq("appointment_date", options.date);

  const result = await query;
  return { data: result.data || [], error: result.error || null };
};

// =================== Appointment Creation ===================

const resolvePatientDisplayName = async (patientId, providedName) => {
  if (typeof providedName === "string" && providedName.trim().length)
    return providedName.trim();

  if (patientId) {
    const { data, error } = await supabase
      .from("Patient_Profile")
      .select("firstName, lastName")
      .eq("id", patientId)
      .single();

    if (!error && data) {
      const fullName = [data.firstName, data.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();
      if (fullName) return fullName;
    }
  }

  return "Patient";
};

const createDoctorAppointment = async (doctorId, payload) => {
  const {
    patientId = null,
    patientName = null,
    appointmentDate,
    appointmentTime,
    status = "confirmed",
    mode = "in-person",
    durationMinutes = DEFAULT_DURATION_MINUTES,
  } = payload;

  const { startIso, endIso } = computeAppointmentWindow({
    appointmentDate,
    appointmentTime,
    durationMinutes,
  });

  if (!startIso || !endIso)
    return {
      data: null,
      error: { message: "Invalid appointment date or time supplied." },
    };

  // 🩺 FIX STARTS HERE
  let resolvedPatientName = patientName;
  if (!resolvedPatientName) {
    resolvedPatientName = await resolvePatientDisplayName(patientId, patientName);
  }
  // 🩺 FIX ENDS HERE

  const newWindow = { start: startIso, end: endIso };

  const { data: sameDayAppointments, error: sameDayError } = await supabase
    .from("appointments")
    .select("id, start_at, end_at, status")
    .eq("doctor_id", doctorId)
    .eq("appointment_date", appointmentDate)
    .in("status", ACTIVE_APPOINTMENT_STATUSES);

  if (sameDayError) return { data: null, error: sameDayError };

  if (
    Array.isArray(sameDayAppointments) &&
    sameDayAppointments.some((appointment) => {
      if (!appointment.start_at || !appointment.end_at) return false;
      return windowsOverlap(newWindow, {
        start: appointment.start_at,
        end: appointment.end_at,
      });
    })
  ) {
    return {
      data: null,
      error: {
        message: "Selected slot is no longer available. Please choose another time.",
      },
    };
  }

  const insertBody = {
    doctor_id: doctorId,
    patient_id: patientId,
    patient_name: resolvedPatientName || "Patient", // ✅ Always non-null
    appointment_date: appointmentDate,
    appointment_time: appointmentTime,
    start_at: startIso,
    end_at: endIso,
    duration_minutes: durationMinutes,
    status,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("appointments")
    .insert([insertBody])
    .select()
    .single();

  if (error) return { data: null, error };

  if (mode === "video") {
    const meetingLink = generateMeetingLink(data.id);
    const saveResult = await saveMeetingLink(data.id, meetingLink);
    if (!saveResult.error)
      return { data: { ...data, meeting_link: meetingLink }, error: null };
  }

  return { data, error: null };
};


// =================== Appointment Updates ===================

const updateDoctorAppointmentStatus = async (appointmentId, updates) => {
  const allowed = {};

  if (updates.status !== undefined) allowed.status = updates.status;
  if (updates.meeting_link !== undefined)
    allowed.meeting_link = updates.meeting_link;

  if (
    updates.appointment_date ||
    updates.appointment_time ||
    updates.duration_minutes
  ) {
    const computed = computeAppointmentWindow({
      appointmentDate: updates.appointment_date,
      appointmentTime: updates.appointment_time,
      durationMinutes:
        updates.duration_minutes || DEFAULT_DURATION_MINUTES,
    });

    if (computed.startIso && computed.endIso) {
      allowed.start_at = computed.startIso;
      allowed.end_at = computed.endIso;
      allowed.duration_minutes =
        updates.duration_minutes || DEFAULT_DURATION_MINUTES;
    }
  }

  if (Object.keys(allowed).length === 0) return { data: null, error: null };

  const { data, error } = await supabase
    .from("appointments")
    .update(allowed)
    .eq("id", appointmentId)
    .select()
    .single();

  return { data, error };
};

// =================== Patients ===================

const addPatientForDoctor = async (_doctorId, payload) => {
  const registration = await register_patient({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email || null,
    phone_no: payload.phone || null,
    gender: payload.gender || null,
    age: payload.age || null,
  });

  if (registration.error)
    return { data: null, error: registration.error };

  return { data: registration.data, error: null };
};

const buildPatientList = async (doctorId) => {
  const appointmentResult = await getDoctorAppointments(doctorId);
  if (appointmentResult.error)
    return { data: null, error: appointmentResult.error };

  const patientsMap = new Map();
  (appointmentResult.data || []).forEach((row) => {
    const key = row.patient_id || row.patient_name || `apt-${row.id}`;
    const name = row.patient_name || "Unknown Patient";

    const existing = patientsMap.get(key) || {
      id: row.patient_id || null,
      fullName: name,
      firstName: name.split(" ")[0] || name,
      lastName: name.split(" ").slice(1).join(" ") || "",
      lastVisit: null,
      status: row.status || "confirmed",
    };

    if (
      !existing.lastVisit ||
      (row.appointment_date && row.appointment_date > existing.lastVisit)
    ) {
      existing.lastVisit = row.appointment_date;
      existing.status = row.status || existing.status;
    }

    patientsMap.set(key, existing);
  });

  return { data: Array.from(patientsMap.values()), error: null };
};

const getDoctorPatients = (doctorId) => buildPatientList(doctorId);

// =================== Prescriptions / Records ===================

const formatPatientName = (patientLike = {}) => {
  const first = patientLike?.firstName?.trim?.() ?? "";
  const last = patientLike?.lastName?.trim?.() ?? "";
  const full = `${first} ${last}`.trim();
  return full || "Patient";
};

const getDoctorRecords = async (doctorId) => {
  const { data, error } = await supabase
    .from("prescriptions")
    .select(
      `
        id,
        doctor_id,
        patient_id,
        medications,
        notes,
        ai_analysis,
        created_at,
        patient:patient_id (
          id,
          firstName,
          lastName
        )
      `
    )
    .eq("doctor_id", doctorId)
    .order("created_at", { ascending: false });

  if (error) return { data: null, error };

  const records = (data || []).map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: formatPatientName(row.patient),
    medications: Array.isArray(row.medications) ? row.medications : [],
    notes: row.notes || "",
    aiAnalysis: row.ai_analysis || null,
    createdAt: row.created_at,
  }));

  return { data: records, error: null };
};

// =================== Dashboard Summary ===================

const getDoctorDashboardSummary = async (doctorId) => {
  const [profile, analytics, appointments] = await Promise.all([
    getDoctorProfile(doctorId),
    getDoctorAnalytics(doctorId),
    getDoctorAppointments(doctorId),
  ]);

  if (profile.error) return { data: null, error: profile.error };
  if (analytics.error) return { data: null, error: analytics.error };
  if (appointments.error) return { data: null, error: appointments.error };

  const todayKey = new Date().toISOString().split("T")[0];
  const todayAppointments = (appointments.data || [])
    .filter((row) => row.appointment_date === todayKey)
    .slice(0, 6)
    .map((row) => ({
      id: row.id,
      patientName: row.patient_name || "Unknown Patient",
      appointmentTime: row.appointment_time || null,
      status: row.status || "confirmed",
      meetingLink: row.meeting_link || null,
    }));

  return {
    data: {
      profile: profile.data,
      stats: analytics.data,
      todayAppointments,
    },
    error: null,
  };
};

// =================== Other Helpers ===================

const getDoctorConsultations = async (doctorId) => {
  const appointments = await getDoctorAppointments(doctorId);
  if (appointments.error) return appointments;
  const consultations = (appointments.data || []).filter(
    (row) => !!row.meeting_link
  );
  return { data: consultations, error: null };
};

const listDoctorsDirectory = async ({ hospitalId } = {}) => {
  let query = supabase
    .from("Doctor_Profile")
    .select("id, firstName, lastName, email, specs, hospital_id, hospital_name")
    .order("firstName", { ascending: true })
    .order("lastName", { ascending: true });

  if (hospitalId) query = query.eq("hospital_id", hospitalId);

  const { data, error } = await query;
  return { data, error };
};

const savePrescription = async (prescriptionData) => {
  const { data, error } = await supabase
    .from("prescriptions")
    .insert([prescriptionData])
    .select()
    .single();
  return { data, error };
};

const getPrescriptionById = async (prescriptionId) => {
  return supabase
    .from("prescriptions")
    .select(
      `
      *,
      doctor:doctor_id ( id, firstName, lastName ),
      patient:patient_id ( id, firstName, lastName )
    `
    )
    .eq("id", prescriptionId)
    .single();
};

const updatePrescriptionWithAnalysis = async (prescriptionId, analysisData) => {
  const { data, error } = await supabase
    .from("prescriptions")
    .update({ ai_analysis: analysisData })
    .eq("id", prescriptionId)
    .select()
    .single();
  return { data, error };
};

// =================== Exports ===================

//
// ✅ FIXED FUNCTION — FETCH PRESCRIPTIONS BY PATIENT ID
//
const getPrescriptionsByPatientId = async (req, res) => {
  try {
    const { patientId } = req.params;
    if (!patientId) {
      return res.status(400).json({ error: "Patient ID is required" });
    }

    const { data, error } = await supabase
      .from("prescriptions")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("List prescriptions by patient ID error:", error);
      return res.status(500).json({ error: "Could not load prescriptions." });
    }

    const normalized = (data || []).map((row) => ({
      ...row,
      medications: Array.isArray(row.medications) ? row.medications : [],
    }));

    return res.status(200).json(normalized);
  } catch (error) {
    console.error("Get prescriptions by patient ID handler error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export {
  generateMeetingLink,
  saveMeetingLink,
  getDoctorProfile,
  updateDoctorProfile,
  getDoctorAnalytics,
  getDoctorDashboardSummary,
  getDoctorAppointments,
  createDoctorAppointment,
  updateDoctorAppointmentStatus,
  getDoctorPatients,
  getDoctorRecords,
  getDoctorConsultations,
  listDoctorsDirectory,
  addPatientForDoctor,
  savePrescription,
  getPrescriptionById,
  updatePrescriptionWithAnalysis,
  getPrescriptionsByPatientId, // ✅ Added export
};
