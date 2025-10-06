"use client";
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const RetreatPage = () => {
  const [retreats, setRetreats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [themeFilter, setThemeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [upcomingScroll, setUpcomingScroll] = useState(0);
  const [popularScroll, setPopularScroll] = useState(0);
  const [filterOptions, setFilterOptions] = useState({ locations: [], themes: [], dates: [] });
  const retreatsPerView = 3;
  const [testimonials, setTestimonials] = useState([]);
  const [popularRetreats, setPopularRetreats] = useState([]);

  // Load popular retreats from localStorage
  useEffect(() => {
    const updatePopularRetreats = () => {
      const stored = localStorage.getItem('popularRetreats');
      if (stored) {
        try {
          setPopularRetreats(JSON.parse(stored));
        } catch (error) {
          console.error('Error parsing popular retreats:', error);
          setPopularRetreats([]);
        }
      }
    };

    // Initial load
    updatePopularRetreats();

    // Listen for updates
    const handlePopularUpdate = () => updatePopularRetreats();
    window.addEventListener('popularRetreatUpdated', handlePopularUpdate);

    return () => {
      window.removeEventListener('popularRetreatUpdated', handlePopularUpdate);
    };
  }, []);


  // Fetch retreat testimonials
  useEffect(() => {
    async function fetchTestimonials() {
      try {
        const { data, error } = await supabase
          .from('testimonials')
          .select('*')
          .eq('category', 'Retreat')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setTestimonials(data);
      } catch (error) {
        console.error('Error fetching testimonials:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchTestimonials();
  }, []);

  useEffect(() => {
    const fetchRetreats = async () => {
      try {
        const response = await fetch('/api/retreats');
        const data = await response.json();
        if (data && !data.error) {
          setRetreats(data);
          // Extract unique filter options from data
          // Handle location as array - flatten and get unique values
          const locations = Array.from(new Set(
            data.map(r => Array.isArray(r.location) ? r.location[0] : r.location)
              .filter(Boolean)
          ));
          const themes = Array.from(new Set(data.map(r => r.theme).filter(Boolean)));
          // Dates as YYYY-MM (month granularity)
          const dates = Array.from(new Set(data.map(r => r.date ? r.date.slice(0,7) : null).filter(Boolean)));
          
          setFilterOptions({ locations, themes, dates });
        }
      } catch (error) {
        console.error('Error fetching retreats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRetreats();
  }, []);


  // Filter for Upcoming Retreats
  const filteredUpcomingRetreats = retreats.filter((retreat) => {
    const matchesSearch = retreat.title?.toLowerCase().includes(search.toLowerCase());
    const matchesLocation = locationFilter ? 
      (Array.isArray(retreat.location) ? retreat.location.includes(locationFilter) : retreat.location === locationFilter) : 
      true;
    const matchesTheme = themeFilter ? retreat.theme === themeFilter : true;
    const matchesDate = dateFilter ? (retreat.date && retreat.date.startsWith(dateFilter)) : true;
    
    return matchesSearch && matchesLocation && matchesTheme && matchesDate;
  });

  // For 'Popular Retreats', use localStorage selection with fallback to random
  const getPopularRetreats = () => {
    if (popularRetreats.length > 0) {
      // Filter retreats that are marked as popular
      return retreats.filter(retreat => popularRetreats.includes(retreat.id));
    } else {
      // Fallback to random selection if no popular retreats are set
      function getRandomSample(arr, n) {
        const shuffled = arr.slice().sort(() => 0.5 - Math.random());
        return shuffled.slice(0, n);
      }
      return getRandomSample(retreats, 6);
    }
  };
  const currentPopularRetreats = getPopularRetreats();

  // Horizontal scroll logic for Upcoming Retreats
  const maxUpcomingScroll = Math.max(0, filteredUpcomingRetreats.length - retreatsPerView);
  const currentUpcomingRetreats = filteredUpcomingRetreats.slice(upcomingScroll, upcomingScroll + retreatsPerView);

  // Horizontal scroll logic for Popular Retreats
  const maxPopularScroll = Math.max(0, currentPopularRetreats.length - retreatsPerView);
  const visiblePopularRetreats = currentPopularRetreats.slice(popularScroll, popularScroll + retreatsPerView);


  if (loading) {
    return <p className="text-center py-10">Loading...</p>;
  }

  return (
    <div className="w-full bg-gray-50">
      {/* Hero Section */}
      <section className="mt-5 h-[50vh] sm:h-[64vh] w-full overflow-hidden relative">
        <div
          className="absolute inset-0 bg-cover bg-center z-0 w-full bg-no-repeat"
          style={{
            backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url('/Frame 4386.png')`,
          }}
        />
{/* Filters - Desktop Overlay (disabled - using content flow version) */}
        <div className="absolute top-140 left-0 right-0 z-10 px-4 hidden">
          <div className="container mx-auto">
            <div className="bg-white p-4 rounded-2xl shadow-md flex items-center justify-center gap-4 sm:gap-6 lg:gap-10 flex-nowrap overflow-x-auto scrollbar-hide">
              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 sm:w-40 md:w-48 lg:w-52"
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Location</option>
                {filterOptions.locations.map((loc, index) => (
                  <option key={`location-${index}-${loc}`} value={loc}>{loc}</option>
                ))}
              </select>

              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 sm:w-40 md:w-48 lg:w-52"
                value={themeFilter}
                onChange={(e) => {
                  setThemeFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Theme</option>
                {filterOptions.themes.map((theme, index) => (
                  <option key={`theme-${index}-${theme}`} value={theme}>{theme}</option>
                ))}
              </select>

              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 sm:w-40 md:w-48 lg:w-52"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Date</option>
                {filterOptions.dates.map((date, index) => (
                  <option key={`date-${index}-${date}`} value={date}>{date}</option>
                ))}
              </select>

              <div className="relative flex-shrink-0 sm:w-64 md:w-72 lg:w-80">
                <input
                  type="text"
                  placeholder="Search"
                  className="border border-gray-300 p-2 rounded-xl pl-3 pr-10 w-full min-w-0"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setUpcomingScroll(0);
                  }}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-gray-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters - Mobile (below hero) */}
      <div className="block sm:hidden md:mt-0 mt-15 px-4 py-4 bg-gray-50">
        <div className="container mx-auto">
          <div className="bg-white p-4 rounded-2xl shadow-md space-y-3">
          <select
            className="w-full border border-gray-300 p-3 rounded-xl text-gray-700 bg-white"
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setUpcomingScroll(0);
            }}
          >
            <option value="">Location</option>
            {filterOptions.locations.map((loc, index) => (
              <option key={`location-mobile-${index}-${loc}`} value={loc}>{loc}</option>
            ))}
          </select>

          <select
            className="w-full border border-gray-300 p-3 rounded-xl text-gray-700 bg-white"
            value={themeFilter}
            onChange={(e) => {
              setThemeFilter(e.target.value);
              setUpcomingScroll(0);
            }}
          >
            <option value="">Theme</option>
            {filterOptions.themes.map((theme, index) => (
              <option key={`theme-mobile-${index}-${theme}`} value={theme}>{theme}</option>
            ))}
          </select>

          <select
            className="w-full border border-gray-300 p-3 rounded-xl text-gray-700 bg-white"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setUpcomingScroll(0);
            }}
          >
            <option value="">Date</option>
            {filterOptions.dates.map((date, index) => (
              <option key={`date-mobile-${index}-${date}`} value={date}>{date}</option>
            ))}
          </select>

          <div className="relative">
            <input
              type="text"
              placeholder="Search"
              className="w-full border border-gray-300 p-3 rounded-xl pl-3 pr-10 text-gray-700 bg-white"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setUpcomingScroll(0);
              }}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-gray-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
          </div>
          </div>
        </div>
      </div>


      {/* Filters - Desktop (above Upcoming Retreats) */}
      <div className="hidden sm:block bg-[#faf8f5] pt-6 pb-2">
        <div className="container mx-auto px-4">
          <div className="bg-white p-4 rounded-2xl shadow-md">
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 w-40 md:w-48 lg:w-52"
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Location</option>
                {filterOptions.locations.map((loc, index) => (
                  <option key={`location-${index}-${loc}`} value={loc}>{loc}</option>
                ))}
              </select>

              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 w-40 md:w-48 lg:w-52"
                value={themeFilter}
                onChange={(e) => {
                  setThemeFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Theme</option>
                {filterOptions.themes.map((theme, index) => (
                  <option key={`theme-${index}-${theme}`} value={theme}>{theme}</option>
                ))}
              </select>

              <select
                className="border border-gray-300 p-2 rounded-xl text-gray-500 flex-shrink-0 w-40 md:w-48 lg:w-52"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setUpcomingScroll(0);
                }}
              >
                <option value="">Date</option>
                {filterOptions.dates.map((date, index) => (
                  <option key={`date-${index}-${date}`} value={date}>{date}</option>
                ))}
              </select>

              <div className="relative flex-shrink-0 w-64 md:w-72 lg:w-80">
                <input
                  type="text"
                  placeholder="Search"
                  className="border border-gray-300 p-2 rounded-xl pl-3 pr-10 w-full"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setUpcomingScroll(0);
                  }}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-gray-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section - Upcoming Retreats (Horizontal Scroll) */}
      <div className="container bg-[#faf8f5] mx-auto px-2 sm:px-4 py-8 sm:py-6">
        <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800 mb-8 text-center">
          Upcoming Retreats
        </h2>
        <div className="relative">
          <div
            className="flex flex-row flex-nowrap overflow-x-auto gap-4 sm:gap-6 lg:gap-8 scrollbar-hide px-1 sm:px-10 py-2"
            style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}
          >
            {filteredUpcomingRetreats.length === 0 ? (
              <div className="text-center py-12 w-full">
                <p className="text-gray-600 text-lg">No retreats found matching your criteria.</p>
              </div>
            ) : (
              filteredUpcomingRetreats.map((retreat) => (
                <div key={retreat.id} className="min-w-[90vw] max-w-[95vw] sm:min-w-[360px] sm:max-w-sm flex-shrink-0">
                  <div className="w-full bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                    <div className="aspect-[4/3] overflow-hidden">
                      <img
                        src={retreat.image_url || '/placeholder.jpg'}
                        alt={retreat.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 sm:p-4">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">
                        {retreat.title || 'The Quiet Space'}
                      </h3>
                      <div className="space-y-1 mb-3 sm:mb-4">
                        <p className="text-xs sm:text-sm text-gray-600">
                          <span className="font-medium">Date:</span> {retreat.date || 'N/A'}
                        </p>
                        <p className="text-xs sm:text-sm text-gray-600">
                          <span className="font-medium">Location:</span> {retreat.location || 'N/A'}
                        </p>
                      </div>
                      <Link
                        href={`/retreat/${retreat.id}`}
                        className="block w-full bg-white text-black border border-black font-medium py-2 px-2 sm:py-2.5 sm:px-4 rounded-md hover:bg-black hover:text-white active:bg-black active:text-white transition-colors duration-200 text-center"
                        aria-label={`View details for ${retreat.title}`}
                      >
                        View details
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>


      {/* Popular Retreats Section (Popular-controlled, Horizontal Scroll) */}
      <div className="container mx-auto px-2 sm:px-4 py-6">
        <h2 className="text-2xl sm:text-3xl font-semibold mt-12 text-gray-800 mb-8 text-center">
          Popular Retreats
        </h2>
        <div className="flex justify-center">
          <div className="relative max-w-6xl w-full">
            <div
              className="flex flex-row flex-nowrap overflow-x-auto gap-4 sm:gap-6 lg:gap-8 scrollbar-hide px-1 sm:px-10 py-2"
              style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}
            >
              {currentPopularRetreats.length === 0 ? (
                <div className="text-center py-12 w-full">
                  <p className="text-gray-600 text-lg">
                    {popularRetreats.length === 0 
                      ? "No popular retreats found." 
                      : "No retreats available for the selected popular items."
                    }
                  </p>
                </div>
              ) : (
                currentPopularRetreats.map((retreat) => (
                  <div key={retreat.id} className="min-w-[90vw] max-w-[95vw] sm:min-w-[360px] sm:max-w-sm flex-shrink-0">
                    <div className="w-full bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={retreat.image_url || '/placeholder.jpg'}
                          alt={retreat.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3 sm:p-4">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">
                          {retreat.title || 'The Quiet Space'}
                        </h3>
                        <div className="space-y-1 mb-3 sm:mb-4">
                          <p className="text-xs sm:text-sm text-gray-600">
                            <span className="font-medium">Date:</span> {retreat.date || 'N/A'}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-600">
                            <span className="font-medium">Location:</span> {retreat.location || 'N/A'}
                          </p>
                        </div>
                        <Link
                          href={`/retreat/${retreat.id}`}
                          className="block w-full bg-white text-black border border-black font-medium py-2 px-2 sm:py-2.5 sm:px-4 rounded-md hover:bg-black hover:text-white active:bg-black active:text-white transition-colors duration-200 text-center"
                          aria-label={`View details for ${retreat.title}`}
                        >
                          View details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      <section className="py-12 bg-[#faf8f5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-semibold text-center mb-8">Retreat Testimonials</h2>
        {loading ? (
          <p className="text-center">Loading testimonials...</p>
        ) : (
          <div className="flex overflow-x-auto space-x-6 pb-4 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="min-w-[300px] max-w-[300px] bg-white p-6 rounded-lg shadow-md"
              >
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <svg
                      key={i}
                      className="w-5 h-5 text-yellow-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.97a1 1 0 00.95.69h4.15c.969 0 1.371 1.24.588 1.81l-3.357 2.44a1 1 0 00-.364 1.118l1.287 3.97c.3.921-.755 1.688-1.54 1.118l-3.357-2.44a1 1 0 00-1.175 0l-3.357 2.44c-.784.57-1.838-.197-1.54-1.118l1.287-3.97a1 1 0 00-.364-1.118L2.524 9.397c-.783-.57-.38-1.81.588-1.81h4.15a1 1 0 00.95-.69l1.286-3.97z" />
                    </svg>
                  ))}
                </div>
                <p className="text-gray-600 mb-4">{testimonial.testimonial}</p>
                <p className="font-semibold">{testimonial.name}</p>
                <p className="text-gray-500">{testimonial.location}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
    </div>
  );
};

export default RetreatPage;