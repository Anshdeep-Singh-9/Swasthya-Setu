import supabase from "../main_server.js";

// Function to add a patient profile during initial signup
const add_patient_profile= async (uid, firstName, lastName, email, gender, phone_no, age) => {
    const {error: insertError} = await supabase
        .from("Patient_Profile")
        .insert([
            {
                id: uid,
                firstName,
                lastName,
                email,
                gender,
                phone_no,
                age
            }
        ]);

    if(insertError){
        console.log("Profile Insert error: ", insertError);
        return "Error creating patient profile!";
    }
    else{
        console.log("Profile created successfully!");
    }

    return "Patient Profile created Successfully";
}

// Function to fetch a patient profile by user ID
const get_patient_profile = async (uid) => {
    const { data, error } = await supabase
        .from('Patient_Profile')
        .select('*')
        .eq('id', uid)
        .single(); // Use .single() to get a single row

    if (error) {
        console.error("Profile Fetch error: ", error);
        return { data: null, error };
    }

    return { data, error: null };
}

// Function to update an existing patient profile
const update_patient_profile = async (uid, updatedData) => {
    const { data, error } = await supabase
        .from('Patient_Profile')
        .update(updatedData)
        .eq('id', uid);

    if (error) {
        console.error("Profile Update error: ", error);
        return { data: null, error };
    }

    return { data, error: null };
}

// Export all three functions for use in the controller
export { add_patient_profile, get_patient_profile, update_patient_profile };