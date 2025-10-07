'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabse';

export default function AdminDashboard() {
  const [selectedTable, setSelectedTable] = useState('memberships'); // Default to memberships
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '', type: '' });

  useEffect(() => {
    fetchData();
  }, [selectedTable]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase.from(selectedTable).select('*');
      const { data: fetchedData, error: fetchError } = await query;
      if (fetchError) throw fetchError;
      setData(fetchedData || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm(`Are you sure you want to delete this ${selectedTable} record?`)) return;

    try {
      const { error } = await supabase.from(selectedTable).delete().eq('id', id);
      if (error) throw error;
      setData(data.filter((row) => row.id !== id));
      setToast({ show: true, message: 'Record deleted successfully!', type: 'success' });
    } catch (err) {
      setToast({ show: true, message: `Error: ${err.message}`, type: 'error' });
    } finally {
      setTimeout(() => setToast({ show: false, message: '', type: '' }), 3000);
    }
  };

  const handleTableChange = (e) => {
    setSelectedTable(e.target.value);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-blue-500"></div>
    </div>
  );
  if (error) return (
    <div className="flex justify-center items-center h-screen text-red-500 text-lg">
      Error: {error}
    </div>
  );

  const renderTable = () => {
    if (selectedTable === 'memberships') {
      return (
        <div className="overflow-x-auto shadow-md rounded-lg">
          <table className="min-w-full bg-white divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {[
                  'ID', 'Full Name', 'Email', 'Phone', 'Address', 'Emergency Contact Name',
                  'Emergency Contact Phone', 'Emergency Contact Relationship', 'Health Conditions',
                  'Preferred Class Times', 'Payment Consent', 'Membership Plan', 'Payment ID',
                  'Order ID', 'Payment Status', 'Created At', 'Date of Birth', 'Gender',
                  'Start Date', 'Membership Status', 'Terms Consent', 'Newsletter Consent', 'Actions'
                ].map((header) => (
                  <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.full_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.phone || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{row.address || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.emergency_contact_name || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.emergency_contact_phone || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.emergency_contact_relationship || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{row.health_conditions || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{row.preferred_class_times ? row.preferred_class_times.join(', ') : 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.payment_consent ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.membership_plan}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.payment_id || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.order_id || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.payment_status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.created_at}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.date_of_birth || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.gender || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.start_date || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.membership_status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.terms_consent ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.newsletter_consent ? 'Yes' : 'No'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDelete(row.id)}
                      className="text-red-600 hover:text-red-800 font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else if (selectedTable === 'training_program_registrations') {
      return (
        <div className="overflow-x-auto shadow-md rounded-lg">
          <table className="min-w-full bg-white divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {[
                  'ID', 'Created At', 'Program ID', 'Name', 'Email', 'Phone', 'Payment Status',
                  'Amount', 'Wellness Program', 'Accommodation', 'Date', 'Country',
                  'Destination', 'Number of Persons', 'Actions'
                ].map((header) => (
                  <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.created_at}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.program_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.phone || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.payment_status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.amount}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{row.wellness_program || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{row.accommodation || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.date || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.country || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.destination || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.number_of_persons || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDelete(row.id)}
                      className="text-red-600 hover:text-red-800 font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>
        <div className="mb-6">
          <label htmlFor="table-select" className="block text-sm font-medium text-gray-700 mb-2">
            Select Table
          </label>
          <select
            id="table-select"
            value={selectedTable}
            onChange={handleTableChange}
            className="block w-full max-w-xs rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50 p-2"
          >
            <option value="memberships">Memberships</option>
            <option value="training_program_registrations">Training Program Registrations</option>
          </select>
        </div>
        {toast.show && (
          <div className={`fixed top-4 right-4 p-4 rounded-md shadow-lg text-white ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
            {toast.message}
          </div>
        )}
        {data.length === 0 ? (
          <div className="text-center text-gray-500 text-lg bg-white p-6 rounded-lg shadow-md">
            No data available.
          </div>
        ) : (
          renderTable()
        )}
      </div>
    </div>
  );
}