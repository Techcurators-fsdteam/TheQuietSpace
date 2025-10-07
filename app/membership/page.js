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
    email: '',
    phone: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    healthConditions: '',
    preferredClassTimes: [],
    paymentConsent: false,
    membershipPlan: 'Monthly',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (name === 'preferredClassTimes') {
      const options = Array.from(e.target.selectedOptions, (option) => option.value);
      setFormData((prev) => ({ ...prev, [name]: options }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.paymentConsent) {
      setError('Please agree to the payment terms.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Define membership prices (in INR paise)
      const prices = {
        Monthly: 50000, // ₹500
        Quarterly: 135000, // ₹1350
        'Half-Yearly': 250000, // ₹2500
        Yearly: 450000, // ₹4500
      };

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
                  emergency_contact_name: formData.emergencyContactName,
                  emergency_contact_phone: formData.emergencyContactPhone,
                  health_conditions: formData.healthConditions,
                  preferred_class_times: formData.preferredClassTimes,
                  payment_consent: formData.paymentConsent,
                  membership_plan: formData.membershipPlan,
                  payment_id: response.razorpay_payment_id,
                  order_id: response.razorpay_order_id,
                  payment_status: 'completed',
                },
              ]);

            if (error) throw error;
            setSuccess('Membership registered successfully!');
            setFormData({
              fullName: '',
              email: '',
              phone: '',
              address: '',
              emergencyContactName: '',
              emergencyContactPhone: '',
              healthConditions: '',
              preferredClassTimes: [],
              paymentConsent: false,
              membershipPlan: 'Monthly',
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
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email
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
            <div className="col-span-1">
              <label
                htmlFor="emergencyContactName"
                className="block text-sm font-medium text-gray-700"
              >
                Emergency Contact Name
              </label>
              <input
                type="text"
                id="emergencyContactName"
                name="emergencyContactName"
                value={formData.emergencyContactName}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              />
            </div>
            <div className="col-span-1">
              <label
                htmlFor="emergencyContactPhone"
                className="block text-sm font-medium text-gray-700"
              >
                Emergency Contact Phone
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
            <div className="col-span-1 md:col-span-2">
              <label
                htmlFor="healthConditions"
                className="block text-sm font-medium text-gray-700"
              >
                Health Conditions (if any)
              </label>
              <textarea
                id="healthConditions"
                name="healthConditions"
                value={formData.healthConditions}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
                rows="3"
              />
            </div>
            <div className="col-span-1 md:col-span-2">
              <label
                htmlFor="preferredClassTimes"
                className="block text-sm font-medium text-gray-700"
              >
                Preferred Class Times (select all that apply)
              </label>
              <select
                id="preferredClassTimes"
                name="preferredClassTimes"
                multiple
                value={formData.preferredClassTimes}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              >
                <option value="Morning (6-9 AM)">Morning (6-9 AM)</option>
                <option value="Midday (11 AM-2 PM)">Midday (11 AM-2 PM)</option>
                <option value="Evening (5-8 PM)">Evening (5-8 PM)</option>
                <option value="Weekend Only">Weekend Only</option>
              </select>
            </div>
            <div className="col-span-1">
              <label
                htmlFor="membershipPlan"
                className="block text-sm font-medium text-gray-700"
              >
                Membership Plan
              </label>
              <select
                id="membershipPlan"
                name="membershipPlan"
                value={formData.membershipPlan}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-[#c1a050] focus:border-[#c1a050]"
              >
                <option value="Monthly">Monthly (₹500)</option>
                <option value="Quarterly">Quarterly (₹1350)</option>
                <option value="Half-Yearly">Half-Yearly (₹2500)</option>
                <option value="Yearly">Yearly (₹4500)</option>
              </select>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="paymentConsent"
                  checked={formData.paymentConsent}
                  onChange={handleChange}
                  className="mr-2 rounded border-gray-300 focus:ring-[#c1a050]"
                  required
                />
                <span className="text-sm text-gray-700">
                  I agree to the payment terms and conditions
                </span>
              </label>
            </div>
            <div className="col-span-1 md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#c1a050] py-2 text-lg text-white transition-colors hover:bg-[#a88d42] disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Sign Up Now'}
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

          <h3 className="mt-8 text-xl font-semibold">Membership benefit</h3>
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
          <p className="ml-6 mt-3 space-y-2 marker:text-[#c1a050]">Invest in your health, your peace, and your spirit.</p>
          <p className="ml-6 mt-3 space-y-2 marker:text-[#c1a050]">Click below to sign up and step onto the mat with us.</p>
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