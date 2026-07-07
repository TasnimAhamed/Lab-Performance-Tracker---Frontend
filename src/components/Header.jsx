import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { Activity, ChevronDown, Loader2, LogOut, User as UserIcon } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import { useNavigate } from "react-router-dom";

const Header = () => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // ১. গ্লোবাল স্টোর ছাড়া সরাসরি localStorage থেকে ডেটা রিড করা
  const token = localStorage.getItem("token");
  
  // ব্যাকএন্ডের পাঠানো ইউজার অবজেক্ট লোকালস্টোরেজে JSON স্ট্রিং হিসেবে রাখলে এভাবে রিড করবেন
  const savedUser = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;

  // ২. সাইন আউট ফাংশন
  const handleSignOut = () => {
    localStorage.clear(); // সব টোকেন ও রোল ডিলিট করবে
    navigate("/", { replace: true }); // লগইন পেজে ব্যাক পাঠাবে
  };

  const handleGoogleLoginSuccess = async (tokenResponse) => {
    setIsLoading(true);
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
      setIsLoading(false);
    }
  };

  const handleGoogleLoginError = (error) => {
    console.error('Google Error:', error);
    toast.error('Google sign-in process failed.');
  };

  const login = useGoogleLogin({
    onSuccess: handleGoogleLoginSuccess,
    onError: handleGoogleLoginError,
  });

  return (
    <header className="sticky top-0 z-50 bg-[#E0FEF9]/80 backdrop-blur-md border-b border-[#bbf7ed] shadow-md transition-all duration-300">
      <div className="max-w-7xl mx-auto h-16 px-6 flex items-center justify-between">
        
        {/* Logo / Title Section */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 shadow-inner">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-gray-800 font-sans">
            PPS Lab Performance <span className="text-cyan-600">Tracker</span>
          </h1>
        </div>

        {token && savedUser ? (
          <div className="relative flex items-center gap-4">
            
            {/* গুগল প্রোফাইল পিকচার অথবা ডিফল্ট আইকন */}
            <button 
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 p-1.5 pr-3 rounded-xl hover:bg-cyan-500/5 active:scale-98 border border-transparent hover:border-cyan-500/10 transition-all duration-200"
            >
              {savedUser.profilePicture || savedUser.avatar ? (
                <img 
                  src={savedUser.profilePicture || savedUser.avatar} 
                  alt={savedUser.name} 
                  className="w-8 h-8 rounded-lg object-cover ring-2 ring-cyan-500/20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold">
                  {savedUser.name?.charAt(0).toUpperCase()}
                </div>
              )}
              
              <div className="hidden md:flex flex-col text-left">
                <span className="text-sm font-semibold text-gray-700 leading-none mb-0.5">{savedUser.name}</span>
                <span className="text-[11px] font-medium text-cyan-600 tracking-wider uppercase">{savedUser.role}</span>
              </div>

              <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)}></div>
                
                <div className="absolute right-0 top-12 z-50 w-56 mt-2 bg-white rounded-2xl border border-gray-100 shadow-xl py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      if (savedUser.role === 'Teacher') {
                        navigate('/teacher');
                      } else if (savedUser.role === 'Maintance') {
                        navigate('/maintance');
                      } else {
                        navigate('/student');
                      }
                    }}
                    className="w-[92%] mx-auto mt-1 flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-150"
                  >
                    <Activity className="w-4 h-4 text-cyan-600" />
                    <span>Dashboard</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      navigate("/profile");
                    }}
                    className="w-[92%] mx-auto mt-1 flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-150"
                  >
                    <UserIcon className="w-4 h-4 text-cyan-600" />
                    <span>Profile Settings</span>
                  </button>

                  <div className="h-px bg-gray-100 my-1.5 mx-3"></div>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleSignOut();
                    }}
                    className="w-[92%] mx-auto flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-all duration-150"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}

          </div>
        ) : (
          <button
            onClick={() => !isLoading && login()}
            disabled={isLoading}
            className={`flex items-center justify-center gap-3 rounded-xl border border-gray-200 bg-[#E0FEF9] px-4 py-2.5 text-gray-700 font-semibold transition-all duration-200 hover:bg-[#ccfaf1] hover:border-cyan-200 active:scale-[0.98] ${
              isLoading ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
            ) : (
              <FcGoogle size={20} />
            )}
            <span>{isLoading ? "Connecting..." : "Sign In with Google"}</span>
          </button>
        )}
        
      </div>


    </header>
  );
};

export default Header;