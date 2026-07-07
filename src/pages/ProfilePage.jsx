import axios from "axios";
import {
  Camera,
  Key,
  Loader2,
  Lock,
  Save,
  User as UserIcon
} from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Footer from "../components/Footer";
import Header from "../components/Header";

const ProfilePage = () => {
  const token = localStorage.getItem("token");
  const savedUser = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;

  const [isLoading, setIsLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState("account"); // "account" or "password"
  const [hasPassword, setHasPassword] = useState(false);

  // Form Fields
  const [profileForm, setProfileForm] = useState({
    name: savedUser?.name || "",
    profilePicture: savedUser?.profilePicture || "",
    employeeId: savedUser?.employeeId || "",
    designation: savedUser?.designation || "",
    department: savedUser?.department || "",
    officeAddress: savedUser?.officeAddress || "",
    officeRoom: savedUser?.officeRoom || "",
    phoneNumber: savedUser?.phoneNumber || "",
    details: savedUser?.details || ""
  });

  // Password Fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Fetch latest profile details from server on mount
  useEffect(() => {
    const fetchLatestProfile = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
        const res = await axios.get(`${baseUrl}/user/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data?.success && res.data.user) {
          const u = res.data.user;
          setProfileForm({
            name: u.name || "",
            profilePicture: u.profilePicture || "",
            employeeId: u.employeeId || "",
            designation: u.designation || "",
            department: u.department || "",
            officeAddress: u.officeAddress || "",
            officeRoom: u.officeRoom || "",
            phoneNumber: u.phoneNumber || "",
            details: u.details || ""
          });
          setHasPassword(u.hasPassword || false);
          // Update localStorage
          localStorage.setItem("user", JSON.stringify({ ...savedUser, ...u }));
        }
      } catch (err) {
        console.error("Failed to fetch profile details", err);
      }
    };

    if (token) {
      fetchLatestProfile();
    }
  }, [token]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Image size must be less than 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileForm(prev => ({ ...prev, profilePicture: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.name) {
      toast.error("Name is required");
      return;
    }

    setIsLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
      const res = await axios.put(`${baseUrl}/user/profile`, profileForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.success) {
        toast.success("Account details updated successfully!");
        const updatedUser = { ...savedUser, ...res.data.user };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setTimeout(() => {
          window.location.reload();
        }, 800);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile details");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (hasPassword && !currentPassword) {
      toast.error("Current password is required");
      return;
    }
    if (!newPassword) {
      toast.error("Password is required");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
      const res = await axios.put(`${baseUrl}/user/profile`, {
        currentPassword: hasPassword ? currentPassword : undefined,
        password: newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.success) {
        toast.success("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setHasPassword(true);
        setTimeout(() => {
          window.location.reload();
        }, 800);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update password");
    } finally {
      setIsLoading(false);
    }
  };

  if (!savedUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm font-semibold text-gray-500">Loading user profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto w-full py-10 px-6">
        
        {/* Main 2-Column layout on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          
          {/* Left Column (md:span-4) - Profile image, centered name & sidebar subtabs */}
          <div className="md:col-span-4 bg-white p-6 rounded-3xl border border-teal-100/40 shadow-sm flex flex-col items-center gap-6">
            <div className="relative group cursor-pointer">
              {profileForm.profilePicture || savedUser.avatar ? (
                <img 
                  src={profileForm.profilePicture || savedUser.avatar} 
                  alt="Avatar" 
                  className="w-32 h-32 rounded-full object-cover ring-4 ring-cyan-500/20"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold text-4xl">
                  {savedUser.name?.charAt(0).toUpperCase()}
                </div>
              )}
              
              {/* Floating Camera Button */}
              <label className="absolute bottom-1 right-1 p-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer">
                <Camera className="w-4.5 h-4.5" />
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageChange} 
                  className="hidden"
                />
              </label>
            </div>

            {/* User Name below Profile Image */}
            <div className="text-center">
              <h3 className="text-lg font-black text-teal-950">{savedUser.name}</h3>
              <p className="text-[11px] text-cyan-600 font-bold uppercase tracking-wider mt-0.5">{savedUser.role}</p>
            </div>

            {/* Tab Sidebar stacked vertically */}
            <div className="w-full space-y-3 pt-4 border-t border-gray-100">
              
              {/* Account Settings Tab Option */}
              <button
                onClick={() => setActiveSubTab("account")}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left cursor-pointer ${
                  activeSubTab === "account"
                    ? "bg-teal-50 border-teal-200 text-teal-950 font-bold"
                    : "border-transparent hover:bg-gray-50 text-gray-500 font-medium"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${activeSubTab === "account" ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-500"}`}><UserIcon className="w-4 h-4" /></div>
                  <div className="text-xs">
                    <p className="font-bold">Account Settings</p>
                    <p className={`text-[10px] ${activeSubTab === "account" ? "text-teal-600 font-medium" : "text-gray-400"}`}>Set your account</p>
                  </div>
                </div>
              </button>

              {/* Change Password Tab Option */}
              <button
                onClick={() => setActiveSubTab("password")}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left cursor-pointer ${
                  activeSubTab === "password"
                    ? "bg-teal-50 border-teal-200 text-teal-950 font-bold"
                    : "border-transparent hover:bg-gray-50 text-gray-500 font-medium"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${activeSubTab === "password" ? "bg-teal-600 text-white" : "bg-gray-100 text-gray-500"}`}><Key className="w-4 h-4" /></div>
                  <div className="text-xs">
                    <p className="font-bold">Change Password</p>
                    <p className={`text-[10px] ${activeSubTab === "password" ? "text-teal-600 font-medium" : "text-gray-400"}`}>Update your password</p>
                  </div>
                </div>
              </button>

            </div>
          </div>

          {/* Right Column (md:span-8) - Subtab Views */}
          <div className="md:col-span-8 bg-white p-8 rounded-3xl border border-teal-100/40 shadow-sm space-y-6">
            
            {/* View Tab: Account details */}
            {activeSubTab === "account" && (
              <>
                <div>
                  <h2 className="text-xl font-black text-teal-950">Account details</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Update your professional details</p>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-6 text-xs font-semibold text-left">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Full Name */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                      <input
                        type="text"
                        value={profileForm.name}
                        onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                        required
                      />
                    </div>

                    {/* Email (Read-only/Disabled) */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email Address (Locked)</label>
                      <input
                        type="email"
                        value={savedUser.email}
                        disabled
                        className="w-full bg-gray-50 border border-gray-200 px-4 py-2.5 rounded-xl font-semibold text-gray-400 cursor-not-allowed focus:outline-none"
                      />
                    </div>

                    {/* Employee ID / Student ID */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                        {savedUser.role === "Teacher" ? "Employee ID" : "Student ID"}
                      </label>
                      <input
                        type="text"
                        placeholder={savedUser.role === "Teacher" ? "e.g. CSE-1023" : "e.g. 2021-2-60-032"}
                        value={profileForm.employeeId}
                        onChange={e => setProfileForm({ ...profileForm, employeeId: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                    {/* Designation */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Designation</label>
                      <input
                        type="text"
                        placeholder="e.g. Lecturer"
                        value={profileForm.designation}
                        onChange={e => setProfileForm({ ...profileForm, designation: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                    {/* Department */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Department</label>
                      <input
                        type="text"
                        placeholder="e.g. Computer Science & Engineering"
                        value={profileForm.department}
                        onChange={e => setProfileForm({ ...profileForm, department: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                    {/* Office Address */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Office Address</label>
                      <input
                        type="text"
                        placeholder="e.g. Department of CSE, City University"
                        value={profileForm.officeAddress}
                        onChange={e => setProfileForm({ ...profileForm, officeAddress: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                    {/* Office Room */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Office Room</label>
                      <input
                        type="text"
                        placeholder="e.g. Room 502"
                        value={profileForm.officeRoom}
                        onChange={e => setProfileForm({ ...profileForm, officeRoom: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Phone Number</label>
                      <input
                        type="text"
                        placeholder="e.g. +880 17 1234 5678"
                        value={profileForm.phoneNumber}
                        onChange={e => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                        className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                      />
                    </div>

                  </div>

                  {/* Biography */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Bio / About</label>
                    <textarea
                      rows="4"
                      placeholder="Passionate about teaching and helping students improve their problem solving skills..."
                      value={profileForm.details}
                      onChange={e => setProfileForm({ ...profileForm, details: e.target.value })}
                      className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none resize-none"
                    />
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 shadow-teal-500/10 active:scale-98 disabled:opacity-75 cursor-pointer"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Changes
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* View Tab: Change Password */}
            {activeSubTab === "password" && (
              <>
                <div>
                  <h2 className="text-xl font-black text-teal-950">Change Password</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Configure your institutional credentials password</p>
                </div>

                <form onSubmit={handleSavePassword} className="space-y-6 text-xs font-semibold text-left">
                  
                  {hasPassword ? (
                    /* User already has a password (nxt time mode) */
                    <div className="space-y-6">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Current Password</label>
                        <div className="relative w-md-full">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type="password"
                            placeholder="Enter current password"
                            value={currentPassword}
                            onChange={e => setCurrentPassword(e.target.value)}
                            className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">New Password</label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                              <Lock className="w-4 h-4" />
                            </div>
                            <input
                              type="password"
                              placeholder="Enter new password"
                              value={newPassword}
                              onChange={e => setNewPassword(e.target.value)}
                              className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Confirm New Password</label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                              <Lock className="w-4 h-4" />
                            </div>
                            <input
                              type="password"
                              placeholder="Confirm new password"
                              value={confirmPassword}
                              onChange={e => setConfirmPassword(e.target.value)}
                              className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* User doesn't have a password configured (first time mode) */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Set Password</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type="password"
                            placeholder="Enter password"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Confirm Password</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            type="password"
                            placeholder="Confirm password"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Save Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 shadow-teal-500/10 active:scale-98 disabled:opacity-75 cursor-pointer"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Password
                    </button>
                  </div>

                </form>
              </>
            )}

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProfilePage;
