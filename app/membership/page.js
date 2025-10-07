"use client";
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Script from 'next/script';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Page() {
  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '',
    gender: '',
    phone: '',
    email: '',
    address: '',
    emergencyContactPhone: '',
    emergencyContactRelationship: '',
    medicalConditions: 'No',
    onMedication: 'No',
    membershipPlan: 'Monthly',
    preferredClassTime: '',
    modeOfParticipation: 'In-Studio',
    participationConsent: false,
    etiquetteConsent: false,
    notificationConsent: false,
    mediaConsent: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const prices = {
    Monthly: 50000, // ₹500
    Quarterly: 135000, // ₹1350
    'Half-Yearly': 250000, // ₹2500
    Yearly: 450000, // ₹4500
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.participationConsent || !formData.etiquetteConsent) {
      setError('Please agree to participation and etiquette terms.');
      return;
    }
    if (!formData.membershipPlan) {
      setError('Please select a membership plan.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Create Razorpay order
      const response = await fetch('/api/create-razorpay-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: prices[formData.membershipPlan],
          currency: 'INR',
          receipt: `receipt_${Date.now()}`,
        }),
      });

      const orderData = await response.json();
      if (response.status !== 200) {
        throw new Error(orderData.error || 'Failed to create order');
      }

      // Initialize Razorpay checkout
      const options = {
        key: 'rzp_test_cxGOOUFzSyzr48',
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.id,
        name: 'Yoga Membership',
        description: `Membership: ${formData.membershipPlan}`,
        handler: async function (response) {
          try {
            // Save to Supabase
            const { error } = await supabase
              .from('memberships')
              .insert([
                {
                  full_name: formData.fullName,
                  email: formData.email,
                  phone: formData.phone,
                  address: formData.address,
                  emergency_contact_phone: formData.emergencyContactPhone,
                  emergency_contact_relationship: formData.emergencyContactRelationship,
                  health_conditions: `Conditions: ${formData.medicalConditions}, Medication: ${formData.onMedication}, Mode: ${formData.modeOfParticipation}`,
                  preferred_class_times: formData.preferredClassTime ? [formData.preferredClassTime] : [],
                  date_of_birth: formData.dateOfBirth,
                  gender: formData.gender,
                  payment_consent: true,
                  terms_consent: formData.etiquetteConsent,
                  newsletter_consent: formData.notificationConsent,
                  membership_plan: formData.membershipPlan,
                  payment_id: response.razorpay_payment_id,
                  order_id: response.razorpay_order_id,
                  payment_status: 'completed',
                  membership_status: 'active',
                  start_date: new Date().toISOString().split('T')[0],
                },
              ]);

            if (error) throw error;
            setSuccess('Membership registered successfully!');
            setFormData({
              fullName: '',
              dateOfBirth: '',
              gender: '',
              phone: '',
              email: '',
              address: '',
              emergencyContactPhone: '',
              emergencyContactRelationship: '',
              medicalConditions: 'No',
              onMedication: 'No',
              membershipPlan: 'Monthly',
              preferredClassTime: '',
              modeOfParticipation: 'In-Studio',
              participationConsent: false,
              etiquetteConsent: false,
              notificationConsent: false,
              mediaConsent: false,
            });
          } catch (err) {
            setError('Failed to save membership: ' + err.message);
          }
        },
        prefill: {
          name: formData.fullName,
          email: formData.email,
          contact: formData.phone,
        },
        theme: {
          color: '#c1a050',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <section className="relative h-[55vh] sm:h-[70vh] lg:h-[75vh] w-full overflow-hidden">
        <div className="absolute inset-0">
          <div
            className="w-full h-full bg-cover bg-center bg-no-repeat scale-100 transition-transform duration-1000 ease-out"
            style={{
              backgroundImage: `url('/Desktop - 29(1).png')`,
            }}
          />
          <div className="absolute inset-0" />
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl text-center font-semibold mb-4">
            Membership Sign-Up Form
          </h2>
          <form
            id="membership-form"
            onSubmit={handleSubmit}
            className="max-w-3xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {/* Personal Details */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2">Personal Details</h3>
            </div>
            <div className="col-span-1">
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-gray-700"
              >
                Full Name
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="dateOfBirth"
                className="block text-sm font-medium text-gray-700"
              >
                Date of Birth (mm/dd/yyyy)
              </label>
              <input
                type="date"
                id="dateOfBirth"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="gender"
                className="block text-sm font-medium text-gray-700"
              >
                Gender
              </label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
            <div className="col-span-1">
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700"
              >
                Phone Number
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="address"
                className="block text-sm font-medium text-gray-700"
              >
                Address
              </label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
                rows="3"
              />
            </div>

            {/* Emergency Contact */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Emergency Contact</h3>
            </div>
            <div className="col-span-1">
              <label
                htmlFor="emergencyContactPhone"
                className="block text-sm font-medium text-gray-700"
              >
                Contact Number
              </label>
              <input
                type="tel"
                id="emergencyContactPhone"
                name="emergencyContactPhone"
                value={formData.emergencyContactPhone}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="emergencyContactRelationship"
                className="block text-sm font-medium text-gray-700"
              >
                Relationship
              </label>
              <input
                type="text"
                id="emergencyContactRelationship"
                name="emergencyContactRelationship"
                value={formData.emergencyContactRelationship}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>

            {/* Health Information */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Health Information</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">
                Any existing medical conditions?
              </label>
              <div className="mt-1 flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="medicalConditions"
                    value="Yes"
                    checked={formData.medicalConditions === 'Yes'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Yes</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="medicalConditions"
                    value="No"
                    checked={formData.medicalConditions === 'No'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">No</span>
                </label>
              </div>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="block text-sm font-medium text-gray-700">
                Are you currently on medication?
              </label>
              <div className="mt-1 flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="onMedication"
                    value="Yes"
                    checked={formData.onMedication === 'Yes'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Yes</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="onMedication"
                    value="No"
                    checked={formData.onMedication === 'No'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">No</span>
                </label>
              </div>
            </div>

            {/* Membership Plan */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Select membership type?</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="membershipPlan"
                    value="Monthly"
                    checked={formData.membershipPlan === 'Monthly'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Monthly (₹500)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="membershipPlan"
                    value="Quarterly"
                    checked={formData.membershipPlan === 'Quarterly'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Quarterly (₹1350)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="membershipPlan"
                    value="Half-Yearly"
                    checked={formData.membershipPlan === 'Half-Yearly'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Half-Yearly (₹2500)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="membershipPlan"
                    value="Yearly"
                    checked={formData.membershipPlan === 'Yearly'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Yearly (₹4500)</span>
                </label>
              </div>
            </div>

            {/* Preferred Class Timing */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Preferred Class Timing</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label
                htmlFor="preferredClassTime"
                className="block text-sm font-medium text-gray-700"
              >
                Select Preferred Class Time
              </label>
              <select
                id="preferredClassTime"
                name="preferredClassTime"
                value={formData.preferredClassTime}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              >
                <option value="">Select a time</option>
                <option value="Morning (6-9 AM)">Morning (6-9 AM)</option>
                <option value="Midday (11 AM-2 PM)">Midday (11 AM-2 PM)</option>
                <option value="Evening (5-8 PM)">Evening (5-8 PM)</option>
                <option value="Weekend Only">Weekend Only</option>
              </select>
            </div>

            {/* Mode of Participation */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Mode of Participation</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="modeOfParticipation"
                    value="In-Studio"
                    checked={formData.modeOfParticipation === 'In-Studio'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">In-Studio</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="modeOfParticipation"
                    value="Online"
                    checked={formData.modeOfParticipation === 'Online'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Online</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="modeOfParticipation"
                    value="Hybrid"
                    checked={formData.modeOfParticipation === 'Hybrid'}
                    onChange={handleChange}
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Hybrid</span>
                </label>
              </div>
            </div>

            {/* Payment Integration */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Payment Integration</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Razorpay"
                    checked
                    disabled
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700">Razorpay</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Stripe"
                    disabled
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700 opacity-50">Stripe (Coming Soon)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="PayPal"
                    disabled
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700 opacity-50">PayPal (Coming Soon)</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="Bank Transfer"
                    disabled
                    className="mr-2 focus:ring-[#c1a050]"
                  />
                  <span className="text-sm text-gray-700 opacity-50">Bank Transfer (Coming Soon)</span>
                </label>
              </div>
            </div>
            <div className="col-span-1 md:col-span-2">
              <p className="text-sm font-medium text-gray-700">
                Total Amount: ₹{prices[formData.membershipPlan] / 100}
              </p>
            </div>

            {/* Consent and Agreement */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-xl font-semibold mb-2 mt-6">Consent and Agreement</h3>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="participationConsent"
                  checked={formData.participationConsent}
                  onChange={handleChange}
                  className="mr-2 rounded border-gray-300 focus:ring-[#c1a050]"
                  required
                />
                <span className="text-sm text-gray-700">
                  I confirm that I am participating voluntarily and take responsibility for my health and safety.
                </span>
              </label>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="etiquetteConsent"
                  checked={formData.etiquetteConsent}
                  onChange={handleChange}
                  className="mr-2 rounded border-gray-300 focus:ring-[#c1a050]"
                  required
                />
                <span className="text-sm text-gray-700">
                  I agree to follow yoga class etiquette and respect teachers and fellow members.
                </span>
              </label>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="notificationConsent"
                  checked={formData.notificationConsent}
                  onChange={handleChange}
                  className="mr-2 rounded border-gray-300 focus:ring-[#c1a050]"
                />
                <span className="text-sm text-gray-700">
                  I consent to receive updates and class notifications via email/WhatsApp.
                </span>
              </label>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="mediaConsent"
                  checked={formData.mediaConsent}
                  onChange={handleChange}
                  className="mr-2 rounded border-gray-300 focus:ring-[#c1a050]"
                />
                <span className="text-sm text-gray-700">
                  I allow use of photos/videos for promotional purposes.
                </span>
              </label>
            </div>

            {/* Complete Membership */}
            <div className="col-span-1 md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#c1a050] py-2 text-lg text-white transition-colors hover:bg-[#a88d42] disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Proceed to Payment'}
              </button>
            </div>
            {error && <p className="col-span-1 md:col-span-2 text-red-500 text-center">{error}</p>}
            {success && <p className="col-span-1 md:col-span-2 text-green-500 text-center">{success}</p>}
          </form>
        </div>
        <h2 className="text-3xl mx-auto max-w-4xl mt-8 md:mt-16 text-center font-semibold mb-4">
          Join Our Yoga Membership
        </h2>
        <div className="max-w-5xl mx-auto px-4 prose prose-lg">
          <p>
            Discover the power of consistent practice, guided by expert teachers in a supportive community. With our flexible Yoga Membership, you can attend up to 4 classes per week—choosing the times and styles that fit your lifestyle.
          </p>

          <h3 className="mt-8 text-xl font-semibold">Why Become a Member?</h3>
          <ol className="list-decimal ml-6 space-y-2 mt-3 marker:text-[#c1a050]">
            <li><strong>Flexibility:</strong> Choose any 4 classes per week, mix and match styles, and attend at times that work best for you.</li>
            <li><strong>Consistency:</strong> A regular rhythm of practice that supports both your body and mind.</li>
            <li><strong>Variety:</strong> Explore Hatha, Vinyasa Flow, Kundalini, Yin, Restorative, Meditation, and more.</li>
            <li><strong>Community:</strong> Practice in a safe, inspiring space with like-minded seekers.</li>
          </ol>

          <h3 className="mt-8 text-xl font-semibold">Membership Benefits</h3>
          <ol className="list-decimal ml-6 space-y-2 mt-3 marker:text-[#c1a050]">
            <li><strong>Personalized Guidance</strong> – Our teachers ensure your practice aligns with your body’s needs.</li>
            <li><strong>Holistic Wellbeing</strong> – Improve flexibility, strength, breath, focus, and emotional balance.</li>
            <li><strong>Stress Relief</strong> – Learn practical techniques for relaxation and inner calm.</li>
            <li><strong>Spiritual Growth</strong> – Deepen your self-awareness through meditation, pranayama, and philosophy.</li>
            <li><strong>Flexibility of Choice</strong> – Select classes based on energy levels—active one day, restorative the next.</li>
            <li><strong>Affordable Wellness</strong> – Multiple classes at one simple membership fee.</li>
          </ol>

          <h3 className="mt-8 text-xl font-semibold">What You Take Home</h3>
          <ul className="list-disc ml-6 space-y-2 mt-3 marker:text-[#c1a050]">
            <li>A stronger, healthier body</li>
            <li>A calmer, clearer mind</li>
            <li>Tools to manage stress in daily life</li>
            <li>A deeper connection to your breath and inner self</li>
            <li>A supportive yoga community that grows with you</li>
            <li>Confidence to carry yoga practice into your home and life</li>
          </ul>

          <h3 className="mt-8 text-xl font-semibold">Membership Plans</h3>
          <p className="mt-3">Choose the option that works for you:</p>
          <ul className="ml-6 mt-3 space-y-2 marker:text-[#c1a050]">
            <li><strong>Monthly Membership</strong> – Best for starting your journey</li>
            <li><strong>Quarterly Membership</strong> – Stay committed and save</li>
            <li><strong>Half-Yearly Membership</strong> – Build lasting change</li>
            <li><strong>Yearly Membership</strong> – Transform your lifestyle with consistency</li>
          </ul>
        </div>

        <div className="max-w-5xl mx-auto px-4 mt-10 prose prose-lg">
          <h3 className="text-xl font-semibold mt-6">How It Works</h3>
          <ul className="ml-6 mt-3 space-y-2 marker:text-[#c1a050]">
            <li><strong>Sign up online</strong> through our secure form</li>
            <li><strong>Choose your 4 classes/week</strong> from our schedule (in-studio, online, or hybrid)</li>
            <li><strong>Show up, practice, transform</strong></li>
            <li><strong>Take your practice home</strong> with simple techniques and resources we share</li>
          </ul>

          <h3 className="text-xl font-semibold mt-8">Ready to Begin?</h3>
          <p className="mt-3">Invest in your health, your peace, and your spirit.</p>
          <p className="mt-3">Click below to sign up and step onto the mat with us.</p>
          <div className="flex mt-8 md:mt-16 justify-center mb-12">
            <a
              href="#membership-form"
              className="w-full rounded-md bg-[#c1a050] text-center py-2 text-lg text-white transition-colors hover:bg-[#a88d42]"
            >
              Become A Member Today
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}