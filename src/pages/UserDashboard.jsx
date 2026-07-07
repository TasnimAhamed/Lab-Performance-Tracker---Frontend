import axios from "axios";
import { ArrowRight, BookOpen, Compass, Loader2, LogIn, RefreshCw, X } from "lucide-react";
import { useEffect, useState } from "react";
import toast from 'react-hot-toast';

const UserDashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState([]);
  const [labHistory, setLabHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [joinCode, setJoinCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const [activeSectionId, setActiveSectionId] = useState(null);
  const [sectionDetails, setSectionDetails] = useState(null);
  const [isSectionLoading, setIsSectionLoading] = useState(false);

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

  // ==========================================
  // ইউজার প্রোফাইল ফেচ (সেকশন চেক)
  // ==========================================
  const fetchUser = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${baseUrl}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const user = response.data.user;
      setCurrentUser(user);

      if (user?.sectionId) {
        await fetchDashboardData(user); // user প্যারামিটার হিসেবে পাঠান
      }
    } catch (err) {
      console.error("User fetch error:", err);
      toast.error("Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // ড্যাশবোর্ড ডেটা ফেচ (currentUser প্যারামিটার)
  // ==========================================
const fetchDashboardData = async (user) => {
  try {
    setIsDataLoading(true);
    setError(null);
    const token = localStorage.getItem("token");
    const response = await axios.get(`${baseUrl}/user/dashboard`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (response.data?.result) {
      const { user_labs, all_students_profile_in_this_section, total_problems, solved_problems } = response.data.result;

      // স্ট্যাটস (অপরিবর্তিত)
      const overallPercentage = total_problems > 0 ? Math.round((solved_problems / total_problems) * 25) : 0;
      const labsCompletedCount = Array.isArray(user_labs)
        ? user_labs.filter(lab => lab?.score > 0).length.toString()
        : "0";

      setStats([
        { title: "Problems solved", value: `${solved_problems || 0}/${total_problems || 0}`, isActive: false },
        { title: "Overall Mark", value: `${overallPercentage}`, isActive: true },
        { title: "Labs completed", value: labsCompletedCount, isActive: false },
      ]);

      // ল্যাব হিস্ট্রি (অপরিবর্তিত)
      setLabHistory((user_labs || []).map((item) => ({
        id: item.lab?._id || Math.random(),
        name: item.lab?.title || "Unknown Lab",
        date: item.lab?.date ? new Date(item.lab.date).toLocaleDateString('en-CA') : "N/A",
        solved: `${item.score || 0}/${item.lab?.totalProblems || 0}`,
        marks: item.lab?.totalProblems > 0
          ? Math.round((item.score / item.lab.totalProblems) * 25)
          : 0
      })));

      // 🏆 লিডারবোর্ড – সরাসরি (ব্যাকএন্ড ইতিমধ্যে ফিল্টার ও সর্ট করে দিয়েছে)
      const leaderboardData = (all_students_profile_in_this_section || []).map((student, index) => ({
        rank: `#${index + 1}`,
        name: student.userId?.name || "Student",
        isCurrentUser: student.userId?._id === user._id,
        problems: `${student.solved_problems || 0}/${total_problems || 0} problems`,
        percentage: total_problems > 0
          ? Math.round((student.solved_problems / total_problems) * 25)
          : 0
      }));

      setLeaderboard(leaderboardData);
    }
  } catch (err) {
    console.error("Dashboard data fetch error:", err);
    setError("Failed to load dashboard data.");
    toast.error("Could not load dashboard");
  } finally {
    setIsDataLoading(false);
  }
};

  const handleJoinSection = async () => {
    if (!joinCode.trim()) {
      toast.error("Please enter a join code");
      return;
    }
    try {
      setIsJoining(true);
      await axios.post(`${baseUrl}/user/join`, { joinToken: joinCode }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      toast.success("Successfully joined the section!");
      setJoinCode("");
      setShowJoinModal(false);
      await fetchUser(); // রিফ্রেশ
    } catch (err) {
      console.error("Join error:", err);
      toast.error(err.response?.data?.message || "Failed to join. Check your code.");
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeaveSection = async (sectionId) => {
    askConfirmation({
      title: "Leave Section",
      message: "Are you sure you want to leave this section? This will delete your progress/scores for this section.",
      isDanger: true,
      onConfirm: async () => {
        try {
          setIsDataLoading(true);
          const token = localStorage.getItem("token");
          await axios.post(`${baseUrl}/user/leave`, { sectionId }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          toast.success("Successfully left the section!");
          await fetchUser();
        } catch (err) {
          console.error("Leave section error:", err);
          toast.error(err.response?.data?.message || "Failed to leave section.");
        } finally {
          setIsDataLoading(false);
        }
      }
    });
  };

  // ==========================================
  // হেল্পার: মার্ক ব্যাজ কালার
  // ==========================================
  const getMarkBadgeClass = (marks) => {
    if (marks >= 80) return "bg-green-100 text-green-700";
    if (marks >= 50) return "bg-yellow-100 text-yellow-700";
    return "bg-red-100 text-red-700";
  };

  const fetchSectionDetails = async (sectionId) => {
    try {
      setIsSectionLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${baseUrl}/user/dashboard?sectionId=${sectionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.result) {
        setSectionDetails(response.data.result);
      }
    } catch (err) {
      console.error("Section details fetch error:", err);
      toast.error("Failed to load section details");
    } finally {
      setIsSectionLoading(false);
    }
  };

  // ==========================================
  // ইফেক্ট
  // ==========================================
  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (activeSectionId) {
      fetchSectionDetails(activeSectionId);
    } else {
      setSectionDetails(null);
    }
  }, [activeSectionId]);

  // ==========================================
  // রেন্ডার
  // ==========================================

  // লোডিং
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#E0FEF9] flex items-center justify-center">
        <div className="text-center space-y-2">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-600 mx-auto" />
          <p className="text-sm font-semibold text-teal-900">Loading your profile & lab stats...</p>
        </div>
      </div>
    );
  }

  // এরর স্টেট
  if (error) {
    return (
      <div className="min-h-screen bg-[#E0FEF9] flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl border border-red-100 shadow-md max-w-md w-full text-center space-y-4">
          <p className="text-sm font-medium text-red-600">{error}</p>
          <button
            onClick={() => fetchUser()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  // মূল ড্যাশবোর্ড
  return (
    <div className="min-h-screen bg-[#E0FEF9] p-4 md:p-8 font-sans text-teal-950">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* হেডার */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-2xl font-black text-teal-950 tracking-tight">
              👋 Welcome Back, {currentUser?.name || "Student"}!
            </h1>
          </div>
          <button
            onClick={() => fetchUser()}
            disabled={isDataLoading}
            className="self-start sm:self-auto p-2 bg-white hover:bg-teal-50 border border-teal-100/80 rounded-xl transition-colors shadow-sm text-gray-600 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isDataLoading ? "animate-spin" : ""}`} />
          </button>
        </div>



        {/* সেকশন লিস্ট এবং জয়েন সেকশন রো */}
        {!activeSectionId ? (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex justify-between items-center border-b border-teal-100/50 pb-3">
              <h2 className="text-lg font-bold text-teal-950 tracking-tight">
                My Sections
              </h2>
              <button
                onClick={() => setShowJoinModal(true)}
                className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-cyan-500/10 flex items-center gap-1.5"
              >
                <span>+ Join Section</span>
              </button>
            </div>

            {currentUser?.sectionIds && currentUser.sectionIds.length > 0 ? (
              <div className="space-y-4">
                {currentUser.sectionIds.map((sec) => {
                  const teacherNames = sec.teacherIds && sec.teacherIds.length > 0
                    ? sec.teacherIds.map(t => t.name).join(', ')
                    : 'Unknown Teacher';
                  return (
                    <div 
                      key={sec._id} 
                      onClick={() => setActiveSectionId(sec._id)}
                      className="cursor-pointer bg-white p-6 rounded-3xl border-2 border-teal-100/40 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:shadow-md hover:border-teal-200 transition-all group"
                    >
                      <div className="space-y-3 w-full sm:w-auto">
                        {/* Top: Section, Semester, Course Code */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-cyan-50 text-cyan-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                            {sec.courseCode || 'N/A'}
                          </span>
                          <span className="bg-teal-50 text-teal-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                            {sec.semester || 'N/A'}
                          </span>
                          <span className="bg-gray-50 text-gray-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                            {sec.name || 'N/A'}
                          </span>
                        </div>
                        
                        {/* Middle: Course Name */}
                        <div>
                          <h3 className="font-extrabold text-lg text-teal-950 group-hover:text-teal-600 transition-colors">
                            {sec.courseName || 'N/A'}
                          </h3>
                        </div>
                        
                        {/* Below: Teacher name */}
                        <div>
                          <p className="text-xs text-gray-400 font-semibold">
                            Teacher: {teacherNames}
                          </p>
                        </div>
                      </div>

                      {/* Right: Leave Section button */}
                      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLeaveSection(sec._id);
                          }}
                          className="bg-red-50 hover:bg-red-100 text-red-600 px-3 py-1.5 rounded-xl border border-red-100 text-xs font-semibold transition-all"
                        >
                          Leave Section
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-teal-200 shadow-sm space-y-4">
                <Compass className="w-12 h-12 text-teal-300 mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-bold text-teal-950">No joined sections yet</h3>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto">
                    You are not enrolled in any section. Click "Join Section" to enter a code provided by your teacher.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ================= সিলেক্টেড সেকশন ওয়ার্কস্পেস ================= */
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header: Title and Back button */}
            <div className="bg-white p-6 rounded-3xl border-2 border-teal-100/40 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                {(() => {
                  const activeSec = currentUser?.sectionIds?.find(s => s._id === activeSectionId) || currentUser?.sectionId;
                  return (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="bg-cyan-50 text-cyan-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                          {activeSec?.courseCode || 'N/A'}
                        </span>
                        <span className="bg-teal-50 text-teal-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                          {activeSec?.semester || 'N/A'}
                        </span>
                        <span className="bg-gray-50 text-gray-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                          {activeSec?.name || 'N/A'}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-teal-950">
                        {activeSec?.courseName || 'N/A'}
                      </h2>
                    </>
                  );
                })()}
              </div>
              <button
                onClick={() => setActiveSectionId(null)}
                className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs px-4 py-2.5 rounded-xl border border-teal-100 transition-all flex items-center gap-1.5 shadow-sm"
              >
                ← Back to Sections
              </button>
            </div>

            {isSectionLoading ? (
              <div className="bg-white p-12 rounded-3xl text-center border-2 border-teal-100/40 shadow-sm">
                <Loader2 className="w-8 h-8 text-teal-500 animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-500 font-semibold animate-pulse">Loading section details...</p>
              </div>
            ) : (
              sectionDetails && (
                <div className="space-y-8">
                  {/* Lab Days and Performance (Full Width) */}
                  <div className="w-full space-y-4">
                    <div className="flex justify-between items-center px-1">
                      <h3 className="font-bold text-teal-950 text-sm">Lab Days & Performance</h3>
                      <span className="text-xs text-gray-400 font-semibold">
                        Total Solved: {sectionDetails.solved_problems || 0}/{sectionDetails.total_problems || 0}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {sectionDetails.user_labs && sectionDetails.user_labs.length > 0 ? (
                        sectionDetails.user_labs.map((item) => {
                          const totalProblems = item.totalProblems || 0;
                          const solved = item.solved || 0;
                          return (
                            <div key={item.lab?._id} className="bg-white p-5 rounded-3xl border border-teal-100/30 shadow-sm flex flex-col justify-between hover:border-teal-200 transition-colors h-fit gap-4">
                              <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                  <h4 className="font-bold text-gray-800 text-xs">
                                    {item.lab?.title || 'Lab'}
                                  </h4>
                                  {item.lab?.topic && (
                                    <p className="text-[10px] text-gray-400 font-normal">
                                      Topic: {item.lab.topic}
                                    </p>
                                  )}
                                  <p className="text-[9px] text-gray-400 font-normal">
                                    Date: {item.lab?.date ? new Date(item.lab.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                                  </p>
                                </div>
                                {/* Attendance Badge */}
                                <div>
                                  <span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider border ${
                                    item.attendance === 'Present'
                                      ? "bg-green-50 text-green-700 border-green-200"
                                      : item.attendance === 'Absent'
                                      ? "bg-red-50 text-red-700 border-red-200"
                                      : "bg-gray-100 text-gray-500 border-gray-200"
                                  }`}>
                                    {item.attendance === 'N/A' ? 'Not Marked' : item.attendance}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between border-t border-gray-50 pt-3">
                                <div className="bg-[#EDFBF8] border border-teal-100/30 px-3 py-1.5 rounded-xl text-center w-full">
                                  <span className="block text-[8px] text-gray-400 font-bold uppercase tracking-wider">Solved Problems</span>
                                  <span className="text-teal-700 font-extrabold text-xs">
                                    {solved}/{totalProblems}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="col-span-full bg-white p-8 rounded-2xl text-center border border-dashed border-teal-200">
                          <p className="text-xs text-gray-500 font-medium">No labs created in this section yet.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Leaderboard (Full Width) */}
                  <div className="w-full space-y-4">
                    <h3 className="font-bold text-teal-950 text-sm px-1">Leaderboard</h3>
                    <div className="bg-white rounded-3xl border border-teal-100/30 shadow-sm overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#EDFBF8] border-b border-teal-100/30 text-[10px] text-gray-400 font-bold uppercase tracking-wider select-none">
                            <th className="py-3 px-6 w-20 text-center">Rank</th>
                            <th className="py-3 px-6">Student</th>
                            <th className="py-3 px-6 text-right">Solved</th>
                          </tr>
                        </thead>
                        <tbody className="text-xs font-semibold text-teal-950 divide-y divide-gray-50">
                          {sectionDetails.all_students_profile_in_this_section && sectionDetails.all_students_profile_in_this_section.length > 0 ? (
                            sectionDetails.all_students_profile_in_this_section.map((item, index) => {
                              const isMe = item.userId?._id === currentUser?._id;
                              let rankBadge = `${index + 1}`;
                              if (index === 0) rankBadge = "🥇 1";
                              else if (index === 1) rankBadge = "🥈 2";
                              else if (index === 2) rankBadge = "🥉 3";

                              return (
                                <tr key={item.userId?._id} className={`${isMe ? 'bg-cyan-50/40' : 'hover:bg-cyan-50/10'} transition-colors`}>
                                  <td className="py-4 px-6 font-black text-center text-sm text-gray-500">{rankBadge}</td>
                                  <td className="py-4 px-6">
                                    <span className={`${isMe ? 'text-teal-700 font-black' : 'text-gray-800'} text-sm`}>
                                      {item.userId?.name || 'Student'}
                                      {isMe && <span className="ml-2 text-[9px] bg-teal-100 text-teal-700 px-2 py-0.5 rounded font-bold uppercase tracking-wide">You</span>}
                                    </span>
                                  </td>
                                  <td className="py-4 px-6 text-right font-black text-sm text-gray-700">
                                    {item.solved_problems || 0}/{sectionDetails.total_problems || 0}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={3} className="py-8 text-center text-gray-400 text-xs font-medium">No student data.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Join Section Popup Modal */}
        {showJoinModal && (
          <div className="fixed inset-0 bg-teal-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div 
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in-95 duration-200 relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button on Modal Card */}
              <button 
                onClick={() => setShowJoinModal(false)}
                className="absolute top-4 right-4 p-1.5 hover:bg-gray-100 rounded-xl transition-colors text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-8 text-center space-y-6">
                <div className="w-16 h-16 bg-cyan-50 text-cyan-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                  <LogIn className="w-8 h-8" />
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-teal-950">
                    Join a Section
                  </h2>
                  <p className="text-sm text-gray-500">
                    Enter the join code provided by your teacher
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <input
                    type="text"
                    placeholder="Enter Join Code (e.g., CSE-ABC123)"
                    className="w-full bg-[#EDFBF8] border border-teal-100 p-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-300 font-semibold tracking-wider placeholder:font-normal placeholder:tracking-normal text-center text-teal-950 uppercase"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinSection()}
                  />
                  <button
                    onClick={handleJoinSection}
                    disabled={isJoining}
                    className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3.5 rounded-xl transition-all shadow-md shadow-cyan-500/10 disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {isJoining ? (
                      <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                    ) : (
                      "Join Section"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Custom Confirmation Modal */}
        {confirmModal.isOpen && (
          <div className="fixed inset-0 bg-teal-950/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200 border border-teal-50 space-y-6">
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
                  className="flex-1 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-gray-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className={`flex-1 py-3 text-white rounded-xl shadow-md transition-all ${confirmModal.isDanger ? 'bg-red-500 hover:bg-red-600 shadow-red-500/10' : 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/10'}`}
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

export default UserDashboard;