'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState(null); // Track which teacher is being deleted

  // Form fields
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [focusAreas, setFocusAreas] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  // Fetch all teachers
  useEffect(() => {
    async function fetchTeachers() {
      setLoading(true);
      const { data, error } = await supabase
        .from('teachers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) console.error('Error fetching teachers:', error);
      else setTeachers(data || []);

      setLoading(false);
    }
    fetchTeachers();
  }, []);

  // Handle add teacher
  const handleAddTeacher = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let imageUrl = null;

      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop().toLowerCase();
        if (!['jpg', 'jpeg', 'png', 'gif'].includes(fileExt)) throw new Error('Image must be JPG, JPEG, PNG, or GIF.');
        const fileName = `teacher_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('teacher-images')
          .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('teacher-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrlData.publicUrl;
      }

      const { data, error } = await supabase.from('teachers').insert([
        {
          name,
          title,
          description,
          focus_areas: focusAreas,
          image_url: imageUrl,
        },
      ]);

      if (error) throw error;

      alert('Teacher added successfully!');
      setFormOpen(false);
      setName('');
      setTitle('');
      setDescription('');
      setFocusAreas('');
      setImageFile(null);

      // Refresh teacher list
      const { data: updatedTeachers } = await supabase
        .from('teachers')
        .select('*')
        .order('created_at', { ascending: false });
      setTeachers(updatedTeachers || []);
    } catch (err) {
      console.error(err);
      alert('Failed to add teacher: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Handle delete teacher
  const handleDeleteTeacher = async (teacherId, imageUrl) => {
    if (!confirm('Are you sure you want to delete this teacher?')) return;

    setDeleting(teacherId);
    try {
      // Delete the teacher's image from storage if it exists
      if (imageUrl) {
        const fileName = imageUrl.split('/').pop();
        const { error: storageError } = await supabase.storage
          .from('teacher-images')
          .remove([fileName]);

        if (storageError) console.warn('Failed to delete image:', storageError.message);
      }

      // Delete the teacher from the database
      const { error } = await supabase
        .from('teachers')
        .delete()
        .eq('id', teacherId);

      if (error) throw error;

      alert('Teacher deleted successfully!');
      setTeachers(teachers.filter(teacher => teacher.id !== teacherId));
    } catch (err) {
      console.error(err);
      alert('Failed to delete teacher: ' + err.message);
    } finally {
      setDeleting(null);
    }
  };

  // UI
  if (loading) return <div className="text-center p-4 text-gray-700">Loading teachers...</div>;

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Teachers</h1>
        <button
          onClick={() => setFormOpen(!formOpen)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          {formOpen ? 'Close Form' : 'Add Teacher'}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleAddTeacher}
          className="bg-white shadow-md rounded-lg p-6 mb-8 max-w-2xl mx-auto"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
              <input
                id="name"
                type="text"
                placeholder="Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 border p-2 rounded w-full"
              />
            </div>
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
              <input
                id="title"
                type="text"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 border p-2 rounded w-full"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              id="description"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 border p-2 rounded w-full"
            />
          </div>

          <div className="mt-4">
            <label htmlFor="focusAreas" className="block text-sm font-medium text-gray-700">Focus Areas (comma separated)</label>
            <input
              id="focusAreas"
              type="text"
              placeholder="Focus Areas (comma separated)"
              value={focusAreas}
              onChange={(e) => setFocusAreas(e.target.value)}
              className="mt-1 border p-2 rounded w-full"
            />
          </div>

          <div className="mt-4">
            <label htmlFor="image" className="block text-sm font-medium text-gray-700">Profile Image</label>
            <input
              id="image"
              type="file"
              accept="image/jpeg,image/png,image/gif"
              onChange={(e) => setImageFile(e.target.files[0])}
              className="mt-1"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Teacher'}
          </button>
        </form>
      )}

      {teachers.length === 0 ? (
        <p className="text-center text-gray-500">No teachers found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {teachers.map((teacher) => (
            <div
              key={teacher.id}
              className="bg-white border rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow duration-300"
            >
              <img
                src={
                  teacher.image_url ||
                  'https://via.placeholder.com/300x300?text=Teacher'
                }
                alt={teacher.name}
                className="w-full h-64 object-cover rounded-md mb-4"
                onError={(e) =>
                  (e.target.src =
                    'https://via.placeholder.com/300x300?text=Teacher')
                }
              />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                {teacher.name}
              </h2>
              <p className="text-gray-600 mb-2">
                <strong>Title:</strong> {teacher.title || 'Not specified'}
              </p>
              <p className="text-gray-600 mb-2">
                <strong>Focus Areas:</strong>{' '}
                {teacher.focus_areas || 'None specified'}
              </p>
              <p className="text-gray-600 mb-4">
                <strong>Description:</strong>{' '}
                {teacher.description || 'No description available.'}
              </p>
              <button
                onClick={() => handleDeleteTeacher(teacher.id, teacher.image_url)}
                disabled={deleting === teacher.id}
                className="w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition disabled:opacity-50"
              >
                {deleting === teacher.id ? 'Deleting...' : 'Delete Teacher'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}