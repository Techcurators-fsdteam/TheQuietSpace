'use client';
import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabse';
import { useRouter } from 'next/navigation';
export default function AddRetreatPage({ initialData = null, isEdit = false, onClose }) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [date, setDate] = useState(initialData?.date || '');
  const [locations, setLocations] = useState(initialData?.location || []);
  const [description, setDescription] = useState(initialData?.description || '');
  const [schedule, setSchedule] = useState(initialData?.schedule || '');
  const [included, setIncluded] = useState(initialData?.included || '');
  const [notIncluded, setNotIncluded] = useState(initialData?.not_included || '');
  const [price, setPrice] = useState(initialData?.price || '');
  const [image, setImage] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [imagePreview, setImagePreview] = useState(initialData?.image_url || null);
  const [galleryPreviews, setGalleryPreviews] = useState(initialData?.gallery_images || []);
  const [selectedTeachers, setSelectedTeachers] = useState(initialData?.teachers ? initialData.teachers.map(t => t.id) : []);
  const [availableTeachers, setAvailableTeachers] = useState([]);
  const [faqs, setFaqs] = useState(initialData?.faqs || []);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const dateInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  useEffect(() => {
    const fetchTeachers = async () => {
      const { data, error } = await supabase.from('teachers').select('id, name, title, description, focus_areas, image_url');
      if (error) {
        setError('Failed to fetch teachers');
        return;
      }
      setAvailableTeachers(data);
    };
    fetchTeachers();

    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
      galleryPreviews.forEach(url => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [imagePreview, galleryPreviews]);

  const validateForm = () => {
    if (!title.trim()) return 'Title is required.';
    if (!date) return 'Date is required.';
    if (!locations.length || locations.some(loc => !loc.trim())) return 'At least one non-empty location is required.';
    if (!description.trim()) return 'Description is required.';
    if (!schedule.trim()) return 'Schedule is required.';
    if (!included.trim()) return 'Included is required.';
    if (!notIncluded.trim()) return 'Not Included is required.';
    if (price === '' || isNaN(Number(price))) return 'Price is required and must be a number.';
    if (new Date(date) < new Date()) return 'Date cannot be in the past.';
    if (selectedTeachers.length === 0) return 'At least one teacher must be selected.';
    if (faqs.some(cat => !cat.category.trim() || cat.faqs.some(q => !q.question.trim() || !q.answer.trim()))) {
      return 'All FAQ categories, questions, and answers are required if added.';
    }
    return '';
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) return setError(validationError);
    setUploading(true);
    setError('');
    try {
      let imageUrl = imagePreview;
      if (image) {
        const fileExt = image.name.split('.').pop().toLowerCase();
        if (!['jpg', 'jpeg', 'png', 'gif'].includes(fileExt)) throw new Error('Main image must be JPG, JPEG, PNG, or GIF.');
        const fileName = `main_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('retreat-images').upload(fileName, image, { upsert: false });
        if (uploadError) throw new Error(uploadError.message);
        const { data } = supabase.storage.from('retreat-images').getPublicUrl(fileName);
        imageUrl = data.publicUrl;
      }

      let galleryUrls = galleryPreviews.filter(url => !url.startsWith('blob:'));
      if (gallery.length > 0) {
        const galleryPromises = gallery.map(async (file, index) => {
          const fileExt = file.name.split('.').pop().toLowerCase();
          if (!['jpg', 'jpeg', 'png', 'gif'].includes(fileExt)) throw new Error(`Gallery image ${index + 1} must be JPG, JPEG, PNG, or GIF.`);
          const fileName = `gallery_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
          const { error: uploadError } = await supabase.storage.from('retreat-gallery').upload(fileName, file, { upsert: false });
          if (uploadError) throw new Error(uploadError.message);
          const { data } = supabase.storage.from('retreat-gallery').getPublicUrl(fileName);
          return data.publicUrl;
        });
        const newUrls = await Promise.all(galleryPromises);
        galleryUrls = [...galleryUrls, ...newUrls];
      }

      const teachersData = selectedTeachers.map(teacherId => {
        const teacher = availableTeachers.find(t => t.id === teacherId);
        return {
          id: teacher.id,
          name: teacher.name,
          title: teacher.title,
          description: teacher.description,
          focus_areas: teacher.focus_areas,
          image_url: teacher.image_url
        };
      });

      const faqsData = faqs.map(cat => ({ category: cat.category, faqs: cat.faqs.map(q => ({ question: q.question, answer: q.answer })) }));
      if (isEdit && initialData?.id) {
        const { error: updateError } = await supabase.from('retreats').update({
          title,
          date,
          location: locations,
          description,
          schedule,
          image_url: imageUrl,
          included,
          not_included: notIncluded,
          gallery_images: galleryUrls,
          teachers: teachersData,
          faqs: faqsData,
          price: price !== '' ? Number(price) : null
        }).eq('id', initialData.id);
        if (updateError) throw new Error(updateError.message);
        setSuccess(true);
        setTimeout(() => { setSuccess(false); if (onClose) onClose(); }, 1000);
      } else {
        const { error: insertError } = await supabase.from('retreats').insert({
          title,
          date,
          location: locations,
          description,
          schedule,
          image_url: imageUrl,
          included,
          not_included: notIncluded,
          gallery_images: galleryUrls,
          teachers: teachersData,
          faqs: faqsData,
          price: price !== '' ? Number(price) : null
        });
        if (insertError) throw new Error(insertError.message);
        setSuccess(true);
        handleReset();
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };
  const handleReset = () => {
    setTitle(initialData?.title || '');
    setDate(initialData?.date || '');
    setLocations(initialData?.location || []);
    setDescription(initialData?.description || '');
    setSchedule(initialData?.schedule || '');
    setIncluded(initialData?.included || '');
    setNotIncluded(initialData?.not_included || '');
    setPrice(initialData?.price || '');
    setImage(null);
    setGallery([]);
    setImagePreview(initialData?.image_url || null);
    setGalleryPreviews(initialData?.gallery_images || []);
    setSelectedTeachers(initialData?.teachers ? initialData.teachers.map(t => t.id) : []);
    setFaqs(initialData?.faqs || []);
    setError('');
    setSuccess(false);
    if (dateInputRef.current) dateInputRef.current.value = initialData?.date || '';
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };
  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImage(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  };
  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files || []);
    setGallery(prev => [...prev, ...files]);
    const newPreviews = files.map(f => URL.createObjectURL(f));
    setGalleryPreviews(prev => [...prev, ...newPreviews]);
  };

  const removeGalleryImage = (index) => {
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
    setGallery(prev => prev.filter((_, i) => i !== index));
  };

  const addLocation = () => setLocations([...locations, '']);
  const removeLocation = (i) => setLocations(locations.filter((_, idx) => idx !== i));
  const updateLocation = (i, value) => { const locs = [...locations]; locs[i] = value; setLocations(locs); };

  const addFaqCategory = () => setFaqs([...faqs, { category: '', faqs: [] }]);
  const removeFaqCategory = (i) => setFaqs(faqs.filter((_, idx) => idx !== i));
  const updateFaqCategory = (i, value) => { const f = [...faqs]; f[i].category = value; setFaqs(f); };
  const addFaqToCategory = (ci) => { const f = [...faqs]; f[ci].faqs.push({ question: '', answer: '' }); setFaqs(f); };
  const removeFaqFromCategory = (ci, fi) => { const f = [...faqs]; f[ci].faqs = f[ci].faqs.filter((_, idx) => idx !== fi); setFaqs(f); };
  const updateFaqInCategory = (ci, fi, field, value) => { const f = [...faqs]; f[ci].faqs[fi][field] = value; setFaqs(f); };

  const handleTeacherSelection = (e) => {
    const options = Array.from(e.target.selectedOptions, option => Number(option.value));
    setSelectedTeachers(options);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-teal-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-2xl p-8">
        <h1 className="text-4xl font-extrabold text-gray-900 text-center mb-8">{isEdit ? 'Edit Retreat' : 'Add a New Retreat'}</h1>
        {error && <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-center font-medium">{error}</div>}
        {success && (
          <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-lg text-center font-medium flex justify-between items-center">
            <span>{isEdit ? 'Retreat updated successfully!' : 'Retreat added successfully!'}</span>
            {!isEdit && <button onClick={handleReset} className="ml-4 text-blue-600 hover:text-blue-800 font-semibold">Add Another</button>}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-8">
          <section>
            <h2 className="text-2xl font-bold mb-4">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">Retreat Title</label>
                <input id="title" type="text" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" required />
              </div>
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
                <input id="date" type="date" ref={dateInputRef} value={date} onChange={e => setDate(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" required />
              </div>
              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700">Price</label>
                <input id="price" type="number" value={price} onChange={e => setPrice(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" min="0" step="0.01" required />
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-lg font-semibold mb-2">Locations</h3>
              {locations.map((loc, i) => (
                <div key={i} className="flex items-center mb-2">
                  <input
                    type="text"
                    placeholder={`Location ${i + 1}`}
                    value={loc}
                    onChange={e => updateLocation(i, e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => removeLocation(i)}
                    className="ml-2 text-red-600 hover:text-red-800"
                    disabled={locations.length === 1}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" onClick={addLocation} className="bg-blue-500 text-white px-3 py-1 rounded mt-2">Add Location</button>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">Content</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
                <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" rows={4} required />
              </div>
              <div>
                <label htmlFor="schedule" className="block text-sm font-medium text-gray-700">Schedule</label>
                <textarea id="schedule" value={schedule} onChange={e => setSchedule(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" rows={4} required />
              </div>
              <div>
                <label htmlFor="included" className="block text-sm font-medium text-gray-700">What is Included</label>
                <textarea id="included" value={included} onChange={e => setIncluded(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" rows={3} required />
              </div>
              <div>
                <label htmlFor="not_included" className="block text-sm font-medium text-gray-700">What is Not Included</label>
                <textarea id="not_included" value={notIncluded} onChange={e => setNotIncluded(e.target.value)} className="mt-1 w-full px-4 py-2 border rounded-lg" rows={3} required />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">Images</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Main Image</h3>
                <input type="file" accept="image/jpeg,image/png,image/gif" ref={imageInputRef} onChange={handleImageChange} className="mt-1" />
                {imagePreview && <img src={imagePreview} alt="Main Preview" className="mt-2 max-w-md rounded-lg shadow-md" />}
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Gallery Images</h3>
                <input type="file" multiple accept="image/jpeg,image/png,image/gif" ref={galleryInputRef} onChange={handleGalleryChange} className="mt-1" />
                {galleryPreviews.length > 0 && (
                  <div className="grid grid-cols-3 gap-4 mt-4">
                    {galleryPreviews.map((url, i) => (
                      <div key={i} className="relative">
                        <img src={url} alt={`Gallery Preview ${i + 1}`} className="rounded-lg shadow-md" />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(i)}
                          className="absolute top-0 right-0 bg-red-500 text-white px-2 py-1 rounded-full text-xs"
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">Teachers</h2>
            <div>
              <label htmlFor="teachers" className="block text-sm font-medium text-gray-700">Select Teachers (Hold Ctrl/Cmd to select multiple)</label>
              <select
                id="teachers"
                multiple
                value={selectedTeachers}
                onChange={handleTeacherSelection}
                className="mt-1 w-full px-4 py-2 border rounded-lg h-32 bg-white focus:ring-indigo-500 focus:border-indigo-500"
              >
                {availableTeachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name} - {teacher.title}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">Hold Ctrl (Windows) or Cmd (Mac) to select multiple teachers, or select all to include everyone.</p>
              {selectedTeachers.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-lg font-semibold mb-2">Selected Teachers</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedTeachers.map(id => {
                      const teacher = availableTeachers.find(t => t.id === id);
                      return teacher ? (
                        <div key={id} className="p-4 border rounded-lg shadow-sm">
                          {teacher.image_url && <img src={teacher.image_url} alt={teacher.name} className="max-w-xs mb-2 rounded" />}
                          <p className="font-bold">{teacher.name}</p>
                          <p className="text-sm text-gray-600">{teacher.title}</p>
                          <p className="text-sm">{teacher.description}</p>
                          <p className="text-sm">Focus: {teacher.focus_areas}</p>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4">FAQs</h2>
            {faqs.map((cat, i) => (
              <div key={i} className="mb-6 p-4 border rounded-lg shadow-sm">
                <div className="flex items-center justify-between">
                  <input placeholder="Category" value={cat.category} onChange={e => updateFaqCategory(i, e.target.value)} className="w-full px-2 py-1 border rounded mb-2" />
                  <button type="button" onClick={() => removeFaqCategory(i)} className="ml-2 text-red-600 hover:text-red-800">Remove Category</button>
                </div>
                {cat.faqs.map((q, j) => (
                  <div key={j} className="mb-4 pl-4 border-l-4 border-gray-200">
                    <input placeholder="Question" value={q.question} onChange={e => updateFaqInCategory(i, j, 'question', e.target.value)} className="w-full px-2 py-1 border rounded mb-1" />
                    <textarea placeholder="Answer" value={q.answer} onChange={e => updateFaqInCategory(i, j, 'answer', e.target.value)} className="w-full px-2 py-1 border rounded mb-1" rows={2} />
                    <button type="button" onClick={() => removeFaqFromCategory(i, j)} className="text-red-600 hover:text-red-800">Remove FAQ</button>
                  </div>
                ))}
                <button type="button" onClick={() => addFaqToCategory(i)} className="bg-green-500 text-white px-3 py-1 rounded">Add FAQ</button>
              </div>
            ))}
            <button type="button" onClick={addFaqCategory} className="bg-blue-500 text-white px-4 py-2 rounded">Add FAQ Category</button>
          </section>

          <div className="flex justify-end gap-4 mt-8">
            <button type="button" onClick={handleReset} className="bg-gray-300 text-gray-800 px-6 py-3 rounded-lg hover:bg-gray-400">Reset</button>
            <button type="submit" disabled={uploading} className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              {uploading ? (isEdit ? 'Updating...' : 'Adding...') : (isEdit ? 'Update Retreat' : 'Add Retreat')}
            </button>
          </div>
        </form>
      </div>
      
    </div>
  );
}