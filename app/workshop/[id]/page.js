
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { supabase } from '@/lib/supabse';
import { CalendarIcon, ImageIcon, MapPin, Clock, Users, Star, CheckCircle, XCircle, Heart, FileText } from 'lucide-react';

const WorkshopDetails = () => {
  const { id } = useParams();
  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageError, setImageError] = useState(null);
  const [activeTab, setActiveTab] = useState('teachers');
  const [expandedFaqs, setExpandedFaqs] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newReview, setNewReview] = useState('');
  const [filterRating, setFilterRating] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [formError, setFormError] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [wellnessProgram, setWellnessProgram] = useState('');
  const [accommodation, setAccommodation] = useState('');
  const [date, setDate] = useState('');
  const [country, setCountry] = useState('');
  const [destination, setDestination] = useState('');
  const [numPersons, setNumPersons] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [selectedProgramType, setSelectedProgramType] = useState('workshop');
  const [wellnessPrograms, setWellnessPrograms] = useState([]);
  const [loadingPrograms, setLoadingPrograms] = useState(false);

  const mainPlaceholder = 'https://via.placeholder.com/800x500?text=Main+Image+Not+Found';
  const teacherPlaceholder = 'https://via.placeholder.com/150x150?text=Teacher+Image+Not+Found';

  // Fetch wellness programs based on selected type
  const fetchWellnessPrograms = async (type) => {
    setLoadingPrograms(true);
    try {
      const response = await fetch(`/api/wellness-programs?type=${type}`);
      if (response.ok) {
        const programs = await response.json();
        setWellnessPrograms(programs);
      } else {
        console.error('Failed to fetch wellness programs');
        // Fallback to default programs
        setWellnessPrograms(type === 'retreat' ? 
          ["Yoga Retreat", "Meditation Program", "Detox Program"] :
          ["Workshop Session", "Yoga Workshop", "Meditation Workshop", "Mindfulness Workshop"]
        );
      }
    } catch (error) {
      console.error('Error fetching wellness programs:', error);
      // Fallback to default programs
      setWellnessPrograms(type === 'retreat' ? 
        ["Yoga Retreat", "Meditation Program", "Detox Program"] :
        ["Workshop Session", "Yoga Workshop", "Meditation Workshop", "Mindfulness Workshop"]
      );
    } finally {
      setLoadingPrograms(false);
    }
  };
  const accommodationOptions = [
    "In-Person", "Online", "Hybrid"
  ];
  const countries = [
    "India", "United States", "United Kingdom", "Australia", "Canada", "Germany", "France", "Other"
  ];
  const numberOfPersons = Array.from({ length: 10 }, (_, i) => i + 1);

  const destinations = workshop && Array.isArray(workshop.location)
    ? workshop.location
    : workshop && typeof workshop.location === 'string'
      ? [workshop.location]
      : [];

  useEffect(() => {
    const fetchWorkshop = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('workshops')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          console.error('Supabase fetch workshop error:', { message: error.message, code: error.code, details: error.details, hint: error.hint });
          setError(error.message || 'Failed to fetch workshop details');
        } else if (!data) {
          setError('Workshop not found');
        } else {
          let gallery = [];
          if (Array.isArray(data.gallery_images)) {
            gallery = data.gallery_images;
          } else if (typeof data.gallery_images === 'string') {
            try {
              gallery = JSON.parse(data.gallery_images);
            } catch {
              gallery = data.gallery_images.split(',').map((u) => u.trim());
            }
          }
          gallery = gallery.filter((url) => typeof url === 'string' && url.startsWith('http'));

          let teachers = [];
          if (Array.isArray(data.teachers)) {
            teachers = data.teachers.map(teacher => ({
              ...teacher,
              image_url: teacher.image_url?.startsWith('http') ? teacher.image_url : null,
            }));
          }

          let faqs = [];
          if (Array.isArray(data.faqs)) {
            faqs = data.faqs.map(cat => ({
              category: cat.category,
              faqs: Array.isArray(cat.faqs) ? cat.faqs : [],
            }));
          }

          setWorkshop({
            ...data,
            image_url: data.image_url?.startsWith('http') ? data.image_url : null,
            gallery_images: gallery,
            teachers,
            faqs,
          });
        }

        await fetchReviews();
      } catch (error) {
        console.error('Error fetching data:', { message: error.message, stack: error.stack });
        setError(error.message || 'Failed to fetch workshop data');
      } finally {
        setLoading(false);
      }
    };

    const fetchReviews = async () => {
      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('id, user_name, rating, review, created_at')
          .eq('workshop_id', id)
          .order('created_at', { ascending: false });
        if (error) {
          console.error('Supabase fetch reviews error:', { message: error.message, code: error.code, details: error.details, hint: error.hint });
          throw error;
        }
        setReviews(data || []);
      } catch (error) {
        console.error('Error fetching reviews:', { message: error.message, stack: error.stack });
      }
    };

    if (id) fetchWorkshop();

    document.body.dataset.page = 'white';
    document.body.style.background = '#ffffff';
    return () => {
      delete document.body.dataset.page;
      document.body.style.background = '';
    };
  }, [id]);

  // Fetch wellness programs when component mounts
  useEffect(() => {
    fetchWellnessPrograms(selectedProgramType);
  }, [selectedProgramType]);

  const openModal = () => {
    setName('');
    setEmail('');
    setPhone('');
    setWellnessProgram('');
    setAccommodation('');
    setDate('');
    setCountry('');
    setDestination('');
    setNumPersons('');
    setAgreed(false);
    setFormError(null);
    setShowBookingForm(true);
  };

  const closeModal = () => {
    setShowBookingForm(false);
  };

  const handleBookAndPay = async () => {
    if (!name || !email || !phone || !wellnessProgram || !accommodation || !date || !country || !destination || !numPersons || !agreed) {
      setFormError('Please fill all fields and agree to the terms.');
      console.error('Validation failed:', { name, email, phone, wellnessProgram, accommodation, date, country, destination, numPersons, agreed });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setFormError('Please enter a valid email address.');
      console.error('Invalid email:', email);
      return;
    }

    // Validate phone format
    const phoneRegex = /^\+?\d{10,15}$/;
    if (!phoneRegex.test(phone)) {
      setFormError('Please enter a valid phone number (10-15 digits).');
      console.error('Invalid phone:', phone);
      return;
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      setFormError('Please enter a valid date (YYYY-MM-DD).');
      console.error('Invalid date:', date);
      return;
    }

    setFormLoading(true);
    try {
      const price = workshop.price || 500;
      const totalAmount = price * parseInt(numPersons) * 100; // Convert to paise for Razorpay

      // Generate a short, unique receipt (max 40 characters)
      const shortId = id.split('-')[0]; // First 8 characters of UUID
      const timestamp = Date.now().toString().slice(-6); // Last 6 digits of timestamp
      const receipt = `ws_${shortId}_${timestamp}`; // e.g., ws_12345678_123456

      // Create Razorpay order
      console.log('Creating Razorpay order with:', { amount: totalAmount, currency: 'INR', receipt });
      const response = await fetch('/api/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalAmount,
          currency: 'INR',
          receipt,
        }),
      });

      const order = await response.json();
      console.log('Razorpay order response:', order);
      if (response.status !== 200) {
        throw new Error(order.error || `Failed to create payment order: ${response.statusText}`);
      }

      // Load Razorpay script dynamically
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);

      script.onload = () => {
        console.log('Razorpay script loaded successfully');
        const options = {
          key: 'rzp_test_cxGOOUFzSyzr48', // Razorpay Test Key ID
          amount: order.amount,
          currency: order.currency,
          name: 'The Quiet Space',
          description: `Registration for ${workshop.name}`,
          order_id: order.id,
          handler: async function (response) {
            console.log('Payment successful:', response);
            try {
              // Prepare registration data matching the table schema
              const registrationData = {
                workshop_id: id,
                name,
                email,
                phone,
                payment_status: 'completed',
                amount: totalAmount / 100, // Convert back to INR
                wellness_program: wellnessProgram,
                accommodation,
                date,
                country,
                destination,
                number_of_persons: parseInt(numPersons),
              };
              console.log('Saving registration to Supabase:', registrationData);

              // Insert into Supabase
              const { data, error: bookingError } = await supabase
                .from('workshop_registrations')
                .insert([registrationData])
                .select()
                .single();

              if (bookingError) {
                console.error('Supabase insert error:', {
                  message: bookingError.message,
                  code: bookingError.code,
                  details: bookingError.details,
                  hint: bookingError.hint,
                });
                throw new Error(`Supabase insert failed: ${bookingError.message || 'Unknown error'}`);
              }

              console.log('Supabase insert successful:', data);
              alert('Registration and payment successful!');
              setShowBookingForm(false);
              setName('');
              setEmail('');
              setPhone('');
              setWellnessProgram('');
              setAccommodation('');
              setDate('');
              setCountry('');
              setDestination('');
              setNumPersons('');
              setAgreed(false);
            } catch (error) {
              console.error('Registration error:', {
                message: error.message,
                stack: error.stack,
                code: error.code,
                details: error.details,
                hint: error.hint,
              });
              setFormError(`Failed to save registration: ${error.message || 'Unknown error'}. Please contact support.`);
            }
          },
          prefill: {
            name,
            email,
            contact: phone,
          },
          theme: {
            color: '#c8a961',
          },
        };

        console.log('Opening Razorpay modal with options:', options);
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
          console.error('Payment failed:', {
            code: response.error.code,
            description: response.error.description,
            source: response.error.source,
            step: response.error.step,
            reason: response.error.reason,
            metadata: response.error.metadata,
          });
          setFormError(`Payment failed: ${response.error.description}`);
          setFormLoading(false);
        });
        rzp.open();
      };

      script.onerror = () => {
        console.error('Failed to load Razorpay script');
        setFormError('Failed to load payment gateway. Please check your internet connection and try again.');
        setFormLoading(false);
      };
    } catch (error) {
      console.error('Registration error:', {
        message: error.message,
        stack: error.stack,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      setFormError(error.message || 'Failed to complete registration. Please try again.');
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-sm sm:text-base">Loading workshop details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Workshop Not Found</h2>
          <p className="text-sm sm:text-base">{error}</p>
        </div>
      </div>
    );
  }

  if (!workshop) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Workshop Not Found</h2>
          <p className="text-sm sm:text-base">The workshop you are looking for does not exist.</p>
        </div>
      </div>
    );
  }

  const allImages = [
    ...(workshop.image_url ? [workshop.image_url] : []),
    ...(workshop.gallery_images || []),
  ].filter((url) => typeof url === 'string' && url.length > 0);

  const handlePrevImage = () =>
    setCurrentImageIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
  const handleNextImage = () =>
    setCurrentImageIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));

  const scheduleItems = workshop.schedule
    ? typeof workshop.schedule === 'string'
      ? workshop.schedule.split('\n').filter((i) => i.trim())
      : Array.isArray(workshop.schedule)
      ? workshop.schedule.filter((i) => i.trim())
      : []
    : [];

  return (
    <div className="bg-white min-h-screen">
      <div className="min-h-screen bg-white md:mt-24 mt-20">
        <div className="max-w-screen-xl mx-auto px-0 py-0">
          {imageError && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 text-red-700 rounded-lg text-center font-medium text-sm sm:text-base">
              {imageError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:h-[700px]">
            <div className="space-y-3 sm:space-y-4 flex flex-col h-full">
              <div className="mb-2">
                <div className="text-sm text-gray-600">
                  <Link href="/workshop" className="text-gray-600 hover:underline">Workshop</Link>
                  <span className="mx-2 text-gray-400">&gt;</span>
                  <span>{workshop.name || 'The Quiet Space'}</span>
                </div>
              </div>
              <div className="relative w-full flex-1 rounded-xl overflow-hidden bg-gray-200">
                <Image
                  key={currentImageIndex}
                  src={allImages[currentImageIndex] || mainPlaceholder}
                  alt={`${workshop.name} - Image ${currentImageIndex + 1}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 500px"
                  style={{ objectFit: 'cover' }}
                  className="rounded-xl"
                  onError={(e) => (e.currentTarget.src = mainPlaceholder)}
                  priority={currentImageIndex === 0}
                  unoptimized={true}
                />
                {allImages.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-2 sm:left-3 top-1/2 transform -translate-y-1/2 bg-white/80 backdrop-blur-sm rounded-full p-1 sm:p-2 shadow-md hover:bg-white transition-all z-10"
                    >
                      <svg
                        className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-2 sm:right-3 top-1/2 transform -translate-y-1/2 bg-white/80 backdrop-blur-sm rounded-full p-1 sm:p-2 shadow-md hover:bg-white transition-all z-10"
                    >
                      <svg
                        className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                  </>
                )}
              </div>
              {allImages.length > 1 && (
                <div className="flex space-x-2 sm:space-x-4">
                  {allImages.slice(1, 4).map((img, idx) => (
                    <div
                      key={idx}
                      className="relative flex-1 h-20 sm:h-24 rounded-xl overflow-hidden bg-gray-200 cursor-pointer ring-2 ring-transparent hover:ring-yellow-400 transition-all"
                      onClick={() => setCurrentImageIndex(idx + 1)}
                    >
                      <Image
                        src={img}
                        alt={`Thumbnail ${idx + 1}`}
                        fill
                        sizes="(max-width: 640px) 33vw, (max-width: 1024px) 33vw, 200px"
                        style={{ objectFit: 'cover' }}
                        className="rounded-xl"
                        onError={(e) => (e.currentTarget.src = mainPlaceholder)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col h-full lg:h-[700px]">
              <div className="mb-2">
                <div className="text-sm text-gray-600 invisible">
                  <Link href="/workshop" className="text-gray-600 hover:underline">Workshop</Link>
                  <span className="mx-2 text-gray-400">&gt;</span>
                  <span>{workshop.name || 'The Quiet Space'}</span>
                </div>
              </div>
              <div className="bg-white overflow-y-auto flex-1">
                <div className="space-y-4 sm:space-y-6 p-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">{workshop.name}</h1>
                    {workshop.type && <p className="text-lg text-yellow-600 font-medium mb-4">{workshop.type}</p>}
                  </div>
                  <div>
                    <div className="text-gray-600 text-sm leading-relaxed">
                      {workshop.description
                        ? workshop.description.split('\n').map((p, idx) => (
                            <p key={idx} className="mb-2">{p.trim() || <br />}</p>
                          ))
                        : <p>No description available.</p>}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-start gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Date & Time</p>
                        <p className="text-gray-600">
                          {workshop.event_date ? new Date(workshop.event_date).toLocaleString() : 'No date'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Location</p>
                        <p className="text-gray-600">{workshop.location || 'No location'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Duration</p>
                        <p className="text-gray-600">{workshop.duration || 'Not specified'}</p>
                      </div>
                    </div>
                  </div>
                  {scheduleItems.length > 0 && (
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Schedule</h2>
                      <div className="space-y-1">
                        {scheduleItems.map((item, idx) => (
                          <p key={idx} className="text-gray-600 text-sm">{item.trim()}</p>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="pt-2">
                    <button
                      onClick={openModal}
                      className="w-full bg-[#c8a961] hover:bg-[#b88c4e] text-white py-2 sm:py-3 px-4 sm:px-6 rounded-xl text-sm sm:text-base font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
                    >
                      Register Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-[#faf8f5] md:mt-22 mt-12 rounded-xl py-6 px-4">
            <div className="max-w-6xl mx-auto">
              {workshop.highlights?.length > 0 && (
                <div>
                  <h4 className="text-3xl font-semibold text-center text-gray-900 mb-6">
                    Workshop Highlights
                  </h4>
                  <div className="w-full h-px bg-gray-300 mb-12"></div>
                  <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {workshop.highlights.map((highlight, index) => (
                      <li 
                        key={index} 
                        className="bg-white rounded-xl p-6 shadow-sm flex items-start gap-3"
                      >
                        <span className="text-gray-600 leading-relaxed">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
          <section className="max-w-screen-xl mx-auto mt-8 px-4 sm:px-6">
            <div className="relative bg-white rounded-xl overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-8 px-4 sm:px-8">
                <div>
                  <h3 className="text-2xl font-semibold text-gray-900 mb-4">Why Join This Workshop?</h3>
                  <ul className="list-disc list-inside space-y-3 text-gray-700">
                    <li>Learn from experienced facilitators</li>
                    <li>Deepen your practice in a supportive environment</li>
                    <li>Connect with like-minded practitioners</li>
                    <li>Take home practical tools and techniques</li>
                  </ul>
                </div>
                <div className="flex items-center justify-center md:justify-end">
                  <div className="w-40 h-40 sm:w-48 sm:h-48">
                    <Image
                      src="/lotus.png"
                      alt="Lotus vector"
                      width={192}
                      height={192}
                      className="object-contain"
                      unoptimized={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
          {(workshop.included || workshop.not_included) && (
            <section className="w-full py-10 bg-white">
              <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 px-4 sm:px-8">
                {workshop.included && (
                  <div className="bg-[#faf8f5] p-8 shadow-none flex flex-col items-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">What&apos;s Included</h2>
                    <ul className="w-full space-y-6">
                      {workshop.included.split('\n').map((item, index) => (
                        <li key={index} className="flex items-center gap-4 border-b border-gray-200 pb-4">
                          <span className="text-lg text-gray-800">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {workshop.not_included && (
                  <div className="bg-[#faf8f5] p-8 shadow-none flex flex-col items-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">What&apos;s Not Included</h2>
                    <ul className="w-full space-y-6">
                      {workshop.not_included.split('\n').map((item, index) => (
                        <li key={index} className="flex items-center gap-4 border-b border-gray-200 pb-4">
                          <span className="text-lg text-gray-800">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
          {workshop.why_choose && (
            <section className="max-w-screen-xl mx-auto mt-4 px-4 sm:px-6">
              <div className="bg-white p-6 sm:p-8">
                <h3 className="text-3xl text-center font-semibold text-gray-900 mb-8">
                  Why Choose This Workshop?
                </h3>
                <div className="space-y-3 text-gray-700 text-sm sm:text-base">
                  {workshop.why_choose.split('\n').map((item, index) => (
                    <p key={index} className="m-0">{item}</p>
                  ))}
                </div>
              </div>
            </section>
          )}
          <div className="mt-6 sm:mt-8 border-t border-gray-200 pt-4 sm:pt-6">
            <div className="flex flex-row flex-nowrap border-b border-gray-200 mb-4 sm:mb-6 gap-2 sm:gap-4 overflow-x-auto">
              <button
                onClick={() => setActiveTab('teachers')}
                className={`px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                  activeTab === 'teachers'
                    ? 'border-yellow-500 text-yellow-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Facilitator Info
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                  activeTab === 'reviews'
                    ? 'border-yellow-500 text-yellow-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Reviews
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base font-medium border-b-2 transition-colors ${
                  activeTab === 'details'
                    ? 'border-yellow-500 text-yellow-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                FAQs
              </button>
            </div>
            <div className="space-y-4 sm:space-y-6 flex flex-col self-stretch h-full overflow-y-auto pr-2">
              {activeTab === 'teachers' && (
                <div className="space-y-4">
                  {workshop.teachers && workshop.teachers.length > 0 ? (
                    workshop.teachers.map((teacher, index) => (
                      <div
                        key={index}
                        className="flex bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                      >
                        <div className="w-1/6 h-48 bg-gray-200 flex-shrink-0">
                          <Image
                            src={teacher.image_url || teacherPlaceholder}
                            alt={teacher.name}
                            width={200}
                            height={192}
                            className="w-full h-full object-cover rounded-l-xl"
                            onError={(e) => (e.currentTarget.src = teacherPlaceholder)}
                          />
                        </div>
                        <div className="flex-1 p-4">
                          <h4 className="text-base font-semibold text-gray-900 mb-1">{teacher.name}</h4>
                          <p className="text-sm text-yellow-600 font-medium mb-2">{teacher.title}</p>
                          <p className="text-sm text-gray-600 mb-2 leading-relaxed">{teacher.description}</p>
                          <p className="text-sm text-gray-800">
                            <span className="font-medium">Focus areas:</span> {teacher.focus_areas}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 sm:py-8">
                      <p className="text-gray-500 text-sm sm:text-base">No facilitator information available.</p>
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between mb-2 gap-2">
                    <div className="flex gap-4 items-center w-full sm:w-auto">
                      <button
                        onClick={() => setShowForm(!showForm)}
                        className="bg-white border border-gray-200 rounded-xl px-4 sm:px-6 py-2 font-semibold text-gray-900 hover:bg-gray-50 transition-all shadow-sm"
                      >
                        {showForm ? 'Cancel' : 'Add Review'}
                      </button>
                      <button
                        className="bg-white border border-gray-200 rounded-xl px-4 sm:px-6 py-2 font-semibold text-gray-900 flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm"
                        onClick={() => setShowFilters((prev) => !prev)}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M6 7V5a2 2 0 012-2h8a2 2 0 012 2v2m-6 4v6m0 0l-2-2m2 2l2-2" />
                        </svg>
                        Filters
                      </button>
                    </div>
                  </div>
                  {showFilters && (
                    <div className="mb-4 p-4 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col gap-4">
                      <label className="font-semibold text-gray-700">Filter by rating:</label>
                      <select
                        className="border border-gray-300 rounded-lg p-2 w-40"
                        value={filterRating || ''}
                        onChange={(e) => setFilterRating(Number(e.target.value))}
                      >
                        <option value="">All Ratings</option>
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>{r} Stars</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {showForm && (
                    <div className="bg-gray-50 p-4 sm:p-6 rounded-xl border border-gray-200 space-y-3 sm:space-y-4">
                      <p className="text-gray-600 text-sm sm:text-base">
                        Reviews are submitted anonymously for non-logged-in users.
                      </p>
                      <select
                        value={newRating}
                        onChange={(e) => setNewRating(Number(e.target.value))}
                        className="w-full border border-gray-300 rounded-lg p-2 sm:p-3 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-yellow-400"
                      >
                        <option value={1}>1 Star</option>
                        <option value={2}>2 Stars</option>
                        <option value={3}>3 Stars</option>
                        <option value={4}>4 Stars</option>
                        <option value={5}>5 Stars</option>
                      </select>
                      <textarea
                        value={newReview}
                        onChange={(e) => setNewReview(e.target.value)}
                        placeholder="Your Review"
                        className="w-full border border-gray-300 rounded-lg p-2 sm:p-3 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-yellow-400 h-24 sm:h-32"
                      />
                      <button
                        onClick={handleSubmitReview}
                        className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white py-2 sm:py-3 px-4 sm:px-6 rounded-xl text-sm sm:text-base font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
                      >
                        Submit Review
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
                    {reviews.length > 0 ? (
                      reviews
                        .filter((rev) => !filterRating || rev.rating === filterRating)
                        .map((rev, idx) => (
                          <div
                            key={idx}
                            className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between min-h-[180px]"
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="flex text-yellow-500 text-base">
                                {[...Array(Math.floor(rev.rating))].map((_, i) => (
                                  <svg key={i} className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.18c.969 0 1.371 1.24.588 1.81l-3.388 2.462a1 1 0 00-.364 1.118l1.287 3.967c.3.921-.755 1.688-1.54 1.118l-3.388-2.462a1 1 0 00-1.175 0l-3.388 2.462c-.784.57-1.838-.197-1.539-1.118l1.287-3.967a1 1 0 00-.364-1.118L2.174 9.394c-.783-.57-.38-1.81.588-1.81h4.18a1 1 0 00.95-.69l1.286-3.967z" />
                                  </svg>
                                ))}
                              </div>
                              <span className="font-semibold text-gray-900 ml-2">{rev.user_name}</span>
                              <span className="ml-auto text-gray-400 cursor-pointer" title="More options">…</span>
                            </div>
                            <div className="text-gray-700 text-base mb-2">{rev.review}</div>
                            <div className="text-xs text-gray-500 mt-auto">
                              Posted on {new Date(rev.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="text-center py-6 sm:py-8 col-span-2">
                        <p className="text-gray-500 text-sm sm:text-base">No reviews available yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'details' && (
                <div className="space-y-6">
                  {workshop.faqs && workshop.faqs.length > 0 ? (
                    workshop.faqs.map((category, categoryIndex) => (
                      <div key={categoryIndex} className="bg-white rounded-xl border border-gray-100 shadow-sm">
                        <div className="p-4 sm:p-6">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">{category.category}</h4>
                          <div className="space-y-3">
                            {category.faqs && category.faqs.length > 0 ? (
                              category.faqs.map((faq, faqIndex) => (
                                <div key={faqIndex} className="border-b border-gray-200 last:border-b-0 pb-3 last:pb-0">
                                  <button
                                    onClick={() => toggleFaq(categoryIndex, faqIndex)}
                                    className="w-full flex justify-between items-center py-2 text-left focus:outline-none"
                                  >
                                    <span className="text-sm sm:text-base font-medium text-gray-800 pr-4">
                                      {faq.question}
                                    </span>
                                    <span className="text-gray-400 flex-shrink-0">
                                      {expandedFaqs[`${categoryIndex}-${faqIndex}`] ? (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                      ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                      )}
                                    </span>
                                  </button>
                                  {expandedFaqs[`${categoryIndex}-${faqIndex}`] && (
                                    <div className="mt-2 py-3 px-2 text-gray-700 text-sm sm:text-base bg-gray-50 rounded">
                                      {faq.answer}
                                    </div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <p className="text-gray-500 text-sm">No FAQs available for this category.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 sm:py-8">
                      <p className="text-gray-500 text-sm sm:text-base">No FAQs available for this workshop.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <section className="max-w-screen-xl rounded-lg mb-6 bg-[#faf8f5] mx-auto mt-8 px-4 sm:px-6">
            <div className="p-6 sm:p-8">
              <h3 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-4 text-center">Cancellation Policy</h3>
              <p className="text-gray-700 text-sm sm:text-base mb-4">
                At <strong>The Quiet Space</strong>, every retreat is prepared with great care and love. Because our retreat spaces are extremely limited, each booking is significant. For this reason, we follow a <strong>non-refundable policy</strong> on all reservations.
              </p>
              <p className="text-gray-700 text-sm sm:text-base mb-6">
                We kindly ask you to confirm your plans before securing your place, as once registered, your booking is considered final. This allows us to maintain the quality and exclusivity of the retreat experience for all participants.
              </p>
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Important Notes</h4>
              <ol className="list-decimal list-inside text-gray-700 space-y-3 mb-6 text-sm sm:text-base">
                <li>
                  <strong>All bookings are non-refundable</strong>, regardless of the reason for cancellation.
                  <div className="mt-2 ml-4 space-y-1 text-gray-700">
                    <div>a. <strong>Transfer your booking</strong> to another person (a friend, family member, or colleague).</div>
                    <div>b. <strong>Request a date change</strong> (subject to availability and retreat schedule).</div>
                  </div>
                </li>
                <li>
                  In rare cases of <strong>force majeure</strong> (natural disasters, government restrictions, or unforeseen events beyond our control), The Quiet Space reserves the right to reschedule or provide an alternative option.
                </li>
              </ol>
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Force Majeure</h4>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 text-sm sm:text-base">
                <li>
                  The Quiet Space reserves the right to modify or cancel bookings in the event of unforeseen circumstances or force majeure situations that are beyond our control.
                </li>
                <li>
                  In such cases, guests will be notified promptly, and alternative options or a refund will be provided at our discretion.
                </li>
              </ol>
            </div>
          </section>
          <button
            onClick={openModal}
            className="w-full max-w-screen-xl mb-12 md:mb-22 mx-auto block bg-[#c8a961] hover:bg-[#b88c4e] text-white py-2 sm:py-3 px-4 sm:px-6 rounded-xl text-sm sm:text-base font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
          >
            Register Now
          </button>
          {showBookingForm && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-900/30 backdrop-blur-md">
              <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-2xl space-y-4 sm:space-y-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {formError && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-lg text-center font-medium text-sm">
                    {formError}
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-semibold text-gray-900">Register for Workshop</h3>
                  <button
                    onClick={closeModal}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div className="flex gap-4 mb-4">
                  <label className="flex items-center">
                    <input 
                      type="radio" 
                      name="programType"
                      value="retreat"
                      checked={selectedProgramType === 'retreat'}
                      onChange={(e) => {
                        setSelectedProgramType(e.target.value);
                        setWellnessProgram(''); // Reset selection when type changes
                      }}
                      className="mr-2" 
                    />
                    Retreat
                  </label>
                  <label className="flex items-center">
                    <input 
                      type="radio" 
                      name="programType"
                      value="workshop"
                      checked={selectedProgramType === 'workshop'}
                      onChange={(e) => {
                        setSelectedProgramType(e.target.value);
                        setWellnessProgram(''); // Reset selection when type changes
                      }}
                      className="mr-2" 
                    />
                    Workshop
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Wellness Program</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={wellnessProgram}
                      onChange={e => setWellnessProgram(e.target.value)}
                      disabled={loadingPrograms}
                    >
                      <option value="">
                        {loadingPrograms ? 'Loading programs...' : 'Select'}
                      </option>
                      {wellnessPrograms.map((prog) => (
                        <option key={prog} value={prog}>{prog}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Destination</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                    >
                      <option value="">Select</option>
                      {destinations.map((dest) => (
                        <option key={dest} value={dest}>{dest}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Accommodation Options</label>
                  <div className="flex flex-wrap gap-4">
                    {accommodationOptions.map(opt => (
                      <label key={opt} className="flex items-center">
                        <input
                          type="radio"
                          name="accommodation"
                          value={opt}
                          checked={accommodation === opt}
                          onChange={e => setAccommodation(e.target.value)}
                          className="mr-2"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Number of Persons</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={numPersons}
                      onChange={e => setNumPersons(e.target.value)}
                    >
                      <option value="">Select</option>
                      {numberOfPersons.map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Country</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={country}
                      onChange={e => setCountry(e.target.value)}
                    >
                      <option value="">Select</option>
                      {countries.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Price</label>
                  <input
                    type="text"
                    value={`₹${(workshop.price || 500) * (numPersons || 1)} per ${numPersons || 1} person${numPersons > 1 ? 's' : ''}`}
                    className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-100"
                    disabled
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={e => setAgreed(e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-600">I agree to the terms and conditions</span>
                </div>
                <p className="text-xs text-gray-500">
                  Please note that the prices listed are exclusive of applicable taxes (VAT)
                </p>
                <button
                  onClick={handleBookAndPay}
                  disabled={formLoading}
                  className={`w-full bg-[#c1a050] hover:bg-[#b88c4e] text-white py-2.5 rounded-lg font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all ${formLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {formLoading ? 'Processing...' : 'Pay and Register'}
                </button>
                <button
                  onClick={closeModal}
                  disabled={formLoading}
                  className="w-full bg-gray-200 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-gray-300 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  function toggleFaq(categoryIndex, faqIndex) {
    setExpandedFaqs((prev) => ({
      ...prev,
      [`${categoryIndex}-${faqIndex}`]: !prev[`${categoryIndex}-${faqIndex}`],
    }));
  }

  async function handleSubmitReview() {
    if (!newReview) {
      alert('Please provide a review.');
      return;
    }
    try {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          workshop_id: id,
          user_name: name || 'Anonymous',
          rating: newRating,
          review: newReview,
        })
        .select('id, user_name, rating, review, created_at')
        .single();
      if (error) {
        console.error('Supabase review insert error:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
        });
        throw error;
      }
      setReviews([data, ...reviews]);
      setShowForm(false);
      setNewRating(5);
      setNewReview('');
    } catch (error) {
      console.error('Error submitting review:', { message: error.message, stack: error.stack });
      alert('Failed to submit review. Please try again.');
    }
  }
};

export default WorkshopDetails;
