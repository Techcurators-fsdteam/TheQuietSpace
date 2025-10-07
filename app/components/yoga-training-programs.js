
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabse";

export default function AdminManagement() {
  const [programs, setPrograms] = useState([]);
  const [formData, setFormData] = useState({
    id: null,
    title: "",
    description: "",
    details: "",
    location: "",
    duration: "",
    certification: "",
    price: "",
    image_url: "",
    course_highlights: "",
    what_you_take_home: "",
    whats_included: "",
    whats_not_included: "",
    cancellation_policy: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    try {
      const { data, error } = await supabase
        .from("training_programs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Error fetching programs:", error);
        setErrorMessage(`Failed to fetch programs: ${error.message || JSON.stringify(error)}`);
        return;
      }
      setPrograms(data || []);
      setErrorMessage("");
    } catch (err) {
      console.error("Unexpected error fetching programs:", err);
      setErrorMessage(`Unexpected error fetching programs: ${err.message || JSON.stringify(err)}`);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file && !["image/jpeg", "image/png", "image/gif"].includes(file.type)) {
      alert("Please upload a valid image file (jpg, jpeg, png, gif).");
      setImageFile(null);
      return;
    }
    setImageFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    // Validate required fields
    if (!formData.title) {
      setErrorMessage("Title is required.");
      return;
    }

    let imagePath = formData.image_url;

    // Handle image upload if a file is selected
    if (imageFile) {
      const fileName = `${Date.now()}_${imageFile.name}`;
      try {
        const { data, error } = await supabase.storage
          .from("training-program-images")
          .upload(fileName, imageFile);
        if (error) {
          console.error("Error uploading image:", error);
          setErrorMessage(`Failed to upload image: ${error.message || JSON.stringify(error)}`);
          return;
        }
        imagePath = `training-program-images/${fileName}`;
      } catch (err) {
        console.error("Unexpected error uploading image:", err);
        setErrorMessage(`Unexpected error uploading image: ${err.message || JSON.stringify(err)}`);
        return;
      }
    }

    const programData = {
      title: formData.title,
      description: formData.description || null,
      details: formData.details || null,
      location: formData.location || null,
      duration: formData.duration || null,
      certification: formData.certification || null,
      price: formData.price ? parseFloat(formData.price) : null,
      image_url: imagePath || null,
      course_highlights: formData.course_highlights || null,
      what_you_take_home: formData.what_you_take_home || null,
      whats_included: formData.whats_included || null,
      whats_not_included: formData.whats_not_included || null,
      cancellation_policy: formData.cancellation_policy || null,
    };

    console.log("Submitting programData:", programData); // Debug: Log data before insert

    try {
      if (isEditing) {
        const { error } = await supabase
          .from("training_programs")
          .update(programData)
          .eq("id", formData.id);
        if (error) {
          console.error("Error updating program:", error);
          setErrorMessage(`Failed to update program: ${error.message || JSON.stringify(error)}`);
          return;
        }
      } else {
        const { error } = await supabase.from("training_programs").insert(programData);
        if (error) {
          console.error("Error adding program:", error);
          setErrorMessage(`Failed to add program: ${error.message || JSON.stringify(error)}`);
          return;
        }
      }
      resetForm();
      fetchPrograms();
    } catch (err) {
      console.error("Unexpected error saving program:", err);
      setErrorMessage(`Unexpected error saving program: ${err.message || JSON.stringify(err)}`);
    }
  };

  const handleEdit = (program) => {
    setFormData({
      ...program,
      price: program.price ? program.price.toString() : "",
      course_highlights: program.course_highlights || "",
      what_you_take_home: program.what_you_take_home || "",
      whats_included: program.whats_included || "",
      whats_not_included: program.whats_not_included || "",
      cancellation_policy: program.cancellation_policy || "",
    });
    setIsEditing(true);
    setImageFile(null);
    setErrorMessage("");
  };

  const handleDelete = async (id, image_url) => {
    if (confirm("Are you sure you want to delete this program?")) {
      try {
        if (image_url) {
          const fileName = image_url.split("/").pop();
          const { error: storageError } = await supabase.storage
            .from("training-program-images")
            .remove([fileName]);
          if (storageError) {
            console.error("Error deleting image:", storageError);
            setErrorMessage(`Failed to delete image: ${storageError.message || JSON.stringify(storageError)}`);
          }
        }
        const { error } = await supabase.from("training_programs").delete().eq("id", id);
        if (error) {
          console.error("Error deleting program:", error);
          setErrorMessage(`Failed to delete program: ${error.message || JSON.stringify(error)}`);
          return;
        }
        fetchPrograms();
      } catch (err) {
        console.error("Unexpected error deleting program:", err);
        setErrorMessage(`Unexpected error deleting program: ${err.message || JSON.stringify(err)}`);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      id: null,
      title: "",
      description: "",
      details: "",
      location: "",
      duration: "",
      certification: "",
      price: "",
      image_url: "",
      course_highlights: "",
      what_you_take_home: "",
      whats_included: "",
      whats_not_included: "",
      cancellation_policy: "",
    });
    setImageFile(null);
    setIsEditing(false);
    setErrorMessage("");
  };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Manage Training Programs</h2>
      {errorMessage && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">{errorMessage}</div>
      )}

      {/* Form for Create/Update */}
      <form onSubmit={handleSubmit} className="space-y-4 mb-8">
        <div>
          <label className="block text-gray-700 font-medium mb-1">Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Enter program title"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            required
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter program description"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Details</label>
          <textarea
            name="details"
            value={formData.details}
            onChange={handleInputChange}
            placeholder="Enter details (e.g., daily schedule, one item per line)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Location</label>
          <input
            type="text"
            name="location"
            value={formData.location}
            onChange={handleInputChange}
            placeholder="Enter location"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Duration</label>
          <input
            type="text"
            name="duration"
            value={formData.duration}
            onChange={handleInputChange}
            placeholder="Enter duration"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Certification</label>
          <input
            type="text"
            name="certification"
            value={formData.certification}
            onChange={handleInputChange}
            placeholder="Enter certification"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Price</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleInputChange}
            placeholder="Enter price"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            step="0.01"
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Course Highlights</label>
          <textarea
            name="course_highlights"
            value={formData.course_highlights}
            onChange={handleInputChange}
            placeholder="Enter course highlights (one per line)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">What You wll Take Home</label>
          <textarea
            name="what_you_take_home"
            value={formData.what_you_take_home}
            onChange={handleInputChange}
            placeholder="Enter what you'll take home (one per line)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">What is Included</label>
          <textarea
            name="whats_included"
            value={formData.whats_included}
            onChange={handleInputChange}
            placeholder="Enter what's included (one per line)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">What is Not Included</label>
          <textarea
            name="whats_not_included"
            value={formData.whats_not_included}
            onChange={handleInputChange}
            placeholder="Enter what's not included (one per line)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={4}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Cancellation Policy</label>
          <textarea
            name="cancellation_policy"
            value={formData.cancellation_policy}
            onChange={handleInputChange}
            placeholder="Enter cancellation policy (paragraphs or lists)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            rows={6}
          />
        </div>
        <div>
          <label className="block text-gray-700 font-medium mb-1">Program Image</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif"
            onChange={handleImageChange}
            className="w-full p-3 border border-gray-300 rounded-lg"
          />
          {formData.image_url && (
            <img
              src={`${supabaseUrl}/storage/v1/object/public/${formData.image_url}`}
              alt="Preview"
              className="w-32 h-32 object-cover rounded-lg mt-2"
              onError={(e) => (e.target.src = "/placeholder.png")}
            />
          )}
        </div>
        <div className="flex space-x-2">
          <button
            type="submit"
            className="w-full bg-blue-600 text-white p-3 rounded-lg font-semibold hover:bg-blue-700 transition-all"
          >
            {isEditing ? "Update Program" : "Add Program"}
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              className="w-full bg-gray-500 text-white p-3 rounded-lg font-semibold hover:bg-gray-600 transition-all"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* List for Read/Delete */}
      <div className="space-y-4">
        {programs.length === 0 && (
          <p className="text-gray-600">No programs found.</p>
        )}
        {programs.map((program) => (
          <div
            key={program.id}
            className="border border-gray-200 p-4 rounded-lg flex justify-between items-center"
          >
            <div className="flex items-center space-x-4">
              {program.image_url && (
                <img
                  src={`${supabaseUrl}/storage/v1/object/public/${program.image_url}`}
                  alt={program.title}
                  className="w-16 h-16 object-cover rounded-lg"
                  onError={(e) => (e.target.src = "/placeholder.png")}
                />
              )}
              <div>
                <h3 className="font-bold text-gray-900">{program.title}</h3>
                <p className="text-gray-600">{program.location} - ₹{program.price || "N/A"}</p>
              </div>
            </div>
            <div className="space-x-2">
              <button
                onClick={() => handleEdit(program)}
                className="bg-yellow-500 text-white p-2 rounded-lg hover:bg-yellow-600 transition-all"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(program.id, program.image_url)}
                className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
