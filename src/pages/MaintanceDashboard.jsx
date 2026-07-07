import React, { useState, useEffect, useCallback } from "react";
import { Loader2, Trash2, UserCog, UserCheck } from "lucide-react";
import axios from "axios";
import toast from 'react-hot-toast';

const MaintenanceDashboard = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: null,
    isDanger: false
  });

  const askConfirmation = ({ title, message, onConfirm, isDanger = false }) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
      isDanger
    });
  };

  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

  // কনফিগ মেমোইজ করা হয়েছে যাতে ব্লিঙ্কিং না হয়
  const getConfig = useCallback(() => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
  }), []);

// fetchUsers এর ভেতরে এই অংশটি আপডেট করুন
const fetchUsers = useCallback(async () => {
  try {
    setIsLoading(true);
    const res = await axios.get(`${baseUrl}/users`, getConfig());
    if (res.data?.success) {
      // এখানে শুধু Maintance ফিল্টার করবেন না, চাইলে রোল অনুযায়ী সর্টও করতে পারেন
      const sortedUsers = res.data.users.sort((a, b) => 
        (a.role === 'Maintance' ? -1 : 1)
      );
      setUsers(sortedUsers || []);
    }
  } catch (error) {
    console.error("Fetch Users Error:", error);
    toast.error("Failed to fetch users.");
  } finally {
    setIsLoading(false);
  }
}, [baseUrl, getConfig]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === 'Teacher' ? 'Student' : 'Teacher';
    askConfirmation({
      title: "Change User Role",
      message: `Are you sure you want to change this user's role from ${currentRole} to ${newRole}?`,
      isDanger: false,
      onConfirm: async () => {
        try {
          await axios.patch(`${baseUrl}/users/${userId}/role`, { role: newRole }, getConfig());
          setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: newRole } : u));
          toast.success(`User role updated to ${newRole}`);
        } catch (error) {
          toast.error("Failed to update role.");
        }
      }
    });
  };

  const handleRemoveUser = async (userId) => {
    askConfirmation({
      title: "Delete User",
      message: "Are you sure you want to delete this user permanently? This will erase all of their data.",
      isDanger: true,
      onConfirm: async () => {
        try {
          await axios.delete(`${baseUrl}/users/${userId}`, getConfig());
          setUsers(prev => prev.filter(u => u._id !== userId));
          toast.success("User removed successfully!");
        } catch (error) {
          toast.error("Failed to remove user.");
        }
      }
    });
  };

  const handleResetAll = async () => {
    askConfirmation({
      title: "Reset Entire System",
      message: "WARNING: Are you sure you want to delete EVERYTHING? This cannot be undone.",
      isDanger: true,
      onConfirm: async () => {
        try {
          setIsLoading(true);
          await axios.post(`${baseUrl}/reset-all`, {}, getConfig());
          setUsers([]);
          toast.success("System has been reset successfully.");
        } catch (error) {
          toast.error("Failed to reset system.");
        } finally {
          setIsLoading(false);
        }
      }
    });
  };

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin w-8 h-8 text-teal-600" />
    </div>
  );

  return (
<div className="min-h-screen bg-[#F8FAFC] p-6">
  <div className="max-w-6xl mx-auto space-y-6">
    {/* Header */}
    <div>
      <h2 className="text-2xl font-bold text-gray-800">Maintenance Dashboard</h2>
      <p className="text-sm text-gray-500">Manage platform users, roles, and access.</p>
    </div>

    {/* Table Section */}
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            <th className="py-4 px-6">Name</th>
            <th className="py-4 px-6">Email</th>
            <th className="py-4 px-6">Role</th>
            <th className="py-4 px-6 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {users.map((user) => (
            <tr key={user._id} className="hover:bg-gray-50 transition-colors">
              <td className="py-4 px-6 font-bold text-gray-800">{user.name}</td>
              <td className="py-4 px-6 text-gray-500">{user.email}</td>
              <td className="py-4 px-6">
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase 
                  ${user.role === 'Teacher' ? 'bg-purple-100 text-purple-700' : 
                    user.role === 'Maintance' ? 'bg-red-100 text-red-700' : 
                    'bg-blue-100 text-blue-700'}`}>
                  {user.role}
                </span>
              </td>
<td className="py-4 px-6 text-right space-x-2">
  {user.role !== 'Maintance' && (
    <>
      <button 
        onClick={() => handleRoleChange(user._id, user.role)}
        className="p-2 hover:bg-gray-200 rounded-lg text-gray-600 transition-colors"
        title="Toggle Role"
      >
        {user.role === 'Teacher' ? <UserCheck className="w-4 h-4" /> : <UserCog className="w-4 h-4" />}
      </button>
      <button 
        onClick={() => handleRemoveUser(user._id)}
        className="p-2 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
        title="Delete User"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </>
  )}
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Danger Zone */}
    <div className="bg-white p-6 rounded-2xl border border-red-200 mt-8 shadow-sm">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-red-600">Danger Zone</h2>
          <p className="text-xs text-gray-500">
            This will permanently remove all users and reset the system. This action cannot be undone.
          </p>
        </div>
        <button 
          onClick={handleResetAll}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg"
        >
          Reset Entire System
        </button>
      </div>
    </div>

    {/* Custom Confirmation Modal */}
    {confirmModal.isOpen && (
      <div className="fixed inset-0 bg-teal-950/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200 border border-teal-50 space-y-6 text-left">
          <div className="text-center space-y-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${confirmModal.isDanger ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
              {confirmModal.isDanger ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-teal-950 text-base">{confirmModal.title}</h3>
              <p className="text-xs text-gray-500 font-semibold leading-relaxed">{confirmModal.message}</p>
            </div>
          </div>
          <div className="flex gap-3 text-xs font-bold pt-2">
            <button
              type="button"
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              className="flex-1 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-gray-500 text-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmModal.onConfirm}
              className={`flex-1 py-3 text-white rounded-xl shadow-md transition-all text-center ${confirmModal.isDanger ? 'bg-red-500 hover:bg-red-600 shadow-red-500/10' : 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/10'}`}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
</div>
  );
};

export default MaintenanceDashboard;