"use client";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { apiRoute } from "@/config/env";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useProfile } from "@/app/context/ProfileContext";
import {
  Activity,
  Baby,
  Calendar,
  Edit,
  FileText,
  Heart,
  Mail,
  Phone,
  Plus,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

type FamilyMember = {
  id: number;
  name: string;
  relation: string;
  age: number;
  gender: string;
  bloodGroup: string;
  phone: string;
  email: string;
  medicalHistory: string[];
  allergies: string[];
  emergencyContact: boolean;
  lastCheckup: string;
  upcomingAppointments: number;
  avatar: string;
};

export default function FamilyMembersPage() {
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({
    name: "",
    relation: "",
    age: "",
    gender: "",
    bloodGroup: "",
    phone: "",
    email: "",
    medicalHistory: "",
    allergies: "",
    emergencyContact: false,
  });
  const { toast } = useToast();
  const { profileData } = useProfile();

  const getRelationIcon = (relation: string) => {
    switch (relation.toLowerCase()) {
      case "spouse":
        return <Heart className="w-4 h-4" />;
      case "son":
      case "daughter":
        return <Baby className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRelationColor = (relation: string) => {
    switch (relation.toLowerCase()) {
      case "spouse":
        return "bg-pink-100 text-pink-800";
      case "father":
      case "mother":
        return "bg-blue-100 text-blue-800";
      case "son":
      case "daughter":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const relations = [
    "Spouse",
    "Father",
    "Mother",
    "Son",
    "Daughter",
    "Brother",
    "Sister",
    "Grandfather",
    "Grandmother",
    "Other",
  ];

  const fetchFamilyMembers = async () => {
    const userId = profileData.id;
    if (!userId) return;

    try {
      const response = await axios.post(
        apiRoute("/patient/family/fetch_members"),
        {
          user_id: userId,
        }
      );

      if (response.data && !response.data.error) {
        const members = response.data.map((member: any) => ({
          id: member.id,
          name: member.name,
          relation: member.relation || member.relationship,
          age: member.age,
          gender: member.gender,
          bloodGroup: member.bloodGroup,
          phone: member.phoneNo,
          email: member.email,
          medicalHistory: member.notes ? [member.notes] : [],
          allergies: member.allergies || [],
          emergencyContact: member.emergencyContact || false,
          avatar: member.name
            .split(" ")
            .map((n: string) => n[0])
            .join(""),
          lastCheckup: new Date().toISOString().split("T")[0],
          upcomingAppointments: 0,
        }));
        setFamilyMembers(members);
      } else {
        throw new Error(response.data.error?.message || "Failed to fetch members");
      }
    } catch (error) {
      console.error("Failed to fetch family members:", error);
      toast({
        title: "Error",
        description: "Failed to fetch family members.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (profileData.id) {
      fetchFamilyMembers();
    }
  }, [profileData.id]);

  const handleInputChange = (field: string, value: string | boolean) => {
    setNewMember((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddMember = async () => {
    const userId = profileData.id;
    if (!userId) {
      toast({
        title: "Error",
        description: "You must be logged in to add a family member.",
        variant: "destructive",
      });
      return;
    }

    if (
      !newMember.name ||
      !newMember.relation ||
      !newMember.age ||
      !newMember.gender
    ) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        user_id: userId,
        name: newMember.name,
        relation: newMember.relation,
        age: parseInt(newMember.age, 10),
        gender: newMember.gender,
        bloodGroup: newMember.bloodGroup.toUpperCase(),
        phoneNo: newMember.phone,
        email: newMember.email,
        medicalHistory: newMember.medicalHistory,
        allergies: {
          allergies: newMember.allergies
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
        emergencyContact: newMember.emergencyContact,
      };

      const response = await axios.post(
        apiRoute("/patient/family/add_member"),
        payload
      );

      if (response.data && !response.data.error) {
        const newMemberData = {
          ...newMember,
          id: response.data.id,
          age: parseInt(newMember.age, 10),
          bloodGroup: newMember.bloodGroup.toUpperCase(),
          phone: newMember.phone,
          email: newMember.email,
          medicalHistory: newMember.medicalHistory ? [newMember.medicalHistory] : [],
          allergies: newMember.allergies.split(",").map((s) => s.trim()).filter(Boolean),
          emergencyContact: newMember.emergencyContact,
          avatar: newMember.name.split(" ").map((n: string) => n[0]).join(""),
          lastCheckup: new Date().toISOString().split("T")[0],
          upcomingAppointments: 0,
        };
        
        setFamilyMembers(prev => [...prev, newMemberData]);
        
        toast({
          title: "Family Member Added!",
          description: "New family member has been successfully added.",
        });
        
        setShowAddModal(false);
        setNewMember({
          name: "",
          relation: "",
          age: "",
          gender: "",
          bloodGroup: "",
          phone: "",
          email: "",
          medicalHistory: "",
          allergies: "",
          emergencyContact: false,
        });
      } else {
        throw new Error(response.data.error?.message || "Failed to add member");
      }
    } catch (error) {
      console.error("Failed to add family member:", error);
      toast({
        title: "Error",
        description: "Failed to add family member. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteMember = async (email: string) => {
    const userId = profileData.id;
    if (!userId) {
      toast({
        title: "Error",
        description: "You must be logged in to delete a family member.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await axios.post(
        apiRoute("/patient/family/delete_family_member"),
        {
          user_id: userId,
          email: email,
        }
      );

      if (response.data.message) {
        toast({
          title: "Family Member Deleted!",
          description: "The family member has been successfully deleted.",
        });
        fetchFamilyMembers();
      } else {
        throw new Error(
          response.data.error?.message || "Failed to delete member"
        );
      }
    } catch (error) {
      console.error("Failed to delete family member:", error);
      toast({
        title: "Error",
        description: "Failed to delete family member. Please try again.",
        variant: "destructive",
      });
    }
  };


  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Family Members</h1>
          <p className="text-gray-600 mt-1">Manage your family's health records and appointments</p>
        </div>
        <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
          <DialogTrigger asChild>
            <Button className="healthcare-gradient">
              <Plus className="w-4 h-4 mr-2" />
              Add Family Member
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Family Member</DialogTitle>
              <DialogDescription>
                Add a new family member to manage their health records
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" placeholder="Enter full name" value={newMember.name} onChange={(e) => handleInputChange("name", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="relation">Relation</Label>
                  <Select value={newMember.relation} onValueChange={(value) => handleInputChange("relation", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select relation" />
                    </SelectTrigger>
                    <SelectContent>
                      {relations.map((relation) => (
                        <SelectItem key={relation} value={relation.toLowerCase()}>
                          {relation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input id="age" type="number" placeholder="Age" value={newMember.age} onChange={(e) => handleInputChange("age", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={newMember.gender} onValueChange={(value) => handleInputChange("gender", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="bloodGroup">Blood Group</Label>
                  <Select value={newMember.bloodGroup} onValueChange={(value) => handleInputChange("bloodGroup", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a+">A+</SelectItem>
                      <SelectItem value="a-">A-</SelectItem>
                      <SelectItem value="b+">B+</SelectItem>
                      <SelectItem value="b-">B-</SelectItem>
                      <SelectItem value="ab+">AB+</SelectItem>
                      <SelectItem value="ab-">AB-</SelectItem>
                      <SelectItem value="o+">O+</SelectItem>
                      <SelectItem value="o-">O-</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" placeholder="+91 98765 43210" value={newMember.phone} onChange={(e) => handleInputChange("phone", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input id="email" type="email" placeholder="email@example.com" value={newMember.email} onChange={(e) => handleInputChange("email", e.target.value)} />
                </div>
              </div>
              
              <div>
                <Label htmlFor="medicalHistory">Medical History</Label>
                <Textarea 
                  id="medicalHistory" 
                  placeholder="List any known medical conditions, surgeries, or ongoing treatments"
                  rows={3}
                  value={newMember.medicalHistory}
                  onChange={(e) => handleInputChange("medicalHistory", e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="allergies">Allergies</Label>
                <Input id="allergies" placeholder="List any known allergies (comma separated)" value={newMember.allergies} onChange={(e) => handleInputChange("allergies", e.target.value)} />
              </div>
              
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="emergencyContact" className="rounded" checked={newMember.emergencyContact} onChange={(e) => handleInputChange("emergencyContact", e.target.checked)} />
                <Label htmlFor="emergencyContact">Set as emergency contact</Label>
              </div>
              
              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddMember} className="healthcare-gradient">
                  Add Member
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-6"
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Members</p>
                <p className="text-2xl font-bold text-gray-900">{familyMembers.length}</p>
              </div>
              <Users className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Emergency Contacts</p>
                <p className="text-2xl font-bold text-gray-900">
                  {familyMembers.filter(m => m.emergencyContact).length}
                </p>
              </div>
              <Phone className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Upcoming Appointments</p>
                <p className="text-2xl font-bold text-gray-900">
                  {familyMembers.reduce((sum, m) => sum + m.upcomingAppointments, 0)}
                </p>
              </div>
              <Calendar className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Conditions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {familyMembers.reduce((sum, m) => sum + m.medicalHistory.length, 0)}
                </p>
              </div>
              <Activity className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Family Members Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {familyMembers.map((member, index) => (
          <motion.div key={member.id} variants={itemVariants}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {member.avatar}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                      <div className="flex items-center space-x-2">
                        <Badge className={getRelationColor(member.relation)}>
                          {getRelationIcon(member.relation)}
                          <span className="ml-1">{member.relation}</span>
                        </Badge>
                        {member.emergencyContact && (
                          <Badge variant="outline" className="text-red-600 border-red-200">
                            Emergency
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <Button size="sm" variant="outline">
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => handleDeleteMember(member.email)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Age:</span>
                    <span className="ml-2 font-medium">{member.age} years</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Blood:</span>
                    <span className="ml-2 font-medium">{member.bloodGroup}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Gender:</span>
                    <span className="ml-2 font-medium">{member.gender}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Last Checkup:</span>
                    <span className="ml-2 font-medium">{member.lastCheckup}</span>
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-600 mb-2">Contact:</div>
                  <div className="space-y-1">
                    <div className="flex items-center text-sm">
                      <Phone className="w-3 h-3 mr-2 text-gray-400" />
                      {member.phone}
                    </div>
                    {member.email && (
                      <div className="flex items-center text-sm">
                        <Mail className="w-3 h-3 mr-2 text-gray-400" />
                        {member.email}
                      </div>
                    )}
                  </div>
                </div>
                
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="link" className="p-0 h-auto text-sm">
                      Medical History
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {member.medicalHistory.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {member.medicalHistory.map((condition, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {condition}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 mt-2">No medical history available.</p>
                    )}
                  </CollapsibleContent>
                </Collapsible>

                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="link" className="p-0 h-auto text-sm">
                      Allergies
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {member.allergies.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {member.allergies.map((allergy, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs text-red-600 border-red-200">
                            {allergy}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 mt-2">No allergies reported.</p>
                    )}
                  </CollapsibleContent>
                </Collapsible>
                
                <div className="flex space-x-2 pt-2">
                  <Button size="sm" variant="outline" className="flex-1">
                    <Calendar className="w-3 h-3 mr-1" />
                    Appointments ({member.upcomingAppointments})
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1">
                    <FileText className="w-3 h-3 mr-1" />
                    Records
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}