'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { supabase } from '@/lib/supabse';
import { CalendarIcon, ImageIcon, MapPin, Clock, Users, Star, CheckCircle, XCircle, Heart, FileText } from 'lucide-react';

const WorkshopDetails = () => {
  const { id } = useParams();
  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
  const [formError, setFormError] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    const fetchWorkshop = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('workshops')
        .select('*')
        .eq('id', id)
        .single();
      if (error) {
        setError(error.message || 'Failed to fetch workshop details');
      } else if (!data) {
        setError('Workshop not found');
      } else {
        setWorkshop(data);
      }
      setLoading(false);
    };
    fetchWorkshop();
  }, [id]);

  const openModal = () => {
    setFormData({ name: '', email: '', phone: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      setFormError('Name and Email are required.');
      return;
    }
    setFormLoading(true);
    const { error } = await supabase
      .from('workshop_registrations')
      .insert({
        workshop_id: workshop.id,
        name: formData.name,
        email: formData.email,
        phone: formData.phone || null,
      });
    if (error) {
      setFormError(error.message || 'Failed to register. Please try again.');
    } else {
      alert('Registration successful!');
      closeModal();
    }
    setFormLoading(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center text-gray-600 text-lg font-semibold animate-pulse">Loading workshop...</div>
    </div>
  );
  if (error) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center text-red-500 text-lg font-semibold bg-red-50 p-4 rounded-lg">{error}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-teal-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Hero Section */}
        <section className="relative h-[50vh] min-h-[320px] w-full overflow-hidden rounded-2xl shadow-lg">
          <div className="absolute inset-0">
            <div
              className="w-full h-full bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('/new-moon-bg.jpg')`,
              }}
            />
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center h-full text-center text-white px-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-2">{workshop.name}</h1>
            {workshop.type && <p className="text-lg sm:text-xl font-medium mb-4">{workshop.type}</p>}
            <button
              onClick={openModal}
              className="px-6 py-3 bg-gradient-to-r from-indigo-800 to-blue-600 text-white rounded-lg hover:from-indigo-900 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-all duration-200 shadow-md"
            >
              Register
            </button>
          </div>
        </section>

        {/* Main Content */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-200 mt-8 p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Image and Key Info */}
            <div className="lg:col-span-1">
              {workshop.image_url ? (
                <Image
                  src={workshop.image_url}
                  alt={workshop.name}
                  width={400}
                  height={250}
                  className="rounded-lg object-cover w-full h-64 shadow-sm"
                  unoptimized={true}
                />
              ) : (
                <div className="w-full h-64 bg-gray-100 flex items-center justify-center rounded-lg text-gray-400">
                  <ImageIcon className="w-12 h-12" />
                </div>
              )}
              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-2">
                  <CalendarIcon className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Date & Time</p>
                    <p className="text-gray-600">
                      {workshop.event_date ? new Date(workshop.event_date).toLocaleString() : 'No date'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Location</p>
                    <p className="text-gray-600">{workshop.location || 'No location'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Duration</p>
                    <p className="text-gray-600">{workshop.duration || 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Created</p>
                    <p className="text-gray-600">
                      {workshop.created_at ? new Date(workshop.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Last Updated</p>
                    <p className="text-gray-600">
                      {workshop.updated_at ? new Date(workshop.updated_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Details */}
            <div className="lg:col-span-2 space-y-10">
              {/* Description */}
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">About This Workshop</h2>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">{workshop.description || 'No description available'}</p>
              </div>

              {/* Teachers */}
              {workshop.teachers?.length > 0 && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">Facilitators</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {workshop.teachers.map((teacher) => (
                      <div key={teacher.id} className="flex items-center gap-3 p-3 bg-gray-50 bg-opacity-80 rounded-lg border border-gray-200">
                        {teacher.image_url && (
                          <Image
                            src={teacher.image_url}
                            alt={teacher.name}
                            width={48}
                            height={48}
                            className="w-12 h-12 object-cover rounded-full"
                            unoptimized={true}
                          />
                        )}
                        <div>
                          <p className="font-medium text-gray-800">{teacher.name}</p>
                          <p className="text-xs text-gray-600">{teacher.title || 'No title'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Highlights */}
              {workshop.highlights?.length > 0 && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">Highlights</h2>
                  <ul className="space-y-2">
                    {workshop.highlights.map((highlight, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Star className="w-5 h-5 text-yellow-700 flex-shrink-0" />
                        <span className="text-gray-600">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Included */}
              {workshop.included && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">What’s Included</h2>
                  <ul className="space-y-2">
                    {workshop.included.split('\n').map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <CheckCircle className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                        <span className="text-gray-600">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Not Included */}
              {workshop.not_included && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">What’s Not Included</h2>
                  <ul className="space-y-2">
                    {workshop.not_included.split('\n').map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                        <span className="text-gray-600">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Why Choose */}
              {workshop.why_choose && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">Why Choose This Workshop</h2>
                  <ul className="space-y-2">
                    {workshop.why_choose.split('\n').map((item, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Heart className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                        <span className="text-gray-600">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Cancellation Policy */}
              {workshop.cancellation_policy && (
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">Cancellation Policy</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">{workshop.cancellation_policy}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Registration Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-gray-900 bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Register for {workshop.name}</h2>
                <button onClick={closeModal} className="text-gray-500 hover:text-gray-700 transition duration-200">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              {formError && <p className="text-red-500 mb-4 text-sm font-medium bg-red-50 p-2 rounded">{formError}</p>}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Phone (optional)</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white bg-opacity-80 shadow-sm"
                  />
                </div>
                <div className="flex justify-end gap-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-800 to-blue-600 text-white rounded-md hover:from-indigo-900 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50"
                  >
                    {formLoading ? 'Submitting...' : 'Register'}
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

export default WorkshopDetails;