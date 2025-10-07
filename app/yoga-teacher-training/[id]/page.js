
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabse";

export default function TrainingProgramDetails() {
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [wellnessProgram, setWellnessProgram] = useState("");
  const [accommodation, setAccommodation] = useState("");
  const [date, setDate] = useState("");
  const [country, setCountry] = useState("");
  const [destination, setDestination] = useState("");
  const [numPersons, setNumPersons] = useState("");
  const [agreed, setAgreed] = useState(false);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const { id } = useParams();
  const router = useRouter();

  const mainPlaceholder = "https://via.placeholder.com/800x500?text=Main+Image+Not+Found";

  const wellnessPrograms = [
    "Yoga Teacher Training",
    "Meditation Program",
    "Detox Program",
  ];
  const accommodationOptions = [
    "Single",
    "Double",
    "Triple",
    "Non Residential",
    "Online",
  ];
  const countries = [
    "India",
    "United States",
    "United Kingdom",
    "Australia",
    "Canada",
    "Germany",
    "France",
    "Other",
  ];
  const numberOfPersons = Array.from({ length: 10 }, (_, i) => i + 1);

  const destinations = program?.location ? [program.location] : [];

  useEffect(() => {
    const fetchProgram = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("training_programs")
          .select("*")
          .eq("id", id)
          .single();
        if (error) {
          console.error("Supabase fetch program error:", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          });
          throw error;
        }
        if (!data) {
          throw new Error("Program not found");
        }
        console.log("Fetched program:", data); // Debug: Log fetched data
        setProgram(data);
        setError(null);
      } catch (err) {
        console.error("Error fetching program:", {
          message: err.message,
          stack: err.stack,
        });
        setError(err.message || "Failed to fetch program details");
        router.push("/yoga-teacher-training");
      } finally {
        setLoading(false);
      }
    };
    fetchProgram();

    document.body.style.background = "#ffffff";
    return () => {
      document.body.style.background = "";
    };
  }, [id, router]);

  const getImageUrl = (imagePath) => {
    if (!imagePath) {
      console.warn("Image path is empty, using placeholder");
      return mainPlaceholder;
    }
    const url = `${supabaseUrl}/storage/v1/object/public/${imagePath}`;
    console.log("Constructed image URL:", url); // Debug: Log constructed URL
    return url;
  };

  const handleBookAndPay = async () => {
    if (!name || !email || !phone || !wellnessProgram || !accommodation || !date || !country || !destination || !numPersons || !agreed) {
      setFormError("Please fill all fields and agree to the terms.");
      console.error("Validation failed:", {
        name,
        email,
        phone,
        wellnessProgram,
        accommodation,
        date,
        country,
        destination,
        numPersons,
        agreed,
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setFormError("Please enter a valid email address.");
      console.error("Invalid email:", email);
      return;
    }

    // Validate phone format
    const phoneRegex = /^\+?\d{10,15}$/;
    if (!phoneRegex.test(phone)) {
      setFormError("Please enter a valid phone number (10-15 digits).");
      console.error("Invalid phone:", phone);
      return;
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      setFormError("Please enter a valid date (YYYY-MM-DD).");
      console.error("Invalid date:", date);
      return;
    }

    setFormLoading(true);
    try {
      const price = program.price || 500;
      const totalAmount = price * parseInt(numPersons) * 100; // Convert to paise for Razorpay

      // Generate a short, unique receipt (max 40 characters)
      const shortId = id.split("-")[0]; // First 8 characters of UUID
      const timestamp = Date.now().toString().slice(-6); // Last 6 digits of timestamp
      const receipt = `tp_${shortId}_${timestamp}`; // e.g., tp_12345678_123456

      // Create Razorpay order
      console.log("Creating Razorpay order with:", {
        amount: totalAmount,
        currency: "INR",
        receipt,
      });
      const response = await fetch("/api/create-razorpay-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: totalAmount,
          currency: "INR",
          receipt,
        }),
      });

      const order = await response.json();
      console.log("Razorpay order response:", order);
      if (response.status !== 200) {
        throw new Error(order.error || `Failed to create payment order: ${response.statusText}`);
      }

      // Load Razorpay script dynamically
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);

      script.onload = () => {
        console.log("Razorpay script loaded successfully");
        const options = {
          key: "rzp_test_cxGOOUFzSyzr48", // Razorpay Test Key ID
          amount: order.amount,
          currency: order.currency,
          name: "The Quiet Space",
          description: `Registration for ${program.title}`,
          order_id: order.id,
          handler: async function (response) {
            console.log("Payment successful:", response);
            try {
              // Prepare registration data matching the table schema
              const registrationData = {
                program_id: id,
                name,
                email,
                phone,
                payment_status: "completed",
                amount: totalAmount / 100, // Convert back to INR
                wellness_program: wellnessProgram,
                accommodation,
                date,
                country,
                destination,
                number_of_persons: parseInt(numPersons),
              };
              console.log("Saving registration to Supabase:", registrationData);

              // Insert into Supabase
              const { data, error: bookingError } = await supabase
                .from("training_program_registrations")
                .insert([registrationData])
                .select()
                .single();

              if (bookingError) {
                console.error("Supabase insert error:", {
                  message: bookingError.message,
                  code: bookingError.code,
                  details: bookingError.details,
                  hint: bookingError.hint,
                });
                throw new Error(`Supabase insert failed: ${bookingError.message || "Unknown error"}`);
              }

              console.log("Supabase insert successful:", data);
              alert("Registration and payment successful!");
              setShowBookingForm(false);
              setName("");
              setEmail("");
              setPhone("");
              setWellnessProgram("");
              setAccommodation("");
              setDate("");
              setCountry("");
              setDestination("");
              setNumPersons("");
              setAgreed(false);
              setFormError(null);
            } catch (error) {
              console.error("Registration error:", {
                message: error.message,
                stack: error.stack,
                code: error.code,
                details: error.details,
                hint: error.hint,
              });
              setFormError(
                `Failed to save registration: ${error.message || "Unknown error"}. Please contact support.`
              );
            }
          },
          prefill: {
            name,
            email,
            contact: phone,
          },
          theme: {
            color: "#c8a961",
          },
        };

        console.log("Opening Razorpay modal with options:", options);
        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", function (response) {
          console.error("Payment failed:", {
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
        console.error("Failed to load Razorpay script");
        setFormError("Failed to load payment gateway. Please check your internet connection and try again.");
        setFormLoading(false);
      };
    } catch (error) {
      console.error("Registration error:", {
        message: error.message,
        stack: error.stack,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      setFormError(error.message || "Failed to complete registration. Please try again.");
      setFormLoading(false);
    }
  };

  const openModal = () => {
    setName("");
    setEmail("");
    setPhone("");
    setWellnessProgram("");
    setAccommodation("");
    setDate("");
    setCountry("");
    setDestination("");
    setNumPersons("");
    setAgreed(false);
    setFormError(null);
    setShowBookingForm(true);
  };

  const closeModal = () => {
    setShowBookingForm(false);
  };

  const allImages = program?.image_url ? [getImageUrl(program.image_url)] : [mainPlaceholder];

  const handlePrevImage = () =>
    setCurrentImageIndex((prev) =>
      prev === 0 ? allImages.length - 1 : prev - 1
    );
  const handleNextImage = () =>
    setCurrentImageIndex((prev) =>
      prev === allImages.length - 1 ? 0 : prev + 1
    );

  const defaultIncludedItems = [
    "Comfortable stay in serene surroundings",
    "Nourishing vegetarian/vegan meals",
    "Daily yoga, meditation & mindfulness",
    "Guided workshops & reflective practices",
  ];

  const defaultNotIncludedItems = [
    "Airfare / travel to program location",
    "Optional excursions",
    "Personal spa treatments or therapies",
    "Personal expenses & shopping",
  ];

  const includedItems = program?.whats_included
    ? program.whats_included.split("\n").filter((i) => i.trim())
    : defaultIncludedItems;

  const notIncludedItems = program?.whats_not_included
    ? program.whats_not_included.split("\n").filter((i) => i.trim())
    : defaultNotIncludedItems;

  const courseHighlights = program?.course_highlights
    ? program.course_highlights.split("\n").filter((i) => i.trim())
    : [
        "Yoga Philosophy & Foundations",
        "Yoga Postures & Variations",
        "Anatomy & Fascia Science",
        "Subtle Energy & Prana",
        "Teaching Methodology",
      ];

  const whatYouTakeHome = program?.what_you_take_home
    ? program.what_you_take_home.split("\n").filter((i) => i.trim())
    : [
        "Confidence to lead yoga classes",
        "A deep personal yoga practice",
        "Tools to balance body, mind & energy",
        "Globally recognized certification",
        "A transformative experience",
      ];

  const cancellationPolicy = program?.cancellation_policy
    ? program.cancellation_policy.split("\n").filter((i) => i.trim())
    : [
        "At The Quiet Space, every program is prepared with great care and love. Because our training spaces are extremely limited, each booking is significant. For this reason, we follow a non-refundable policy on all reservations.",
        "We kindly ask you to confirm your plans before securing your place, as once registered, your booking is considered final. This allows us to maintain the quality and exclusivity of the training experience for all participants.",
        "Important Notes:\n  a. All bookings are non-refundable, regardless of the reason for cancellation.\n    i. Transfer your booking to another person (a friend, family member, or colleague).\n    ii. Request a date change (subject to availability and program schedule).\n  b. In rare cases of force majeure (natural disasters, government restrictions, or unforeseen events beyond our control), The Quiet Space reserves the right to reschedule or provide an alternative option.",
        "Force Majeure:\n  a. The Quiet Space reserves the right to modify or cancel bookings in the event of unforeseen circumstances or force majeure situations that are beyond our control.\n  b. In such cases, guests will be notified promptly, and alternative options or a refund will be provided at our discretion.",
      ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-sm sm:text-base">Loading program details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Program Not Found</h2>
          <p className="text-sm sm:text-base">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen">
      <section className="h-screen sm:h-[70vh] lg:h-[80vh] w-full overflow-hidden relative -mt-20 sm:-mt-16 md:-mt-20 lg:-mt-24">
        <div className="absolute inset-0">
          <Image
            src="/Frame 1410119540(1).png"
            alt="Hero background"
            fill={true}
            className="object-cover object-center"
            unoptimized={true}
            priority={true}
            sizes="100vw"
          />
        </div>
        <div className="absolute inset-0 z-10 mt-30 flex items-center justify-center px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="prose prose-base sm:prose-lg text-white/90 leading-relaxed">
              <h2 className="text-3xl font-semibold text-black mb-6 sm:mb-8 leading-tight">
                {program.title}
              </h2>
              <p className="mb-3 sm:mb-4 text-2xl text-black font-light">
                Deepen your practice. Expand your teaching. Transform in paradise
              </p>
              <h2 className="text-xl font-semibold text-black mb-6 sm:mb-8 leading-tight">
                {program.duration && program.certification
                  ? `${program.duration} | ${program.certification}`
                  : program.duration || program.certification || "Details TBD"}
              </h2>
            </div>
          </div>
          </div>
        </section>

      <div className="min-h-screen bg-white md:mt-24 mt-20">
        <div className="max-w-screen-xl mx-auto px-0 py-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:h-[700px]">
            <div className="space-y-3 sm:space-y-4 flex flex-col h-full lg:h-[700px]">
              <div className="relative w-full flex-1 rounded-xl overflow-hidden shadow-lg bg-gray-200">
                <Image
                  key={currentImageIndex}
                  src={allImages[currentImageIndex]}
                  alt={`${program.title} - Image ${currentImageIndex + 1}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 500px"
                  style={{ objectFit: "cover" }}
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
            </div>
            <div className="flex flex-col h-full lg:h-[700px]">
              <div className="bg-white overflow-hidden flex-1">
                <div className="space-y-4 sm:space-y-6 p-4">
                  <div>
                    <div className="text-gray-700 text-lg leading-relaxed">
                      {program.description
                        ? program.description.split("\n").map((para, index) => (
                            <p key={index} className="mb-3">
                              {para}
                            </p>
                          ))
                        : <p className="mb-3">No description available.</p>}
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2 sm:mb-3">
                      Training Details
                    </h2>
                    <div className="space-y-2 text-lg text-gray-700">
                      <div>
                        <span className="font-semibold">Location:</span>{" "}
                        {program.location || "Location TBD"}
                      </div>
                      <div>
                        <span className="font-semibold">Duration:</span>{" "}
                        {program.duration || "Duration TBD"}
                      </div>
                      <div>
                        <span className="font-semibold">Certification:</span>{" "}
                        {program.certification || "Certification TBD"}
                      </div>
                      <div>
                        <span className="font-semibold">Price:</span>{" "}
                        {program.price ? `₹${program.price.toFixed(2)}` : "Price TBD"}
                      </div>
                    </div>
                  </div>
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
          <section className="rounded-lg max-w-screen bg-[#faf8f5] mt-8">
            <div className="max-w-screen mx-auto px-4 sm:px-6">
              <div className="relative rounded-xl overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-8 px-4 sm:px-8">
                  <div>
                    <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                      Why {program.title} at The Quiet Space?
                    </h3>
                    <ul className="list-inside space-y-3 text-gray-700">
                      <li>✔ Learn the art of stillness, alignment & mindfulness</li>
                      <li>✔ Yoga Alliance accredited training – teach worldwide</li>
                      <li>✔ Practice in a serene location</li>
                      <li>✔ Guided by experienced international teachers</li>
                      <li>✔ Small group training for personal attention</li>
                    </ul>
                  </div>
                  <div className="flex items-center justify-center md:justify-end">
                    <div className="w-40 h-40 sm:w-48 sm:h-48">
                      <Image
                        src="/Group 4285.png"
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
              </div>
            </section>
          <section className="py-12 sm:py-16 md:py-20 lg:py-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12 sm:mb-16">
                <h2 className="text-3xl font-semibold text-gray-900 mb-4">
                  Course Highlights
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-10 md:gap-12">
                {courseHighlights.map((highlight, index) => (
                  <div key={index} className="text-center group">
                    <div className="relative mb-4 sm:mb-6 mx-auto">
                      <div className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 mx-auto rounded-full overflow-hidden shadow-lg group-hover:shadow-xl transition-shadow duration-300">
                        <Image
                          src="/new1.png"
                          alt={`Highlight ${index + 1}`}
                          width={256}
                          height={256}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm sm:text-base lg:text-lg">
                      {highlight}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="rounded-lg max-w-screen bg-[#faf8f5] mt-8">
            <div className="max-w-screen mx-auto px-4 sm:px-6">
              <div className="relative rounded-xl overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-8 px-4 sm:px-8">
                  <div>
                    <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                      What You&apos;ll Take Home
                    </h3>
                    <ul className="list-inside space-y-3 text-gray-700">
                      {whatYouTakeHome.map((item, index) => (
                        <li key={index}>✔ {item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center justify-center md:justify-end">
                    <div className="w-40 h-40 sm:w-48 sm:h-48">
                      <Image
                        src="/Group 4285.png"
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
              </div>
            </section>
          <section className="w-full py-10 bg-white">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 px-4 sm:px-8">
              <div className="bg-[#faf8f5] p-8 shadow-none flex flex-col items-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
                  What&apos;s Included
                </h2>
                <ul className="w-full space-y-6">
                  {includedItems.map((item, index) => (
                    <li key={index} className="flex items-center gap-4 border-b border-gray-200 pb-4">
                      <span className="inline-block w-8 h-8">
                        <img
                          src={
                            index === 0 ? "/ion_bed-outline.png" :
                            index === 1 ? "/healthicons_hot-meal-outline-24px.png" :
                            index === 2 ? "/hugeicons_yoga-02.png" :
                            "/famicons_book-outline.png"
                          }
                          alt={`${item} Icon`}
                          className="w-8 h-8"
                        />
                      </span>
                      <span className="text-lg text-gray-800">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-[#faf8f5] p-8 shadow-none flex flex-col items-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
                  What&apos;s Not Included
                </h2>
                <ul className="w-full space-y-6">
                  {notIncludedItems.map((item, index) => (
                    <li key={index} className="flex items-center gap-4 border-b border-gray-200 pb-4">
                      <span className="inline-block w-8 h-8">
                        <img
                          src={
                            index === 0 ? "/mynaui_aeroplane.png" :
                            index === 1 ? "/solar_walking-bold.png" :
                            index === 2 ? "/streamline_travel-places-hot-spring-relax-location-outdoor-recreation-spa.png" :
                            "/mynaui_shopping-bag.png"
                          }
                          alt={`${item} Icon`}
                          className="w-8 h-8"
                        />
                      </span>
                      <span className="text-lg text-gray-800">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          <section className="max-w-screen-xl mx-auto mt-4 px-4 sm:px-6">
            <div className="bg-white p-6 sm:p-8">
              <h3 className="text-3xl text-center font-semibold text-gray-900 mb-8">
                Why Choose The Quiet Space?
              </h3>
              <ul className="list-disc list-inside space-y-3 text-gray-700 text-sm sm:text-base">
                <li>Expert international facilitators with decades of experience in healing and yoga.</li>
                <li>A <strong>tailor-made program</strong> designed around your individual needs.</li>
                <li>A unique combination of <strong>mindfulness, therapeutic practices, and serene energy</strong>.</li>
                <li>Small-group setting for intimacy, attention, and personal growth.</li>
              </ul>
              <p className="mt-4 text-gray-700 text-sm sm:text-base">
                This isn&apos;t just a training—it&apos;s an <strong>awakening of your inner light.</strong>
              </p>
            </div>
          </section>
          <section className="max-w-screen-xl rounded-lg mb-6 bg-[#faf8f5] mx-auto mt-8 px-4 sm:px-6">
            <div className="p-6 sm:p-8">
              <h3 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-4 text-center">
                Cancellation Policy
              </h3>
              {cancellationPolicy.map((paragraph, index) => (
                <p key={index} className="text-gray-700 text-sm sm:text-base mb-4">
                  {paragraph.startsWith("Important Notes:") || paragraph.startsWith("Force Majeure:") ? (
                    <>
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">
                        {paragraph.split(":")[0]}
                      </h4>
                      <ol className="list-decimal list-inside text-gray-700 space-y-2 text-sm sm:text-base">
                        {paragraph.split("\n").slice(1).map((item, idx) => (
                          <li key={idx}>
                            {item.startsWith("  ") ? (
                              <div className="ml-4">
                                {item.trim().startsWith("i.") || item.trim().startsWith("ii.") ? (
                                  item.trim()
                                ) : (
                                  item.trim().split(". ").map((subItem, subIdx) => (
                                    <div key={subIdx} className="mt-2">
                                      {subItem}
                                    </div>
                                  ))
                                )}
                              </div>
                            ) : (
                              item
                            )}
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    paragraph
                  )}
                </p>
              ))}
            </div>
          </section>
          <button
            onClick={openModal}
            className="w-full max-w-screen-xl mb-12 mx-auto block bg-[#c8a961] hover:bg-[#b88c4e] text-white py-3 px-6 rounded-xl font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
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
                  <h3 className="text-xl font-semibold text-gray-900">Register for Training Program</h3>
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
                    <input type="radio" checked readOnly className="mr-2" />
                    Training Program
                  </label>
                  <label className="flex items-center">
                    <input type="radio" disabled className="mr-2" />
                    Workshop
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Wellness Program</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={wellnessProgram}
                      onChange={(e) => setWellnessProgram(e.target.value)}
                    >
                      <option value="">Select</option>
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
                      onChange={(e) => setDestination(e.target.value)}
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
                    {accommodationOptions.map((opt) => (
                      <label key={opt} className="flex items-center">
                        <input
                          type="radio"
                          name="accommodation"
                          value={opt}
                          checked={accommodation === opt}
                          onChange={(e) => setAccommodation(e.target.value)}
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
                      onChange={(e) => setName(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Number of Persons</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={numPersons}
                      onChange={(e) => setNumPersons(e.target.value)}
                    >
                      <option value="">Select</option>
                      {numberOfPersons.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Country</label>
                    <select
                      className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    >
                      <option value="">Select</option>
                      {countries.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Price</label>
                  <input
                    type="text"
                    value={`₹${(program.price || 500) * (numPersons || 1)} per ${numPersons || 1} person${numPersons > 1 ? "s" : ""}`}
                    className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-100"
                    disabled
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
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
                  className={`w-full bg-[#c1a050] hover:bg-[#b88c4e] text-white py-2.5 rounded-lg font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all ${formLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  {formLoading ? "Processing..." : "Pay and Register"}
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
}
