"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabse';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('contact_requests');
  const [contactRequests, setContactRequests] = useState([]);
  const [filteredContactRequests, setFilteredContactRequests] = useState([]);
  const [workshopRegistrations, setWorkshopRegistrations] = useState([]);
  const [filteredWorkshopRegistrations, setFilteredWorkshopRegistrations] = useState([]);
  const [contactFilters, setContactFilters] = useState({
    retreat_name: '',
    email: '',
    phone: '',
    created_at: '',
  });
  const [workshopFilters, setWorkshopFilters] = useState({
    workshop_name: '',
    name: '',
    email: '',
    phone: '',
    created_at: '',
    wellness_program: '',
    accommodation: '',
    date: '',
    country: '',
    destination: '',
    number_of_persons: '',
    payment_status: '',
    amount: '',
  });
  const [loading, setLoading] = useState({ contact_requests: true, workshop_registrations: true });
  const [error, setError] = useState({ contact_requests: null, workshop_registrations: null });

  useEffect(() => {
    const fetchContactRequests = async () => {
      try {
        const { data: contactData, error } = await supabase
          .from('contact_requests')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setContactRequests(contactData);
        setFilteredContactRequests(contactData);
      } catch (err) {
        setError((prev) => ({ ...prev, contact_requests: err.message }));
      } finally {
        setLoading((prev) => ({ ...prev, contact_requests: false }));
      }
    };

    const fetchWorkshopRegistrations = async () => {
      try {
        const { data: regData, error } = await supabase
          .from('workshop_registrations')
          .select(`
            id,
            workshop_id,
            name,
            email,
            phone,
            created_at,
            wellness_program,
            accommodation,
            date,
            country,
            destination,
            number_of_persons,
            payment_status,
            amount,
            workshops (name)
          `)
          .order('created_at', { ascending: false });

        if (error) throw error;
        const formattedData = regData.map(reg => ({
          ...reg,
          workshop_name: reg.workshops?.name || 'Unknown Workshop'
        }));
        setWorkshopRegistrations(formattedData);
        setFilteredWorkshopRegistrations(formattedData);
      } catch (err) {
        setError((prev) => ({ ...prev, workshop_registrations: err.message }));
      } finally {
        setLoading((prev) => ({ ...prev, workshop_registrations: false }));
      }
    };

    fetchContactRequests();
    fetchWorkshopRegistrations();
  }, []);

  useEffect(() => {
    let filteredContacts = [...contactRequests];
    if (contactFilters.retreat_name) {
      filteredContacts = filteredContacts.filter((item) =>
        item.retreat_name.toLowerCase().includes(contactFilters.retreat_name.toLowerCase())
      );
    }
    if (contactFilters.email) {
      filteredContacts = filteredContacts.filter((item) =>
        item.email.toLowerCase().includes(contactFilters.email.toLowerCase())
      );
    }
    if (contactFilters.phone) {
      filteredContacts = filteredContacts.filter((item) =>
        item.phone?.toLowerCase().includes(contactFilters.phone.toLowerCase())
      );
    }
    if (contactFilters.created_at) {
      filteredContacts = filteredContacts.filter((item) =>
        new Date(item.created_at).toISOString().split('T')[0].includes(contactFilters.created_at)
      );
    }
    setFilteredContactRequests(filteredContacts);

    let filteredWorkshops = [...workshopRegistrations];
    if (workshopFilters.workshop_name) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.workshop_name.toLowerCase().includes(workshopFilters.workshop_name.toLowerCase())
      );
    }
    if (workshopFilters.name) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.name.toLowerCase().includes(workshopFilters.name.toLowerCase())
      );
    }
    if (workshopFilters.email) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.email.toLowerCase().includes(workshopFilters.email.toLowerCase())
      );
    }
    if (workshopFilters.phone) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.phone?.toLowerCase().includes(workshopFilters.phone.toLowerCase())
      );
    }
    if (workshopFilters.created_at) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        new Date(item.created_at).toISOString().split('T')[0].includes(workshopFilters.created_at)
      );
    }
    if (workshopFilters.wellness_program) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.wellness_program?.toLowerCase().includes(workshopFilters.wellness_program.toLowerCase())
      );
    }
    if (workshopFilters.accommodation) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.accommodation?.toLowerCase().includes(workshopFilters.accommodation.toLowerCase())
      );
    }
    if (workshopFilters.date) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.date?.toString().includes(workshopFilters.date)
      );
    }
    if (workshopFilters.country) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.country?.toLowerCase().includes(workshopFilters.country.toLowerCase())
      );
    }
    if (workshopFilters.destination) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.destination?.toLowerCase().includes(workshopFilters.destination.toLowerCase())
      );
    }
    if (workshopFilters.number_of_persons) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.number_of_persons?.toString().includes(workshopFilters.number_of_persons)
      );
    }
    if (workshopFilters.payment_status) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.payment_status?.toLowerCase().includes(workshopFilters.payment_status.toLowerCase())
      );
    }
    if (workshopFilters.amount) {
      filteredWorkshops = filteredWorkshops.filter((item) =>
        item.amount?.toString().includes(workshopFilters.amount)
      );
    }
    setFilteredWorkshopRegistrations(filteredWorkshops);
  }, [contactFilters, contactRequests, workshopFilters, workshopRegistrations]);

  const handleContactDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this contact request?')) return;
    try {
      const { error } = await supabase
        .from('contact_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;
      const newData = contactRequests.filter((item) => item.id !== id);
      setContactRequests(newData);
      setFilteredContactRequests(newData.filter((item) => {
        if (contactFilters.retreat_name && !item.retreat_name.toLowerCase().includes(contactFilters.retreat_name.toLowerCase())) return false;
        if (contactFilters.email && !item.email.toLowerCase().includes(contactFilters.email.toLowerCase())) return false;
        if (contactFilters.phone && !item.phone?.toLowerCase().includes(contactFilters.phone.toLowerCase())) return false;
        if (contactFilters.created_at && !new Date(item.created_at).toISOString().split('T')[0].includes(contactFilters.created_at)) return false;
        return true;
      }));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleWorkshopDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this workshop registration?')) return;
    try {
      const { error } = await supabase
        .from('workshop_registrations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      const newData = workshopRegistrations.filter((item) => item.id !== id);
      setWorkshopRegistrations(newData);
      setFilteredWorkshopRegistrations(newData.filter((item) => {
        if (workshopFilters.workshop_name && !item.workshop_name.toLowerCase().includes(workshopFilters.workshop_name.toLowerCase())) return false;
        if (workshopFilters.name && !item.name.toLowerCase().includes(workshopFilters.name.toLowerCase())) return false;
        if (workshopFilters.email && !item.email.toLowerCase().includes(workshopFilters.email.toLowerCase())) return false;
        if (workshopFilters.phone && !item.phone?.toLowerCase().includes(workshopFilters.phone.toLowerCase())) return false;
        if (workshopFilters.created_at && !new Date(item.created_at).toISOString().split('T')[0].includes(workshopFilters.created_at)) return false;
        if (workshopFilters.wellness_program && !item.wellness_program?.toLowerCase().includes(workshopFilters.wellness_program.toLowerCase())) return false;
        if (workshopFilters.accommodation && !item.accommodation?.toLowerCase().includes(workshopFilters.accommodation.toLowerCase())) return false;
        if (workshopFilters.date && !item.date?.toString().includes(workshopFilters.date)) return false;
        if (workshopFilters.country && !item.country?.toLowerCase().includes(workshopFilters.country.toLowerCase())) return false;
        if (workshopFilters.destination && !item.destination?.toLowerCase().includes(workshopFilters.destination.toLowerCase())) return false;
        if (workshopFilters.number_of_persons && !item.number_of_persons?.toString().includes(workshopFilters.number_of_persons)) return false;
        if (workshopFilters.payment_status && !item.payment_status?.toLowerCase().includes(workshopFilters.payment_status.toLowerCase())) return false;
        if (workshopFilters.amount && !item.amount?.toString().includes(workshopFilters.amount)) return false;
        return true;
      }));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleContactFilterChange = (e) => {
    setContactFilters({ ...contactFilters, [e.target.name]: e.target.value });
  };

  const handleWorkshopFilterChange = (e) => {
    setWorkshopFilters({ ...workshopFilters, [e.target.name]: e.target.value });
  };

  return (
    <div className="container mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>
      <div className="mb-6 flex space-x-4">
        <button
          onClick={() => setActiveTab('contact_requests')}
          className={`px-6 py-2 rounded-lg font-medium transition-all duration-300 ${
            activeTab === 'contact_requests'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          Contact Requests
        </button>
        <button
          onClick={() => setActiveTab('workshop_registrations')}
          className={`px-6 py-2 rounded-lg font-medium transition-all duration-300 ${
            activeTab === 'workshop_registrations'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          Workshop Registrations
        </button>
      </div>

      {activeTab === 'contact_requests' && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">Contact Requests</h2>
          {loading.contact_requests ? (
            <div className="text-center p-6 text-gray-500">
              <svg className="animate-spin h-8 w-8 mx-auto text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8h8a8 8 0 01-16 0z"></path>
              </svg>
              Loading...
            </div>
          ) : error.contact_requests ? (
            <div className="text-center p-6 text-red-500 font-medium">Error: {error.contact_requests}</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                  { name: 'retreat_name', placeholder: 'Filter by Retreat Name' },
                  { name: 'email', placeholder: 'Filter by Email' },
                  { name: 'phone', placeholder: 'Filter by Phone' },
                  { name: 'created_at', placeholder: 'Filter by Date (YYYY-MM-DD)' },
                ].map((filter) => (
                  <input
                    key={filter.name}
                    type="text"
                    name={filter.name}
                    placeholder={filter.placeholder}
                    value={contactFilters[filter.name]}
                    onChange={handleContactFilterChange}
                    className="border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                  />
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 text-sm uppercase tracking-wider">
                      <th className="py-3 px-6 text-left">ID</th>
                      <th className="py-3 px-6 text-left">Retreat Name</th>
                      <th className="py-3 px-6 text-left">Email</th>
                      <th className="py-3 px-6 text-left">Phone</th>
                      <th className="py-3 px-6 text-left">Created At</th>
                      <th className="py-3 px-6 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-700">
                    {filteredContactRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 px-6 text-center text-gray-500">
                          No data found
                        </td>
                      </tr>
                    ) : (
                      filteredContactRequests.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50 transition-all duration-200">
                          <td className="py-4 px-6 border-b">{item.id}</td>
                          <td className="py-4 px-6 border-b">{item.retreat_name}</td>
                          <td className="py-4 px-6 border-b">{item.email}</td>
                          <td className="py-4 px-6 border-b">{item.phone || '-'}</td>
                          <td className="py-4 px-6 border-b">
                            {new Date(item.created_at).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 border-b">
                            <button
                              onClick={() => handleContactDelete(item.id)}
                              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-all duration-200"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'workshop_registrations' && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">Workshop Registrations</h2>
          {loading.workshop_registrations ? (
            <div className="text-center p-6 text-gray-500">
              <svg className="animate-spin h-8 w-8 mx-auto text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8h8a8 8 0 01-16 0z"></path>
              </svg>
              Loading...
            </div>
          ) : error.workshop_registrations ? (
            <div className="text-center p-6 text-red-500 font-medium">Error: {error.workshop_registrations}</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
                {[
                  { name: 'workshop_name', placeholder: 'Filter by Workshop Name' },
                  { name: 'name', placeholder: 'Filter by Name' },
                  { name: 'email', placeholder: 'Filter by Email' },
                  { name: 'phone', placeholder: 'Filter by Phone' },
                  { name: 'created_at', placeholder: 'Filter by Created Date (YYYY-MM-DD)' },
                  { name: 'wellness_program', placeholder: 'Filter by Wellness Program' },
                  { name: 'accommodation', placeholder: 'Filter by Accommodation' },
                  { name: 'date', placeholder: 'Filter by Date (YYYY-MM-DD)' },
                  { name: 'country', placeholder: 'Filter by Country' },
                  { name: 'destination', placeholder: 'Filter by Destination' },
                  { name: 'number_of_persons', placeholder: 'Filter by Number of Persons' },
                  { name: 'payment_status', placeholder: 'Filter by Payment Status' },
                  { name: 'amount', placeholder: 'Filter by Amount' },
                ].map((filter) => (
                  <input
                    key={filter.name}
                    type="text"
                    name={filter.name}
                    placeholder={filter.placeholder}
                    value={workshopFilters[filter.name]}
                    onChange={handleWorkshopFilterChange}
                    className="border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                  />
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 text-sm uppercase tracking-wider">
                      <th className="py-3 px-6 text-left">ID</th>
                      <th className="py-3 px-6 text-left">Workshop Name</th>
                      <th className="py-3 px-6 text-left">Name</th>
                      <th className="py-3 px-6 text-left">Email</th>
                      <th className="py-3 px-6 text-left">Phone</th>
                      <th className="py-3 px-6 text-left">Wellness Program</th>
                      <th className="py-3 px-6 text-left">Accommodation</th>
                      <th className="py-3 px-6 text-left">Date</th>
                      <th className="py-3 px-6 text-left">Country</th>
                      <th className="py-3 px-6 text-left">Destination</th>
                      <th className="py-3 px-6 text-left">Persons</th>
                      <th className="py-3 px-6 text-left">Payment Status</th>
                      <th className="py-3 px-6 text-left">Amount</th>
                      <th className="py-3 px-6 text-left">Created At</th>
                      <th className="py-3 px-6 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-700">
                    {filteredWorkshopRegistrations.length === 0 ? (
                      <tr>
                        <td colSpan={15} className="py-4 px-6 text-center text-gray-500">
                          No data found
                        </td>
                      </tr>
                    ) : (
                      filteredWorkshopRegistrations.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50 transition-all duration-200">
                          <td className="py-4 px-6 border-b">{item.id}</td>
                          <td className="py-4 px-6 border-b">{item.workshop_name}</td>
                          <td className="py-4 px-6 border-b">{item.name}</td>
                          <td className="py-4 px-6 border-b">{item.email}</td>
                          <td className="py-4 px-6 border-b">{item.phone || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.wellness_program || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.accommodation || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.date ? new Date(item.date).toLocaleDateString() : '-'}</td>
                          <td className="py-4 px-6 border-b">{item.country || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.destination || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.number_of_persons || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.payment_status || '-'}</td>
                          <td className="py-4 px-6 border-b">{item.amount ? `$${item.amount.toFixed(2)}` : '-'}</td>
                          <td className="py-4 px-6 border-b">
                            {new Date(item.created_at).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 border-b">
                            <button
                              onClick={() => handleWorkshopDelete(item.id)}
                              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-all duration-200"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;