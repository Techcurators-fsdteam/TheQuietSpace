'use client';
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Search,
  Pencil,
  Trash2,
  Plus,
  X,
  Calendar as CalendarIcon,
  Image as ImageIcon,
  GripVertical,
  Star
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const WorkshopComponent = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    event_date: "",
    image_url: "",
    location: "",
    duration: "",
    type: "",
    highlights: "",
    included: "",
    not_included: "",
    why_choose: "",
    cancellation_policy: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [selectedTeachers, setSelectedTeachers] = useState([]);
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
  const [popularWorkshops, setPopularWorkshops] = useState(new Set());
  const [faqCategories, setFaqCategories] = useState([{ category: "", faqs: [{ question: "", answer: "" }] }]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      // Load popular workshops from localStorage
      const savedPopular = JSON.parse(localStorage.getItem('popularWorkshops') || '[]');
      setPopularWorkshops(new Set(savedPopular));
      
      // Fetch workshops
      const { data: workshopData, error: workshopError } = await supabase
        .from("workshops")
        .select("*")
        .order("created_at", { ascending: false });
      if (workshopError) {
        setError(workshopError.message);
      } else {
        setWorkshops(workshopData);
      }

      const { data: teacherData, error: teacherError } = await supabase
        .from("teachers")
        .select("id, name, title, description, focus_areas, image_url")
        .order("name", { ascending: true });
      if (teacherError) setError(teacherError.message);
      else setAvailableTeachers(teacherData);

      setLoading(false);
    };
    fetchData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    if (file) setFormData((prev) => ({ ...prev, image_url: URL.createObjectURL(file) }));
  };

  const handleTeacherChange = (e) => {
    const selectedIds = Array.from(e.target.selectedOptions, (option) => Number(option.value));
    setSelectedTeachers(selectedIds);
  };

  const handleFaqCategoryChange = (e, catIndex) => {
    const newCategories = [...faqCategories];
    newCategories[catIndex].category = e.target.value;
    setFaqCategories(newCategories);
  };

  const handleFaqChange = (e, catIndex, faqIndex, field) => {
    const newCategories = [...faqCategories];
    newCategories[catIndex].faqs[faqIndex][field] = e.target.value;
    setFaqCategories(newCategories);
  };

  const addFaqCategory = () => {
    setFaqCategories([...faqCategories, { category: "", faqs: [{ question: "", answer: "" }] }]);
  };

  const removeFaqCategory = (catIndex) => {
    if (faqCategories.length > 1) {
      setFaqCategories(faqCategories.filter((_, i) => i !== catIndex));
    }
  };

  const addFaqToCategory = (catIndex) => {
    const newCategories = [...faqCategories];
    newCategories[catIndex].faqs.push({ question: "", answer: "" });
    setFaqCategories(newCategories);
  };

  const removeFaqFromCategory = (catIndex, faqIndex) => {
    const newCategories = [...faqCategories];
    if (newCategories[catIndex].faqs.length > 1) {
      newCategories[catIndex].faqs = newCategories[catIndex].faqs.filter((_, i) => i !== faqIndex);
      setFaqCategories(newCategories);
    }
  };

  const uploadImage = async () => {
    if (!imageFile) return formData.image_url;
    
    const fileExt = imageFile.name.split('.').pop().toLowerCase();
    console.log('File extension:', fileExt);
    
    if (!['jpg', 'jpeg', 'png', 'gif'].includes(fileExt)) {
      throw new Error('Image must be JPG, JPEG, PNG, or GIF.');
    }
    
    const fileName = `workshop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
    console.log('Uploading file:', fileName);
    
    const { error } = await supabase.storage.from("workshops-images").upload(fileName, imageFile);
    if (error) {
      console.error('Upload error:', error);
      throw error;
    }
    
    const { data } = supabase.storage.from("workshops-images").getPublicUrl(fileName);
    console.log('Public URL:', data.publicUrl);
    return data.publicUrl;
  };

  const validateForm = () => {
    if (!formData.name.trim()) return 'Name is required.';
    if (!formData.event_date) return 'Event date is required.';
    if (!formData.location.trim()) return 'Location is required.';
    if (new Date(formData.event_date) < new Date()) return 'Event date cannot be in the past.';
    if (selectedTeachers.length === 0) return 'At least one teacher must be selected.';
    
    for (const cat of faqCategories) {
      if (!cat.category.trim()) return 'FAQ category name is required.';
      for (const faq of cat.faqs) {
        if (!faq.question.trim()) return 'FAQ question is required.';
        if (!faq.answer.trim()) return 'FAQ answer is required.';
      }
    }
    
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    let imageUrl = formData.image_url;
    if (imageFile) {
      try {
        imageUrl = await uploadImage();
      } catch (err) {
        setError(err.message);
        return;
      }
    }

    const teachersData = selectedTeachers.map((teacherId) => {
      const teacher = availableTeachers.find((t) => t.id === teacherId);
      return {
        id: teacher.id,
        name: teacher.name,
        title: teacher.title,
        description: teacher.description,
        focus_areas: teacher.focus_areas,
        image_url: teacher.image_url
      };
    });

    const highlightsArray = formData.highlights
      .split('/')
      .map((item) => item.trim())
      .filter((item) => item);

    const faqsStructured = faqCategories
      .filter((cat) => cat.category.trim())
      .map((cat) => ({
        category: cat.category,
        faqs: cat.faqs.filter((faq) => faq.question.trim() && faq.answer.trim())
      }))
      .filter((cat) => cat.faqs.length > 0);

    try {
      if (editingWorkshop) {
        const { error } = await supabase
          .from("workshops")
          .update({
            ...formData,
            image_url: imageUrl,
            teachers: teachersData,
            highlights: highlightsArray,
            faqs: faqsStructured,
            updated_at: new Date().toISOString()
          })
          .eq("id", editingWorkshop.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("workshops")
          .insert({
            ...formData,
            image_url: imageUrl,
            teachers: teachersData,
            highlights: highlightsArray,
            faqs: faqsStructured
          });
        if (error) throw error;
      }

      setShowModal(false);
      setEditingWorkshop(null);
      setFormData({
        name: "", description: "", event_date: "", image_url: "", location: "",
        duration: "", type: "", highlights: "", included: "", not_included: "",
        why_choose: "", cancellation_policy: ""
      });
      setFaqCategories([{ category: "", faqs: [{ question: "", answer: "" }] }]);
      setImageFile(null);
      setSelectedTeachers([]);
      setError(null);
      const { data } = await supabase.from("workshops").select("*").order("created_at", { ascending: false });
      setWorkshops(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (workshop) => {
    setEditingWorkshop(workshop);
    setFormData({
      name: workshop.name || "",
      description: workshop.description || "",
      event_date: workshop.event_date ? new Date(workshop.event_date).toISOString().slice(0, 16) : "",
      image_url: workshop.image_url || "",
      location: workshop.location || "",
      duration: workshop.duration || "",
      type: workshop.type || "",
      highlights: workshop.highlights ? workshop.highlights.join(' / ') : "",
      included: workshop.included || "",
      not_included: workshop.not_included || "",
      why_choose: workshop.why_choose || "",
      cancellation_policy: workshop.cancellation_policy || ""
    });
    setFaqCategories(
      workshop.faqs && workshop.faqs.length > 0
        ? workshop.faqs.map((cat) => ({
            category: cat.category,
            faqs: cat.faqs || [{ question: "", answer: "" }]
          }))
        : [{ category: "", faqs: [{ question: "", answer: "" }] }]
    );
    setSelectedTeachers(workshop.teachers ? workshop.teachers.map((t) => t.id) : []);
    setImageFile(null);
    setError(null);
    setShowModal(true);
  };

  const handleDragStart = (e, index) => {
    setDraggedItem(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = async (e, dropIndex) => {
    e.preventDefault();
    
    if (draggedItem === null || draggedItem === dropIndex) {
      setDraggedItem(null);
      setDragOverIndex(null);
      return;
    }

    const updatedWorkshops = [...workshops];
    const draggedWorkshop = updatedWorkshops[draggedItem];
    
    // Remove the dragged item
    updatedWorkshops.splice(draggedItem, 1);
    
    // Insert at new position
    updatedWorkshops.splice(dropIndex, 0, draggedWorkshop);
    
    // Update local state immediately for responsive UI
    setWorkshops(updatedWorkshops);
    setIsReordering(true);
    
    try {
      // Update the created_at timestamps to reflect the new order
      const now = new Date();
      const updates = updatedWorkshops.map((workshop, index) => {
        // Set timestamps in reverse order (newest first maintains the display order)
        const timestamp = new Date(now.getTime() - (index * 1000)).toISOString();
        return supabase
          .from('workshops')
          .update({ created_at: timestamp })
          .eq('id', workshop.id);
      });
      
      await Promise.all(updates);
      
      // Refresh data to ensure consistency
      const { data } = await supabase
        .from("workshops")
        .select("*")
        .order("created_at", { ascending: false });
      setWorkshops(data);
      
    } catch (err) {
      setError('Failed to update workshop order: ' + err.message);
      // Revert local state on error
      const { data } = await supabase
        .from("workshops")
        .select("*")
        .order("created_at", { ascending: false });
      setWorkshops(data);
    } finally {
      setIsReordering(false);
    }
    
    setDraggedItem(null);
    setDragOverIndex(null);
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this workshop?")) return;
    try {
      const { error } = await supabase.from("workshops").delete().eq("id", id);
      if (error) throw error;
      const { data } = await supabase.from("workshops").select("*").order("created_at", { ascending: false });
      setWorkshops(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTogglePopular = (id) => {
    console.log('Toggle popular clicked for workshop ID:', id);
    
    const newPopularWorkshops = new Set(popularWorkshops);
    
    if (newPopularWorkshops.has(id)) {
      newPopularWorkshops.delete(id);
      console.log('Removed from popular');
    } else {
      newPopularWorkshops.add(id);
      console.log('Added to popular');
    }
    
    setPopularWorkshops(newPopularWorkshops);
    
    // Save to localStorage
    const popularArray = Array.from(newPopularWorkshops);
    localStorage.setItem('popularWorkshops', JSON.stringify(popularArray));
    console.log('Updated popular workshops:', popularArray);
    
    // Trigger custom event to notify frontend
    window.dispatchEvent(new CustomEvent('popularWorkshopsUpdated', {
      detail: { popularWorkshops: popularArray }
    }));
  };

  const refreshWorkshops = async () => {
    try {
      const { data: workshopData, error } = await supabase
        .from("workshops")
        .select("*")
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setWorkshops(workshopData);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredWorkshops = workshops.filter((w) =>
    w.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center text-gray-600 text-lg font-semibold animate-pulse">Loading workshops...</div>
    </div>
  );
  if (error && !showModal) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center text-red-500 text-lg font-semibold bg-red-50 p-4 rounded-lg">{error}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-teal-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Table Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
          <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-white">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-extrabold text-gray-900">Workshops</h1>
                {isReordering && (
                  <div className="flex items-center gap-2 text-indigo-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                    <span className="text-sm font-medium">Reordering...</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm transition-all duration-200"
                  />
                </div>
                <button
                  onClick={() => {
                    setShowModal(true);
                    setEditingWorkshop(null);
                    setFormData({
                      name: "", description: "", event_date: "", image_url: "", location: "",
                      duration: "", type: "", highlights: "", included: "", not_included: "",
                      why_choose: "", cancellation_policy: ""
                    });
                    setFaqCategories([{ category: "", faqs: [{ question: "", answer: "" }] }]);
                    setSelectedTeachers([]);
                    setImageFile(null);
                    setError(null);
                  }}
                  className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg hover:from-indigo-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all duration-200 flex items-center justify-center shadow-md"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add Workshop
                </button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                  <th className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-4 h-4" />
                      Name (Drag to reorder)
                    </div>
                  </th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Teachers</th>
                  <th className="px-6 py-4">Image</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm text-gray-700 divide-y divide-gray-100">
                {filteredWorkshops.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500 font-medium">
                      No workshops found
                    </td>
                  </tr>
                ) : (
                  filteredWorkshops.map((workshop, index) => (
                    <tr 
                      key={workshop.id} 
                      className={`hover:bg-indigo-50 hover:shadow-md transition-all duration-200 ${
                        dragOverIndex === index ? 'bg-indigo-100 border-l-4 border-indigo-500' : ''
                      }`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, index)}
                    >
                      <td className="px-6 py-4 font-medium">
                        <div className="flex items-center gap-3">
                          <GripVertical className="w-5 h-5 text-gray-400 cursor-grab hover:text-gray-600" />
                          {workshop.name}
                        </div>
                      </td>
                      <td className="px-6 py-4">{workshop.type || "N/A"}</td>
                      <td className="px-6 py-4">{workshop.event_date ? new Date(workshop.event_date).toLocaleString() : "N/A"}</td>
                      <td className="px-6 py-4">{workshop.location || "N/A"}</td>
                      <td className="px-6 py-4">{workshop.teachers?.length > 0 ? workshop.teachers.map((t) => t.name).join(", ") : "No teachers"}</td>
                      <td className="px-6 py-4">{workshop.image_url ? <img src={workshop.image_url} alt="Workshop" className="w-20 h-12 object-cover rounded-lg shadow-sm" /> : "No image"}</td>
                      <td className="px-6 py-4 flex gap-3">
                        <button onClick={() => handleEdit(workshop)} className="text-indigo-500 hover:text-indigo-700 transition-all duration-200"><Pencil className="w-5 h-5" /></button>
                        <button 
                          onClick={() => {
                            console.log('Star clicked for workshop:', { id: workshop.id, name: workshop.name });
                            handleTogglePopular(workshop.id);
                          }} 
                          className={`transition-all duration-200 ${
                            popularWorkshops.has(workshop.id)
                              ? 'text-yellow-500 hover:text-yellow-700' 
                              : 'text-gray-400 hover:text-yellow-500'
                          }`}
                          title={popularWorkshops.has(workshop.id) ? 'Remove from Popular' : 'Mark as Popular'}
                        >
                          <Star className={`w-5 h-5 ${popularWorkshops.has(workshop.id) ? 'fill-current' : ''}`} />
                        </button>
                        <button onClick={() => handleDelete(workshop.id)} className="text-red-500 hover:text-red-700 transition-all duration-200"><Trash2 className="w-5 h-5" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-gray-900 bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-3xl mt-12 mb-12 max-h-[85vh] overflow-y-auto bg-opacity-95 bg-[url('/new-moon-bg.jpg')] bg-cover bg-center">
              <div className="bg-white bg-opacity-90 p-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-extrabold text-gray-900">
                    {editingWorkshop ? "Edit Workshop" : "Add Workshop"}
                  </h2>
                  <button onClick={() => setShowModal(false)} className="text-gray-300 hover:text-gray-500 transition duration-200">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-8 text-gray-800">
                {error && (
                  <div className="p-4 bg-red-100 text-red-700 rounded-lg text-sm font-medium">
                    {error}
                  </div>
                )}
                {/* Basic Info */}
                <div className="border-b border-gray-300 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                      <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                      <input
                        id="type"
                        type="text"
                        name="type"
                        value={formData.type}
                        onChange={handleInputChange}
                        placeholder="e.g., Guided Workshop"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label htmlFor="event_date" className="block text-sm font-medium text-gray-700 mb-1">Event Date</label>
                      <div className="relative">
                        <CalendarIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          id="event_date"
                          type="datetime-local"
                          name="event_date"
                          value={formData.event_date}
                          onChange={handleInputChange}
                          required
                          className="w-full pl-10 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                      <input
                        id="location"
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                      <input
                        id="duration"
                        type="text"
                        name="duration"
                        value={formData.duration}
                        onChange={handleInputChange}
                        placeholder="e.g., 2–3 hours"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                  </div>
                </div>
                {/* Content */}
                <div className="border-b border-gray-300 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Content</h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label htmlFor="highlights" className="block text-sm font-medium text-gray-700 mb-1">Highlights (forward slash separated)</label>
                      <textarea
                        id="highlights"
                        name="highlights"
                        value={formData.highlights}
                        onChange={handleInputChange}
                        rows={3}
                        placeholder="e.g., Meditation / Ritual / Yoga"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700">FAQs</label>
                        <button
                          type="button"
                          onClick={addFaqCategory}
                          className="px-3 py-1 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm flex items-center"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add Category
                        </button>
                      </div>
                      {faqCategories.map((cat, catIndex) => (
                        <div key={catIndex} className="border border-gray-200 rounded-lg p-4 mb-3 bg-gray-50 bg-opacity-80 relative">
                          <div className="space-y-4">
                            <div>
                              <label htmlFor={`faq-category-${catIndex}`} className="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
                              <input
                                id={`faq-category-${catIndex}`}
                                type="text"
                                value={cat.category}
                                onChange={(e) => handleFaqCategoryChange(e, catIndex)}
                                placeholder="e.g., General, Logistics"
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <label className="block text-sm font-medium text-gray-700">Questions & Answers</label>
                              <button
                                type="button"
                                onClick={() => addFaqToCategory(catIndex)}
                                className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm flex items-center"
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Add FAQ
                              </button>
                            </div>
                            {cat.faqs.map((faq, faqIndex) => (
                              <div key={faqIndex} className="border border-gray-300 rounded-lg p-3 relative bg-white bg-opacity-80">
                                <div className="grid grid-cols-1 gap-4">
                                  <div>
                                    <label htmlFor={`faq-question-${catIndex}-${faqIndex}`} className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                                    <input
                                      id={`faq-question-${catIndex}-${faqIndex}`}
                                      type="text"
                                      value={faq.question}
                                      onChange={(e) => handleFaqChange(e, catIndex, faqIndex, 'question')}
                                      placeholder="e.g., What should I bring?"
                                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-sm transition-all duration-200"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`faq-answer-${catIndex}-${faqIndex}`} className="block text-sm font-medium text-gray-700 mb-1">Answer</label>
                                    <textarea
                                      id={`faq-answer-${catIndex}-${faqIndex}`}
                                      value={faq.answer}
                                      onChange={(e) => handleFaqChange(e, catIndex, faqIndex, 'answer')}
                                      rows={3}
                                      placeholder="e.g., Comfortable clothing and a notebook."
                                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-sm transition-all duration-200"
                                    />
                                  </div>
                                </div>
                                {cat.faqs.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeFaqFromCategory(catIndex, faqIndex)}
                                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                                  >
                                    <X className="w-5 h-5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          {faqCategories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeFaqCategory(catIndex)}
                              className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {/* Teachers */}
                <div className="border-b border-gray-300 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Teachers</h3>
                  <div>
                    <label htmlFor="teachers" className="block text-sm font-medium text-gray-700 mb-1">Select Teachers</label>
                    <select
                      id="teachers"
                      multiple
                      value={selectedTeachers}
                      onChange={handleTeacherChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200 h-32"
                    >
                      {availableTeachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name} {teacher.title ? `- ${teacher.title}` : ''}
                        </option>
                      ))}
                    </select>
                    {selectedTeachers.length > 0 && (
                      <div className="mt-4 grid grid-cols-1 gap-3">
                        {selectedTeachers.map((id) => {
                          const teacher = availableTeachers.find((t) => t.id === id);
                          return teacher ? (
                            <div key={id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50 bg-opacity-80">
                              {teacher.image_url && <img src={teacher.image_url} alt={teacher.name} className="w-12 h-12 object-cover rounded-full" />}
                              <div>
                                <p className="font-medium text-gray-800">{teacher.name}</p>
                                <p className="text-xs text-gray-600">{teacher.title || 'No title'}</p>
                              </div>
                            </div>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                </div>
                {/* Policies */}
                <div className="border-b border-gray-300 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Policies & Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="included" className="block text-sm font-medium text-gray-700 mb-1">What’s Included</label>
                      <textarea
                        id="included"
                        name="included"
                        value={formData.included}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label htmlFor="not_included" className="block text-sm font-medium text-gray-700 mb-1">What’s Not Included</label>
                      <textarea
                        id="not_included"
                        name="not_included"
                        value={formData.not_included}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="why_choose" className="block text-sm font-medium text-gray-700 mb-1">Why Choose This Workshop</label>
                      <textarea
                        id="why_choose"
                        name="why_choose"
                        value={formData.why_choose}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="cancellation_policy" className="block text-sm font-medium text-gray-700 mb-1">Cancellation Policy</label>
                      <textarea
                        id="cancellation_policy"
                        name="cancellation_policy"
                        value={formData.cancellation_policy}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                      />
                    </div>
                  </div>
                </div>
                {/* Image */}
                <div className="pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Image</h3>
                  <div className="relative">
                    <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      id="image"
                      type="file"
                      accept="image/jpeg,image/png,image/gif"
                      onChange={handleImageChange}
                      className="w-full pl-10 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm transition-all duration-200"
                    />
                  </div>
                  {formData.image_url && (
                    <div className="mt-4">
                      <img src={formData.image_url} alt="Preview" className="w-32 h-20 object-cover rounded-lg shadow-sm" />
                    </div>
                  )}
                </div>
                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-indigo-800 to-blue-600 text-white rounded-lg hover:from-indigo-900 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-all duration-200 shadow-md"
                  >
                    {editingWorkshop ? "Update" : "Reserve Your Space Under the Moon"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkshopComponent;