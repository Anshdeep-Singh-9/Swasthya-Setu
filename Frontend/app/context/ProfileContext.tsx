// frontend/app/context/ProfileContext.tsx

"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from "@/hooks/use-toast";
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'; // This is needed here if you want to perform actions with the client within the context.

interface User {
    id: string;
    email: string;
}

interface ProfileData {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dob: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    profilePic: string;
}

interface ProfileContextType {
    profileData: ProfileData;
    updateProfileData: (updates: Partial<ProfileData>) => void;
    saveProfile: () => Promise<void>;
    resetProfileData: () => void; // New function to reset changes
    isDirty: boolean;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

const initialProfileData: ProfileData = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dob: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    profilePic: "",
};

export const ProfileProvider = ({ children, user }: { children: ReactNode, user: User | null }) => {
    const [profileData, setProfileData] = useState<ProfileData>(initialProfileData);
    const [lastSavedData, setLastSavedData] = useState<ProfileData>(initialProfileData); // New state to hold last saved data
    const [isDirty, setIsDirty] = useState(false);
    const { toast } = useToast();
    const supabase = createClientComponentClient();

    useEffect(() => {
        const fetchProfile = async () => {
            if (user && user.id) {
                try {
                    const response = await fetch("http://localhost:5000/api/patient/get_profile", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ uid: user.id }),
                    });

                    if (response.ok) {
                        const data = await response.json();
                        const fetchedData = {
                            firstName: data.firstName || "",
                            lastName: data.lastName || "",
                            email: data.email || "",
                            phone: data.phone_no || "", // Corrected to use phone_no from the backend
                            dob: data.dob || "",
                            address: data.address || "",
                            city: data.city || "",
                            state: data.state || "",
                            pincode: data.pincode || "",
                            profilePic: data.profilePic || "",
                        };
                        setProfileData(fetchedData);
                        setLastSavedData(fetchedData); // Save the fetched data as the initial "last saved" state
                    } else {
                        console.error("Failed to fetch profile:", await response.json());
                    }
                } catch (error) {
                    console.error("Error fetching profile:", error);
                }
            }
        };
        fetchProfile();
    }, [user]);

    const updateProfileData = (updates: Partial<ProfileData>) => {
        setProfileData(prev => ({ ...prev, ...updates }));
        if (!isDirty) {
            setIsDirty(true);
        }
    };

    const saveProfile = async () => {
        if (!user || !user.id) {
            toast({ title: "Authentication Error", description: "You must be logged in to save your profile.", variant: "destructive" });
            return;
        }
        try {
            const response = await fetch("http://localhost:5000/api/patient/update_profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    uid: user.id,
                    updatedData: {
                        firstName: profileData.firstName,
                        lastName: profileData.lastName,
                        email: profileData.email,
                        phone_no: profileData.phone,
                        age: profileData.age,
                        gender: profileData.gender,
                        dob: profileData.dob,
                        address: profileData.address,
                        city: profileData.city,
                        state: profileData.state,
                        pincode: profileData.pincode,
                        profilePic: profileData.profilePic,
                    }
                }),
            });
            if (response.ok) {
                setIsDirty(false);
                setLastSavedData(profileData); // Update last saved data on successful save
                toast({ title: "Profile Saved!", description: "Your information has been successfully updated." });
            } else {
                const errorData = await response.json();
                console.error("Error saving profile:", errorData);
                toast({ title: "Save Failed!", description: errorData.error || "There was an error updating your profile.", variant: "destructive" });
            }
        } catch (error) {
            console.error("Network error saving profile:", error);
            toast({ title: "Save Failed!", description: "A network error occurred.", variant: "destructive" });
        }
    };

    // New function to reset the profile data to the last saved state
    const resetProfileData = () => {
        setProfileData(lastSavedData);
        setIsDirty(false);
        toast({ title: "Changes Canceled", description: "Your changes have been discarded." });
    };

    const value = { profileData, updateProfileData, saveProfile, resetProfileData, isDirty };

    return (
        <ProfileContext.Provider value={value}>
            {children}
        </ProfileContext.Provider>
    );
};

export const useProfile = () => {
    const context = useContext(ProfileContext);
    if (context === undefined) {
        throw new Error('useProfile must be used within a ProfileProvider');
    }
    return context;
};