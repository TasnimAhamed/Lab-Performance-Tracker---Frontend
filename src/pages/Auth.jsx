import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Trophy, ShieldCheck, Key, Lock, User as UserIcon, Loader2 } from "lucide-react";
import { useGoogleLogin } from "@react-oauth/google";
import { FcGoogle } from "react-icons/fc";
import axios from "axios";
import toast from "react-hot-toast";

const Auth = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("google"); // "google" or "credentials"
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Redirect users who are already logged in to their respective dashboards
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user"));

    if (token && user) {
      if (user.role === "Teacher") {
        navigate("/teacher", { replace: true });
      } else if (user.role === "Maintance") {
        navigate("/maintance", { replace: true });
      } else {
        navigate("/student", { replace: true });
      }
    }
  }, [navigate]);

  const handleLocalLogin = async (e) => {
    e.preventDefault();
    if (!employeeId || !password) {
      toast.error("Both User ID and Password are required");
      return;
    }

    setIsSubmitting(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
      const res = await axios.post(`${baseUrl}/auth/login-local`, {
        employeeId,
        password
      });

      if (res.data?.success) {
        const { token, user } = res.data;
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', user.role);
        localStorage.setItem('user', JSON.stringify(user));

        toast.success('Successfully logged in!');
        
        setTimeout(() => {
          if (user.role === 'Teacher') {
            navigate('/teacher', { replace: true });
          } else if (user.role === 'Maintance') {
            navigate('/maintance', { replace: true });
          } else {
            navigate('/student', { replace: true });
          }
        }, 1000);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed! Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLoginSuccess = async (tokenResponse) => {
    setIsGoogleLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
      const accessToken = tokenResponse.access_token;
      
      const res = await axios.post(`${baseUrl}/auth/google`, {
        idToken: accessToken,
      });

      if (res.data.success) {
        const { token, user } = res.data;
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', user.role);
        localStorage.setItem('user', JSON.stringify(user));

        toast.success('Successfully logged in!');
        
        setTimeout(() => {
          if (user.role === 'Teacher') {
            navigate('/teacher', { replace: true });
          } else if (user.role === 'Maintance') {
            navigate('/maintance', { replace: true });
          } else {
            navigate('/student', { replace: true });
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Auth Error:', error);
      toast.error(error.response?.data?.message || 'Login failed! Please check your server.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleLoginError = (error) => {
    console.error('Google Error:', error);
    toast.error('Google sign-in process failed.');
  };

  const loginWithGoogle = useGoogleLogin({
    onSuccess: handleGoogleLoginSuccess,
    onError: handleGoogleLoginError,
  });

  return (
    <div className="w-full min-h-[calc(100vh-8rem)] bg-gradient-to-br from-[#f0fdfa] via-[#e6fbf7] to-[#e0fef9] py-16 px-6 font-sans text-gray-800 flex flex-col justify-center items-center">
      
      {/* Hero Section */}
      <div className="max-w-4xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-100/60 border border-cyan-200/50 text-cyan-700 text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
          DIU Structured Programming Edition
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-gray-900 leading-tight">
          Track, Analyze & Excel in <br />
          <span className="bg-gradient-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent">
            PPS Lab Performance
          </span>
        </h1>
        
        <p className="text-base md:text-lg text-gray-500 font-medium max-w-2xl mx-auto leading-relaxed">
          A dedicated portal for monitoring student problem-solving stats, viewing section grades, and tracking progress in real-time programming sessions.
        </p>
      </div>

      {/* Login Card Section */}
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-teal-100/40 shadow-xl shadow-cyan-500/5 mt-10 space-y-6">
        {/* Tab Header */}
        <div className="flex bg-teal-50/50 p-1.5 rounded-2xl border border-teal-100/30">
          <button
            onClick={() => setActiveTab("google")}
            className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "google"
                ? "bg-teal-600 text-white shadow-md"
                : "text-gray-500 hover:text-teal-950"
            }`}
          >
            <FcGoogle className="w-4 h-4 bg-white rounded-full p-0.5" />
            Google Sign-In
          </button>
          <button
            onClick={() => setActiveTab("credentials")}
            className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "credentials"
                ? "bg-teal-600 text-white shadow-md"
                : "text-gray-500 hover:text-teal-950"
            }`}
          >
            <Key className="w-4 h-4" />
            Institutional ID
          </button>
        </div>

        {/* Tab Content: Google Login */}
        {activeTab === "google" && (
          <div className="space-y-4 py-4 text-center">
            <p className="text-xs text-gray-400 font-medium leading-relaxed">
              First time logging in? You must sign in with Google first to register your profile.
            </p>
            <button
              onClick={() => !isGoogleLoading && loginWithGoogle()}
              disabled={isGoogleLoading}
              className={`w-full flex items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-[#E0FEF9] hover:bg-[#ccfaf1] hover:border-cyan-200 px-5 py-3 text-gray-700 font-bold text-xs transition-all active:scale-[0.98] cursor-pointer ${
                isGoogleLoading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
              ) : (
                <FcGoogle size={18} />
              )}
              <span>{isGoogleLoading ? "Connecting..." : "Sign In with Google"}</span>
            </button>
          </div>
        )}

        {/* Tab Content: ID & Password Login */}
        {activeTab === "credentials" && (
          <form onSubmit={handleLocalLogin} className="space-y-4 text-left text-xs font-semibold">
            {/* User ID */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">User ID (Employee ID / Student ID)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="e.g. CSE-1023 or 2021-2-60-032"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 pl-10 pr-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-98 disabled:opacity-75 cursor-pointer text-xs uppercase tracking-wider font-bold"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Key className="w-4 h-4" />
                )}
                Log In
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Feature Cards Section */}
      <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-8 mt-20">
        
        {/* Student Feature Card */}
        <div className="bg-white/85 backdrop-blur-sm p-8 rounded-3xl border border-teal-100/40 shadow-md hover:shadow-xl hover:border-cyan-200 transition-all duration-300 group">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform duration-300">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-800 mb-2">For Students</h3>
          <p className="text-sm text-gray-500 leading-relaxed font-medium">
            Enroll in your class section using a join code, track your solved problem metrics, monitor overall grades, and view your position on the class leaderboard.
          </p>
        </div>

        {/* Teacher Feature Card */}
        <div className="bg-white/85 backdrop-blur-sm p-8 rounded-3xl border border-teal-100/40 shadow-md hover:shadow-xl hover:border-cyan-200 transition-all duration-300 group">
          <div className="w-12 h-12 rounded-2xl bg-teal-50/10 text-teal-600 flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform duration-300">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-800 mb-2">For Teachers</h3>
          <p className="text-sm text-gray-500 leading-relaxed font-medium">
            Record weekly lab tasks, update marks inline through an interactive accordion layout, manage student enrollment, and generate join codes dynamically.
          </p>
        </div>

        {/* Maintenance Feature Card */}
        <div className="bg-white/85 backdrop-blur-sm p-8 rounded-3xl border border-teal-100/40 shadow-md hover:shadow-xl hover:border-cyan-200 transition-all duration-300 group">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform duration-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-800 mb-2">For Admin & Maintenance</h3>
          <p className="text-sm text-gray-500 leading-relaxed font-medium">
            Oversee all users in the system, configure roles (Student / Teacher), manage system settings, and perform database-wide cleanups when needed.
          </p>
        </div>

      </div>

    </div>
  );
};

export default Auth;