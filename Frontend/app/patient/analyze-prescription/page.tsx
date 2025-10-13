"use client";

import React, { useState } from "react";
import { FileText, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AnalyzePrescriptionPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAnalyze = () => {
    if (!selectedFile) return;

    // Mock output for now
    setAnalysisResult({
      disease: "Common Cold",
      medicines: [
        { name: "Paracetamol", dosage: "500mg", timing: "Twice a day" },
        { name: "Vitamin C", dosage: "1000mg", timing: "Once a day" }
      ],
      instructions: [
        "Drink plenty of water",
        "Take rest",
        "Avoid cold drinks and spicy food"
      ]
    });
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Analyze Prescription</h1>

   {/* File Upload */}
<div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center space-y-4">
  <UploadCloud className="w-12 h-12 text-gray-400 mx-auto" />
  <p className="text-lg font-medium text-gray-900">{selectedFile ? selectedFile.name : "Drop prescription here or click to upload"}</p>
  <p className="text-gray-600">Supports PDF, JPG, PNG files up to 10MB</p>
  
  {/* Choose File Button */}
  <Input type="file" onChange={handleFileChange} className="hidden" id="file-upload" />
  <Label
    htmlFor="file-upload"
    className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 mx-auto"
  >
    Choose File
  </Label>

  {/* Add spacing before Analyze button */}
  <div className="mt-4">
    <Button onClick={handleAnalyze} disabled={!selectedFile}>
      Analyze Prescription
    </Button>
  </div>
</div>


      {/* Analysis Output */}
      {analysisResult && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h2 className="text-xl font-semibold flex items-center gap-2"><FileText className="w-5 h-5"/>Disease Diagnosed</h2>
            <p className="text-gray-700 mt-1">{analysisResult.disease}</p>
          </div>

          <div className="p-4 bg-green-50 rounded-lg space-y-2">
            <h2 className="text-xl font-semibold flex items-center gap-2"><FileText className="w-5 h-5"/>Medicines Prescribed</h2>
            <ul className="list-disc list-inside text-gray-700">
              {analysisResult.medicines.map((med: any, idx: number) => (
                <li key={idx}>
                  <strong>{med.name}</strong> - {med.dosage} ({med.timing})
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 bg-yellow-50 rounded-lg space-y-2">
            <h2 className="text-xl font-semibold flex items-center gap-2"><FileText className="w-5 h-5"/>Instructions & Things to Follow</h2>
            <ul className="list-disc list-inside text-gray-700">
              {analysisResult.instructions.map((inst: string, idx: number) => (
                <li key={idx}>{inst}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
