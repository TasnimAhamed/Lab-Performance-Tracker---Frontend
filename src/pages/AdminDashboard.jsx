import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Loader2, RefreshCw, Trash2, Plus, Edit, PlusCircle, CheckCircle, XCircle, Users, Check, X, Award, BarChart3, HelpCircle, FileDown, Calendar, ClipboardList } from "lucide-react";
import axios from "axios";
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const { sectionId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Students"); // Default to Students Ranking
  const [showAddLabForm, setShowAddLabForm] = useState(false);
  const [expandedStudentId, setExpandedStudentId] = useState(null);
  const [editScores, setEditScores] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  // ডেটা স্টেটস
  const [labs, setLabs] = useState([]);
  const [students, setStudents] = useState([]);
  const [teacher, setTeacher] = useState({ name: "", email: "", joinToken: "" });

  const [sections, setSections] = useState([]);
  const activeSectionId = sectionId || null;
  const [stats, setStats] = useState({ totalSections: 0, totalStudents: 0, totalLabs: 0, totalProblems: 0 });
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [showEditSectionModal, setShowEditSectionModal] = useState(false);

  // ল্যাব দিন ভিত্তিক ডেটা স্টেটস (Problems & Attendance)
  const [rawScores, setRawScores] = useState([]);
  const [activeLabId, setActiveLabId] = useState(null); // Selected Lab Day in Lab Days tab
  const [showAddProblemModal, setShowAddProblemModal] = useState(false);
  const [showEditProblemModal, setShowEditProblemModal] = useState(false);
  const [studentsSortBy, setStudentsSortBy] = useState("score"); // 'score' | 'name' | 'attendance'

  // নতুন সেকশন এবং এডিট সেকশন ফর্ম স্টেট
  const [newSection, setNewSection] = useState({
    name: "",
    courseCode: "",
    courseName: "",
    semester: "",
    joinToken: ""
  });

  const [editSection, setEditSection] = useState({
    _id: "",
    name: "",
    courseCode: "",
    courseName: "",
    semester: "",
    joinToken: ""
  });

  // নতুন ল্যাব ফর্ম (NO DURATION field!)
  const [newLab, setNewLab] = useState({
    title: "",
    date: new Date().toISOString().split('T')[0],
    topic: "",
    description: "",
    status: "Active"
  });

  // নতুন প্রবলেম ফর্ম স্টেট
  const [newProblem, setNewProblem] = useState({
    title: "",
    difficulty: "Easy",
    description: ""
  });

  // এডিট প্রবলেম ফর্ম স্টেট
  const [editProblem, setEditProblem] = useState({
    _id: "",
    title: "",
    difficulty: "Easy",
    description: ""
  });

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

  const [showEditLabModal, setShowEditLabModal] = useState(false);
  const [editLabForm, setEditLabForm] = useState({
    _id: "",
    title: "",
    date: "",
    topic: "",
    description: "",
    status: "Active"
  });

  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
  const token = localStorage.getItem("token");
  const config = { headers: { Authorization: `Bearer ${token}` } };

  // ল্যাব কাউন্ট অনুযায়ী ডিফল্ট টাইটেল
  useEffect(() => {
    if (Array.isArray(labs)) {
      setNewLab(prev => ({ ...prev, title: "Lab " + (labs.length + 1) }));
    }
  }, [labs]);

  // ==========================================
  // ডেটা লোড
  // ==========================================

  // সেকশনসমূহ এবং ওভারঅল স্ট্যাটাস লোড করা
  const fetchSectionsList = async () => {
    try {
      const res = await axios.get(`${baseUrl}/admin/sections`, config);
      if (res.data?.success) {
        const sectionsData = res.data.sections || [];
        setSections(sectionsData);
        setStats(res.data.stats || { totalSections: 0, totalStudents: 0, totalLabs: 0, totalProblems: 0 });
      }
    } catch (error) {
      console.error("Fetch Sections Error:", error);
      toast.error("Failed to load sections list.");
    }
  };

  const handleDeleteSection = async (sectionId) => {
    askConfirmation({
      title: "Delete Section",
      message: "⚠️ Irreversible Action! Are you sure you want to permanently delete this section? All student scores, submissions, and lab days belonging to this section will be wiped out forever.",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await axios.delete(`${baseUrl}/admin/sections/${sectionId}`, config);
          if (res.data?.success) {
            toast.success("Section deleted successfully!");
            setShowEditSectionModal(false);
            navigate('/teacher');
            await fetchSectionsList();
          }
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to delete section");
        }
      }
    });
  };

  // একটি সেকশনের বিস্তারিত ডেটা লোড করা
  const fetchSectionDetails = async (sectionId) => {
    if (!sectionId) return;
    try {
      setIsLoading(true);
      const overviewRes = await axios.get(`${baseUrl}/admin/overview?sectionId=${sectionId}`, config);
      if (overviewRes.data?.success) {
        const data = overviewRes.data;
        setLabs(data.labs || []);
        const allUsers = Array.isArray(data.users) ? data.users : [];
        const onlyStudents = allUsers.filter(user => user?.role === 'Student');
        setStudents(onlyStudents);
        setRawScores(data.scores || []);
        setTeacher(prev => ({ ...prev, joinToken: data.joinToken || "" }));
      }
    } catch (error) {
      console.error("Dashboard Data Fetch Error:", error);
      toast.error("Failed to load section details");
    } finally {
      setIsLoading(false);
    }
  };

  // মাউন্টে প্রোফাইল এবং সেকশন লিস্ট লোড করা
  useEffect(() => {
    const initDashboard = async () => {
      if (!token) return;
      try {
        setIsLoading(true);
        // ১. টিচার প্রোফাইল
        const profileRes = await axios.get(`${baseUrl}/auth/me`, config);
        if (profileRes.data?.success) {
          const tData = profileRes.data.data || profileRes.data.result;
          if (tData) {
            setTeacher(prev => ({
              ...prev,
              name: tData.name || "",
              email: tData.email || ""
            }));
          }
        }
        // ২. সেকশনসমূহ লোড করা (কোনো সেকশন অটো-সিলেক্ট হবে না)
        await fetchSectionsList();
      } catch (error) {
        console.error("Init Dashboard Error:", error);
      } finally {
        setIsLoading(false);
      }
    };
    initDashboard();
  }, [token]);

  // সিলেক্টেড সেকশন পরিবর্তন হলে সেটির ডেটা রিফ্রেশ করা
  useEffect(() => {
    if (activeSectionId) {
      fetchSectionDetails(activeSectionId);
      setActiveLabId(null); // Reset selected lab day view
    } else {
      setLabs([]);
      setStudents([]);
      setRawScores([]);
      setTeacher(prev => ({ ...prev, joinToken: "" }));
      // যখন মূল ড্যাশবোর্ডে ফিরে আসি তখন পরিসংখ্যান রিফ্রেশ করা
      if (token) fetchSectionsList();
    }
  }, [activeSectionId]);

  // ==========================================
  // প্রবলেমস এবং সাবমিশনস লজিক
  // ==========================================

  // প্রবলেম যোগ করা
  const handleAddProblem = async (e) => {
    e.preventDefault();
    if (!newProblem.title) {
      toast.error("Problem Title is required");
      return;
    }
    try {
      const res = await axios.post(`${baseUrl}/admin/labs/${activeLabId}/problems`, newProblem, config);
      if (res.data?.success) {
        toast.success("Problem added successfully");
        setShowAddProblemModal(false);
        setNewProblem({ title: "", difficulty: "Easy", description: "" });
        await fetchSectionDetails(activeSectionId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add problem");
    }
  };

  // প্রবলেম আপডেট
  const handleUpdateProblem = async (e) => {
    e.preventDefault();
    if (!editProblem.title) {
      toast.error("Problem Title is required");
      return;
    }
    try {
      const res = await axios.put(`${baseUrl}/admin/labs/${activeLabId}/problems/${editProblem._id}`, editProblem, config);
      if (res.data?.success) {
        toast.success("Problem updated successfully");
        setShowEditProblemModal(false);
        await fetchSectionDetails(activeSectionId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update problem");
    }
  };

  // প্রবলেম ডিলিট
  const handleDeleteProblem = async (problemId) => {
    askConfirmation({
      title: "Delete Problem",
      message: "Are you sure you want to delete this problem? All student scores for this problem will be wiped.",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await axios.delete(`${baseUrl}/admin/labs/${activeLabId}/problems/${problemId}`, config);
          if (res.data?.success) {
            toast.success("Problem deleted successfully");
            await fetchSectionDetails(activeSectionId);
          }
        } catch (error) {
          toast.error("Failed to delete problem");
        }
      }
    });
  };

  // ইনলাইন স্কোর টিগল করা (Failed <-> Solved)
  const handleToggleSubmission = async (studentId, problemId, currentStatus) => {
    const nextStatus = currentStatus === 'Solved' ? 'Failed' : 'Solved';

    // Optimistic Update
    setRawScores(prev => prev.map(score => {
      if (score.studentId === studentId && score.labId === activeLabId) {
        const exist = score.submissions.some(sub => sub.problemId === problemId);
        let nextSubmissions;
        if (!exist) {
          nextSubmissions = [...score.submissions, { problemId, status: nextStatus }];
        } else {
          nextSubmissions = score.submissions.map(sub => sub.problemId === problemId ? { ...sub, status: nextStatus } : sub);
        }
        const solvedCount = nextSubmissions.filter(sub => sub.status === 'Solved').length;
        return {
          ...score,
          submissions: nextSubmissions,
          score: solvedCount * 1
        };
      }
      return score;
    }));

    try {
      await axios.put(`${baseUrl}/admin/labs/${activeLabId}/submissions`, { studentId, problemId, status: nextStatus }, config);
      // ব্যাকএন্ডের থেকে কনফার্মড ভ্যালু আপডেট করা
      const overviewRes = await axios.get(`${baseUrl}/admin/overview?sectionId=${activeSectionId}`, config);
      if (overviewRes.data?.success) {
        setRawScores(overviewRes.data.scores || []);
      }
    } catch (error) {
      console.error("Toggle submission status error:", error);
      toast.error("Failed to update status");
      await fetchSectionDetails(activeSectionId);
    }
  };

  // উপস্থিতি টিগল (Present -> Absent -> N/A)
  const handleToggleAttendance = async (studentId, currentAttendance) => {
    let nextAttendance;
    if (currentAttendance === 'Present') nextAttendance = 'Absent';
    else if (currentAttendance === 'Absent') nextAttendance = 'N/A';
    else nextAttendance = 'Present'; // initially N/A -> Present

    // Optimistic Update
    setRawScores(prev => prev.map(score => {
      if (score.studentId === studentId && score.labId === activeLabId) {
        return {
          ...score,
          attendance: nextAttendance
        };
      }
      return score;
    }));

    try {
      const attendanceList = [{ studentId, attendance: nextAttendance }];
      await axios.put(`${baseUrl}/admin/labs/${activeLabId}/attendance`, { attendanceList }, config);
    } catch (error) {
      console.error("Toggle attendance error:", error);
      toast.error("Failed to update attendance");
      await fetchSectionDetails(activeSectionId);
    }
  };

  // ==========================================
  // অন্যান্য হ্যান্ডলার ফাংশন
  // ==========================================

  // নতুন সেকশন তৈরি
  const handleCreateSection = async (e) => {
    e.preventDefault();
    if (!newSection.name || !newSection.courseCode || !newSection.semester) {
      toast.error("Name, Course Code, and Semester are required.");
      return;
    }

    try {
      const res = await axios.post(`${baseUrl}/admin/sections`, newSection, config);
      if (res.data?.success) {
        toast.success("Section created successfully!");
        setShowAddSectionModal(false);
        setNewSection({ name: "", courseCode: "", courseName: "", semester: "", joinToken: "" });
        await fetchSectionsList();
        // নতুন সেকশনের পেজে রিডাইরেক্ট
        navigate(`/teacher/section/${res.data.section._id}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create section");
    }
  };

  // সেকশন আপডেট
  const handleUpdateSection = async (e) => {
    e.preventDefault();
    if (!editSection.name || !editSection.courseCode || !editSection.semester) {
      toast.error("Name, Course Code, and Semester are required.");
      return;
    }

    try {
      const res = await axios.put(`${baseUrl}/admin/sections/${editSection._id}`, editSection, config);
      if (res.data?.success) {
        toast.success("Section updated successfully!");
        setShowEditSectionModal(false);
        await fetchSectionsList();
        if (activeSectionId === editSection._id) {
          setTeacher(prev => ({ ...prev, joinToken: editSection.joinToken }));
          fetchSectionDetails(editSection._id);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update section");
    }
  };

  // নতুন ল্যাব ডে তৈরি
  const handleCreateLab = async (e) => {
    e.preventDefault();
    if (!newLab.title || !newLab.date) {
      toast.error("Title and Date are required");
      return;
    }
    try {
      const res = await axios.post(`${baseUrl}/admin/labs`, { ...newLab, sectionId: activeSectionId }, config);
      if (res.data?.success) {
        toast.success("Lab Day created successfully");
        setShowAddLabForm(false);
        setNewLab({
          title: "",
          date: new Date().toISOString().split('T')[0],
          topic: "",
          description: "",
          status: "Active"
        });
        await fetchSectionsList();
        await fetchSectionDetails(activeSectionId);
      }
    } catch (error) {
      toast.error("Failed to create Lab Day");
    }
  };

  // ল্যাব ডে ডিলিট
  const handleDeleteLabDay = async (id) => {
    askConfirmation({
      title: "Delete Lab Day",
      message: "Are you sure you want to delete this Lab Day? All student scores and submissions for this day will be deleted forever.",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await axios.delete(`${baseUrl}/admin/labs/${id}`, config);
          if (res.data?.success) {
            toast.success("Lab Day deleted successfully");
            setActiveLabId(null);
            await fetchSectionsList();
            await fetchSectionDetails(activeSectionId);
          }
        } catch (error) {
          toast.error("Failed to delete Lab Day");
        }
      }
    });
  };

  const openEditLabModal = () => {
    if (selectedLab) {
      setEditLabForm({
        _id: selectedLab._id,
        title: selectedLab.title,
        date: selectedLab.date ? new Date(selectedLab.date).toISOString().split('T')[0] : "",
        topic: selectedLab.topic || "",
        description: selectedLab.description || "",
        status: selectedLab.status || "Active"
      });
      setShowEditLabModal(true);
    }
  };

  const handleUpdateLabDay = async (e) => {
    e.preventDefault();
    if (!editLabForm.title || !editLabForm.date) {
      toast.error("Title and Date are required");
      return;
    }
    try {
      const res = await axios.put(`${baseUrl}/admin/labs/${editLabForm._id}`, editLabForm, config);
      if (res.data?.success) {
        toast.success("Lab Day updated successfully");
        setShowEditLabModal(false);
        await fetchSectionDetails(activeSectionId);
      }
    } catch (error) {
      toast.error("Failed to update Lab Day");
    }
  };

  // স্টুডেন্ট রিমুভ
  const handleRemoveStudent = async (studentId) => {
    askConfirmation({
      title: "Remove Student",
      message: "Are you sure you want to remove this student from the section?",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await axios.delete(`${baseUrl}/admin/users/${studentId}?sectionId=${activeSectionId}`, config);
          if (res.data.success) {
            setStudents((prev) => prev.filter((s) => s._id !== studentId));
            await fetchSectionsList();
            toast.success("Student removed successfully!");
          }
        } catch (error) {
          toast.error("Failed to remove student.");
        }
      }
    });
  };

  // টোকেন রিজেনারেট
  const handleRegenerateToken = async () => {
    try {
      const res = await axios.post(`${baseUrl}/admin/token/regenerate`, { sectionId: activeSectionId }, config);
      if (res.data.success && res.data.joinToken) {
        setTeacher(prev => ({ ...prev, joinToken: res.data.joinToken }));
        setSections(prev => prev.map(s => s._id === activeSectionId ? { ...s, joinToken: res.data.joinToken } : s));
        toast.success("Token regenerated successfully!");
      }
    } catch (error) {
      toast.error("Failed to regenerate token.");
    }
  };

  // সেকশন ক্লিয়ার
  const handleClearSection = async () => {
    askConfirmation({
      title: "Wipe Section Data",
      message: "⚠️ Danger! Are you sure you want to permanently remove all students and their scores? This cannot be undone.",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await axios.post(`${baseUrl}/admin/danger/clear`, { sectionId: activeSectionId }, config);
          if (res.data.success) {
            setStudents([]);
            setLabs([]);
            setRawScores([]);
            await fetchSectionsList();
            toast.success("Section data cleared successfully!");
          }
        } catch (error) {
          toast.error("Failed to clear section.");
        }
      }
    });
  };

  // ==========================================
  // গণনা ও ফিল্টারিং লজিক (তালিকাসমূহ)
  // ==========================================

  // স্টুডেন্টস এবং কারেন্ট র‍্যাংকিং প্রসেস
  const getProcessedStudentsList = () => {
    const list = students.map(student => {
      const studentScores = rawScores.filter(s => s.studentId === student._id);
      
      const solvedCount = studentScores.reduce((sum, scoreDoc) => {
        return sum + (scoreDoc.submissions?.filter(sub => sub.status === 'Solved').length || 0);
      }, 0);
      
      // উপস্থিতি হার (শুধুমাত্র একটিভ ল্যাবের জন্য)
      const totalActiveLabs = labs.filter(l => l.status === 'Active').length;
      const attendedLabs = studentScores.filter(scoreDoc => {
        const lab = labs.find(l => l._id === scoreDoc.labId);
        return lab && lab.status === 'Active' && scoreDoc.attendance === 'Present';
      }).length;
      const attendancePercent = totalActiveLabs > 0 ? Math.round((attendedLabs / totalActiveLabs) * 100) : 0;
      
      const totalScore = solvedCount * 1;
      
      return {
        ...student,
        solvedCount,
        attendancePercent,
        totalScore
      };
    });

    if (studentsSortBy === "score") {
      return list.sort((a, b) => b.totalScore - a.totalScore);
    } else if (studentsSortBy === "name") {
      return list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (studentsSortBy === "attendance") {
      return list.sort((a, b) => b.attendancePercent - a.attendancePercent);
    }
    return list;
  };

  // ল্যাব ডের মেট্রিক্স (bottom metrics)
  const getLabDayMetrics = () => {
    const selectedLab = labs.find(l => l._id === activeLabId);
    if (!selectedLab) return { presentCount: 0, solvedStats: {} };
    
    const labScores = rawScores.filter(s => s.labId === activeLabId);
    const presentCount = labScores.filter(s => s.attendance === 'Present').length;
    
    const solvedStats = {};
    const totalStudentsCount = students.length || 1;
    
    selectedLab.problems.forEach(prob => {
      const solved = labScores.filter(scoreDoc => {
        const sub = scoreDoc.submissions?.find(s => s.problemId === prob._id);
        return sub && sub.status === 'Solved';
      }).length;
      
      solvedStats[prob._id] = {
        count: solved,
        percent: Math.round((solved / totalStudentsCount) * 100)
      };
    });

    return { presentCount, solvedStats };
  };

  // ওভারঅল অ্যানালিটিক্স ট্যাব
  const getOverallAnalytics = () => {
    const totalStudents = students.length;
    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;

    rawScores.forEach(scoreDoc => {
      const lab = labs.find(l => l._id === scoreDoc.labId);
      if (!lab) return;
      
      scoreDoc.submissions?.forEach(sub => {
        if (sub.status === 'Solved') {
          const problem = lab.problems.find(p => p._id.toString() === sub.problemId.toString());
          if (problem) {
            if (problem.difficulty === 'Easy') easySolved++;
            else if (problem.difficulty === 'Medium') mediumSolved++;
            else if (problem.difficulty === 'Hard') hardSolved++;
          }
        }
      });
    });

    return {
      totalStudents,
      easySolved,
      mediumSolved,
      hardSolved
    };
  };

  // CSV এক্সপোর্ট ফাংশন (সেকশন টোটাল রিপোর্ট)
  const exportSectionReportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Rank,Student Name,Student ID,Problems Solved,Attendance Rate,Total Score\n";
    
    const sortedList = getProcessedStudentsList();
    sortedList.forEach((student, index) => {
      csvContent += `${index + 1},"${student.name}","${student.email.split('@')[0]}",${student.solvedCount},"${student.attendancePercent}%",${student.totalScore}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CSE_performance_ranking_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV এক্সপোর্ট ফাংশন (নির্দিষ্ট ল্যাব)
  const exportLabCSV = (lab) => {
    if (!lab) return;
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Student Name,Student ID,Attendance,Total Score,";
    lab.problems.forEach((prob, index) => {
      csvContent += `P${index + 1}: ${prob.title} (${prob.difficulty}),`;
    });
    csvContent += "\n";

    students.forEach(student => {
      const scoreDoc = rawScores.find(s => s.studentId === student._id && s.labId === lab._id);
      const att = scoreDoc?.attendance || "N/A";
      const tot = scoreDoc?.score || 0;
      let row = `"${student.name}","${student.email.split('@')[0]}","${att}",${tot},`;
      lab.problems.forEach(prob => {
        const sub = scoreDoc?.submissions?.find(s => s.problemId === prob._id);
        row += `"${sub?.status || 'Unattempted'}",`;
      });
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${lab.title}_grades_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ==========================================
  // রেন্ডার
  // ==========================================
  if (isLoading && sections.length === 0 && !activeSectionId) {
    return (
      <div className="min-h-screen bg-[#E0FEF9] flex items-center justify-center">
        <div className="text-center space-y-2">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-600 mx-auto" />
          <p className="text-sm font-semibold text-teal-900">Loading Dashboard Data...</p>
        </div>
      </div>
    );
  }

  const selectedLab = labs.find(l => l._id === activeLabId);
  const labDayMetrics = getLabDayMetrics();

  return (
    <div className="min-h-screen bg-[#E0FEF9] font-sans text-teal-950 pb-12">
      <div className="max-w-7xl mx-auto p-6 space-y-6">

        {/* ================= ওভারঅল পরিসংখ্যান কার্ডস ================= */}
        {!activeSectionId && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Sections</span>
              <span className="text-3xl font-extrabold text-teal-950 mt-2">{stats.totalSections}</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Students</span>
              <span className="text-3xl font-extrabold text-teal-950 mt-2">{stats.totalStudents}</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Lab Sessions</span>
              <span className="text-3xl font-extrabold text-teal-950 mt-2">{stats.totalLabs}</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Problems Assigned</span>
              <span className="text-3xl font-extrabold text-teal-950 mt-2">{stats.totalProblems}</span>
            </div>
          </div>
        )}

        {/* ================= সেকশনস লিস্ট / গ্রিড ================= */}
        {!activeSectionId && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-teal-950">My Sections</h2>
                <p className="text-xs text-gray-500 mt-0.5">Click a card to enter and manage. You can add new sections and update join codes easily.</p>
              </div>
              <button
                onClick={() => {
                  setNewSection({ name: "", courseCode: "", courseName: "", semester: "", joinToken: "" });
                  setShowAddSectionModal(true);
                }}
                className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-md shadow-cyan-500/10"
              >
                <Plus className="w-4 h-4" /> Add Section
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sections.map((section) => {
                return (
                  <div
                    key={section._id}
                    onClick={() => navigate(`/teacher/section/${section._id}`)}
                    className="cursor-pointer bg-white p-5 rounded-2xl border-2 border-teal-100/40 hover:border-teal-200 transition-all shadow-sm hover:shadow-md flex flex-col justify-between relative"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-sm text-teal-950 uppercase">{section.courseCode}</h3>
                          <p className="text-xs font-semibold text-gray-500 mt-0.5">{section.name}</p>
                          {section.courseName && (
                            <p className="text-xs text-teal-700/80 font-medium mt-0.5">{section.courseName}</p>
                          )}
                        </div>
                        <span className="bg-teal-50 text-teal-700 font-bold text-[10px] px-2.5 py-1 rounded-lg uppercase tracking-wide">
                          {section.semester}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] font-medium text-gray-500 border-t border-gray-50 pt-3">
                        <div>
                          <span className="block text-gray-400 font-semibold uppercase tracking-wider text-[9px] mb-0.5">Join Code</span>
                          <code className="bg-teal-50/50 px-1.5 py-0.5 rounded text-teal-700 font-bold uppercase tracking-wider">{section.joinToken}</code>
                        </div>
                        <div>
                          <span className="block text-gray-400 font-semibold uppercase tracking-wider text-[9px] mb-0.5">Students</span>
                          <span className="text-teal-950 font-bold">{section.studentCount || 0} Students</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50 text-[11px] text-gray-400">
                      <span>Created: {new Date(section.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditSection({
                            _id: section._id,
                            name: section.name,
                            courseCode: section.courseCode,
                            courseName: section.courseName || "",
                            semester: section.semester,
                            joinToken: section.joinToken,
                            joinCodeActive: section.joinCodeActive !== false
                          });
                          setShowEditSectionModal(true);
                        }}
                        className="text-cyan-600 hover:text-cyan-700 font-bold hover:bg-cyan-50 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit Details
                      </button>
                    </div>
                  </div>
                );
              })}

              {sections.length === 0 && (
                <div className="col-span-full bg-white p-8 rounded-2xl text-center border border-dashed border-teal-200">
                  <p className="text-sm font-semibold text-teal-900/60">No sections created yet. Click "Add Section" to get started.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= সিলেক্টেড সেকশন ওয়ার্কস্পেস ================= */}
        {activeSectionId && (
          <div className="space-y-6">
            
            {/* বর্তমানে সিলেক্টেড সেকশন টাইটেল বার */}
            <div className="bg-white p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between border border-teal-100/40 shadow-sm gap-4">
              <div>
                <h2 className="text-xl font-black text-teal-950 flex items-center gap-2">
                  <span className="uppercase">{sections.find(s => s._id === activeSectionId)?.courseCode || 'Section'}</span>
                  <span className="text-gray-300 font-normal"> - </span>
                  <span className="text-gray-600 text-base font-semibold">{sections.find(s => s._id === activeSectionId)?.name || ''}</span>
                  <span className="text-xs bg-cyan-100 text-cyan-700 font-bold px-2 py-0.5 rounded-full">{students.length} Students</span>
                </h2>
                {sections.find(s => s._id === activeSectionId)?.courseName && (
                  <p className="text-sm font-semibold text-teal-800/80 mt-0.5">
                    {sections.find(s => s._id === activeSectionId)?.courseName}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Join Code: <code className="bg-teal-50 px-1.5 py-0.5 rounded text-teal-700 font-bold uppercase tracking-wider">{sections.find(s => s._id === activeSectionId)?.joinToken || ''}</code>
                </p>
              </div>

              <button
                onClick={() => navigate('/teacher')}
                className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs px-4 py-2.5 rounded-xl border border-teal-100 transition-all flex items-center gap-1.5 shadow-sm md:w-auto w-full justify-center shrink-0"
              >
                ← Back to Dashboard
              </button>
            </div>

            {/* ট্যাব নেভিগেশন ও ডানপাশে অ্যাকশন বাটন একই সারিতে */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-teal-100/30 pb-3">
              <div className="flex items-center gap-1.5 bg-[#D1F7F1]/50 p-1.5 rounded-2xl w-fit border border-teal-100/30 shadow-inner">
                {[
                  { id: "Students", text: "Students", icon: Award },
                  { id: "Lab Days", text: "Lab Days", icon: ClipboardList }
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (tab.id !== "Lab Days") setActiveLabId(null);
                      }}
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
                        activeTab === tab.id
                          ? "bg-white text-teal-950 shadow-md"
                          : "text-teal-800/70 hover:text-teal-950 hover:bg-white/30"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.text}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                {activeTab === "Students" && (
                  <button
                    onClick={exportSectionReportCSV}
                    className="bg-[#D1F7F1]/70 hover:bg-[#D1F7F1] text-teal-900 border border-teal-100 font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <FileDown className="w-4 h-4" /> Export Report
                  </button>
                )}
                {activeTab === "Lab Days" && !activeLabId && (
                  <button
                    onClick={() => setShowAddLabForm(true)}
                    className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-md shadow-cyan-500/10"
                  >
                    <Plus className="w-4 h-4" /> Create Lab Day
                  </button>
                )}
              </div>
            </div>

            {/* ========================= ১. Students Tab ========================= */}
            {activeTab === "Students" && (
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-white/40 p-4 rounded-2xl border border-teal-50">
                  <h3 className="font-bold text-teal-950 text-sm">Students & Current Ranking</h3>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="text-gray-400">Sort By:</span>
                    <select
                      value={studentsSortBy}
                      onChange={(e) => setStudentsSortBy(e.target.value)}
                      className="bg-white border border-teal-100 px-3 py-2 rounded-xl text-teal-950 font-bold focus:outline-none"
                    >
                      <option value="score">Score (Highest)</option>
                      <option value="name">Name (A-Z)</option>
                      <option value="attendance">Attendance Rate</option>
                    </select>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-teal-100/40 shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="bg-[#EDFBF8] border-b border-teal-100/30 text-[11px] text-gray-400 font-bold uppercase tracking-wider select-none">
                        <th className="py-4 px-6 w-24">Rank</th>
                        <th className="py-4 px-6">Student</th>
                        <th className="py-4 px-6 text-center">Problems Solved</th>
                        <th className="py-4 px-6 text-center">Attendance</th>
                        <th className="py-4 px-6 text-right w-32">Total Mark</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs font-semibold text-teal-950 divide-y divide-gray-100">
                      {getProcessedStudentsList().map((student, index) => {
                        let rankBadge = `${index + 1}`;
                        if (index === 0) rankBadge = "🥇 1";
                        else if (index === 1) rankBadge = "🥈 2";
                        else if (index === 2) rankBadge = "🥉 3";

                        return (
                          <tr key={student._id} className="hover:bg-cyan-50/10 transition-colors">
                            <td className="py-4 px-6 font-black text-sm text-gray-700">{rankBadge}</td>
                            <td className="py-4 px-6">
                              <div className="font-bold text-gray-800 text-sm">{student.name}</div>
                              <div className="text-[10px] text-gray-400 font-normal mt-0.5">ID: {student.email.split('@')[0]}</div>
                            </td>
                            <td className="py-4 px-6 text-center font-extrabold text-sm text-gray-700">
                              {student.solvedCount}/{labs.reduce((sum, lab) => sum + (lab.problems?.length || 0), 0)}
                            </td>
                            <td className="py-4 px-6 text-center">
                              <span className={`px-2.5 py-1 rounded-lg font-bold text-[10px] border ${
                                student.attendancePercent >= 90
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                  : student.attendancePercent >= 75
                                  ? "bg-amber-50 text-amber-700 border-amber-100"
                                  : "bg-rose-50 text-rose-700 border-rose-100"
                              }`}>
                                {student.attendancePercent}%
                              </span>
                            </td>
                            <td className="py-4 px-6 text-right font-black text-sm text-cyan-700">{student.totalScore}</td>
                          </tr>
                        );
                      })}
                      {students.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-gray-400 font-normal">
                            No students currently enrolled in this section.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================= ২. Lab Days Tab ========================= */}
            {activeTab === "Lab Days" && (
              <div className="space-y-6">
                
                {/* ২.১ ল্যাব ডের লিস্ট ভিউ (যদি কোনো ল্যাব সিলেক্টেড না থাকে) */}
                {!activeLabId && (
                  <div className="space-y-4">
                    <h3 className="font-bold text-teal-950 text-sm">Created Lab Days</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {labs.map((lab) => {
                        const active = lab.status === 'Active';
                        return (
                          <div
                            key={lab._id}
                            onClick={() => setActiveLabId(lab._id)}
                            className="cursor-pointer bg-white p-5 rounded-2xl border border-teal-100/40 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group hover:border-teal-200"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="font-bold text-sm text-teal-950 group-hover:text-cyan-700 transition-colors uppercase truncate max-w-[150px]">{lab.title}</h4>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                                }`}>
                                  {lab.status}
                                </span>
                              </div>
                              <div className="text-[11px] text-gray-400 flex items-center gap-3">
                                <span className="flex items-center gap-1 font-semibold text-gray-500">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {new Date(lab.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                              </div>
                              <p className="text-[11px] text-teal-950 font-bold">{lab.problems?.length || 0} Problems</p>
                              {lab.topic && <p className="text-[11px] text-gray-500 font-semibold truncate">Topic: {lab.topic}</p>}
                            </div>
                            <span className="text-cyan-600 font-bold text-xs group-hover:translate-x-1.5 transition-transform duration-200 mt-4 block">Enter Lab Day →</span>
                          </div>
                        );
                      })}
                    </div>
                    {labs.length === 0 && (
                      <div className="bg-white/40 p-8 rounded-2xl text-center border border-dashed border-teal-200/50">
                        <p className="text-xs font-semibold text-gray-400">No lab days created yet. Click "Create Lab Day" to add your first lab day.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* ২.২ ল্যাব ডের ডিটেইল ভিউ (যদি কোনো ল্যাব সিলেক্টেড থাকে) */}
                {activeLabId && selectedLab && (
                  <div className="space-y-6">
                    
                    {/* ল্যাব দিন হেডার */}
                    <div className="bg-white p-6 rounded-2xl border border-teal-100/40 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <button
                            onClick={() => setActiveLabId(null)}
                            className="text-xs font-bold text-cyan-600 hover:text-cyan-700 mb-2 flex items-center gap-1"
                          >
                            ← Back to Lab Days
                          </button>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-black text-teal-950 uppercase">{selectedLab.title}</h3>
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              selectedLab.status === 'Active' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                            }`}>
                              {selectedLab.status}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 font-semibold mt-1">
                            Date: {new Date(selectedLab.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} 
                            {selectedLab.topic && ` · Topic: ${selectedLab.topic}`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setShowAddProblemModal(true)}
                            className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
                          >
                            <Plus className="w-4 h-4" /> Add Problem
                          </button>
                          <button
                            onClick={openEditLabModal}
                            className="px-4 py-2.5 bg-white hover:bg-gray-50 border border-teal-100 text-teal-950 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5"
                          >
                            <Edit className="w-4 h-4" /> Edit Lab Day
                          </button>
                          <button
                            onClick={() => handleDeleteLabDay(selectedLab._id)}
                            className="text-red-500 hover:text-red-700 p-2.5 rounded-xl hover:bg-red-50 border border-red-100 shadow-sm transition-all"
                            title="Delete Lab Day"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      {selectedLab.description && (
                        <div className="bg-[#EDFBF8] p-4 rounded-xl text-xs text-gray-600 border border-teal-50">
                          <span className="font-bold text-teal-900 block mb-1">Notes/Instructions:</span>
                          {selectedLab.description}
                        </div>
                      )}
                    </div>

                    {/* ২.২.১ প্রবলেমস লিস্ট */}
                    <div className="bg-white p-6 rounded-2xl border border-teal-100/40 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-teal-950 text-sm">Problems</h4>
                        <span className="text-xs text-gray-400 font-bold">Add as many problems as needed</span>
                      </div>

                      <div className="space-y-3">
                        {selectedLab.problems?.map((prob, idx) => {
                          let diffColor = "bg-emerald-50 text-emerald-700 border-emerald-100";
                          if (prob.difficulty === "Medium") diffColor = "bg-amber-50 text-amber-700 border-amber-100";
                          else if (prob.difficulty === "Hard") diffColor = "bg-rose-50 text-rose-700 border-rose-100";

                          return (
                            <div key={prob._id} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 flex items-start justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="bg-teal-600 text-white font-bold text-[10px] w-6 h-6 rounded-full flex items-center justify-center">
                                    P{idx + 1}
                                  </span>
                                  <h5 className="font-bold text-xs text-teal-950">{prob.title}</h5>
                                  <span className={`px-2 py-0.5 border rounded-lg text-[9px] font-bold ${diffColor}`}>
                                    {prob.difficulty}
                                  </span>
                                </div>
                                {prob.description && (
                                  <p className="text-[11px] text-gray-500 font-medium pl-8">{prob.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 pl-4 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditProblem({
                                      _id: prob._id,
                                      title: prob.title,
                                      difficulty: prob.difficulty,
                                      description: prob.description || ""
                                    });
                                    setShowEditProblemModal(true);
                                  }}
                                  className="text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50 p-2 rounded-xl transition-all"
                                  title="Edit"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProblem(prob._id)}
                                  className="text-red-500 hover:text-red-600 hover:bg-red-50 p-2 rounded-xl transition-all"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                        {(!selectedLab.problems || selectedLab.problems.length === 0) && (
                          <p className="text-center text-xs p-6 text-gray-400 font-semibold border border-dashed border-gray-200 rounded-xl">No problems added yet. Click "Add Problem" to populate.</p>
                        )}
                      </div>
                    </div>

                    {/* ২.২.২ গ্রেডিং ও পারফরম্যান্স টেবিল */}
                    <div className="bg-white p-6 rounded-2xl border border-teal-100/40 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h4 className="font-bold text-teal-950 text-sm">Performance Table</h4>
                          <p className="text-[11px] text-gray-400 mt-0.5">Click problem cells to toggle grade status. Click attendance cells to cycle: ⚪ Not Marked &rarr; 🟢 Present &rarr; 🔴 Absent.</p>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-gray-100">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                          <thead>
                            <tr className="bg-[#EDFBF8] border-b border-teal-100/30 text-[10px] text-gray-500 font-bold uppercase tracking-wider select-none">
                              <th className="py-3.5 px-4 text-xs normal-case text-teal-950 w-64">Student</th>
                              {selectedLab.problems?.map((prob, idx) => (
                                <th key={prob._id} className="py-3.5 px-3 text-center w-28 normal-case text-xs">
                                  P{idx + 1}
                                  <div className="text-[9px] text-gray-400 font-semibold mt-0.5 truncate max-w-[100px] mx-auto">{prob.title}</div>
                                </th>
                              ))}
                              <th className="py-3.5 px-4 text-center w-32">Attendance</th>
                              <th className="py-3.5 px-4 text-right w-24">Total</th>
                            </tr>
                          </thead>
                          <tbody className="text-xs font-semibold text-teal-950 divide-y divide-gray-50">
                            {students.map(student => {
                              const scoreDoc = rawScores.find(s => s.studentId === student._id && s.labId === activeLabId);
                              const totalScore = scoreDoc?.score || 0;
                              const attendance = scoreDoc?.attendance || 'N/A';

                              return (
                                <tr key={student._id} className="hover:bg-cyan-50/10 transition-colors">
                                  <td className="py-3.5 px-4">
                                    <div className="font-bold text-gray-800 text-xs">{student.name}</div>
                                    <div className="text-[9px] text-gray-400 font-normal mt-0.5">ID: {student.email.split('@')[0]}</div>
                                  </td>
                                  
                                  {/* প্রবলেম সাবমিশন সেলসমূহ */}
                                  {selectedLab.problems?.map(prob => {
                                    const sub = scoreDoc?.submissions?.find(s => s.problemId === prob._id);
                                    const status = sub?.status || 'Failed';

                                     const isSolved = status === 'Solved';
                                     const cellRender = (
                                       <div className="flex items-center justify-center gap-1.5 cursor-pointer bg-gray-50/50 hover:bg-gray-100/50 py-1.5 px-2.5 rounded-xl border border-gray-100 transition-colors w-16 mx-auto select-none">
                                         {isSolved ? (
                                           <>
                                             <span className="w-5 h-5 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-black">✓</span>
                                             <span className="text-[11px] font-extrabold text-emerald-600">1</span>
                                           </>
                                         ) : (
                                           <>
                                             <span className="w-5 h-5 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-black">×</span>
                                             <span className="text-[11px] font-extrabold text-rose-500">0</span>
                                           </>
                                         )}
                                       </div>
                                     );




                                    return (
                                      <td key={prob._id} className="py-3.5 px-3 text-center">
                                        <div
                                          onClick={() => handleToggleSubmission(student._id, prob._id, status)}
                                          className="inline-block hover:scale-110 active:scale-95 transition-transform"
                                        >
                                          {cellRender}
                                        </div>
                                      </td>
                                    );
                                  })}

                                  {/* উপস্থিতি কলাম */}
                                  <td className="py-3.5 px-4 text-center">
                                    <div
                                      onClick={() => handleToggleAttendance(student._id, attendance)}
                                      className="inline-block cursor-pointer hover:scale-110 active:scale-95 transition-transform"
                                    >
                                      <span className={`px-2.5 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider select-none border transition-colors ${
                                        attendance === 'Present'
                                          ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                          : attendance === 'Absent'
                                          ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                          : "bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100"
                                      }`}>
                                        {attendance === 'N/A' ? 'Not Marked' : attendance}
                                      </span>
                                    </div>
                                  </td>

                                  {/* টোটাল কলাম */}
                                  <td className="py-3.5 px-4 text-right font-bold text-gray-700">{totalScore}</td>
                                </tr>
                              );
                            })}
                            {students.length === 0 && (
                              <tr>
                                <td colSpan={(selectedLab.problems?.length || 0) + 3} className="py-8 text-center text-gray-400 font-semibold">No students in section yet.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* ২.২.৩ পারফরম্যান্স মেট্রিক্স */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {/* উপস্থিতি */}
                      <div className="bg-white p-4 rounded-xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Present</span>
                        <div className="mt-2">
                          <span className="text-xl font-extrabold text-teal-950">{labDayMetrics.presentCount}</span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">Out of {students.length} students</span>
                        </div>
                      </div>

                      {/* প্রতিটি প্রবলেমের কমপ্লিশন রেট */}
                      {selectedLab.problems?.map((prob, idx) => {
                        const m = labDayMetrics.solvedStats[prob._id] || { count: 0, percent: 0 };
                        return (
                          <div key={prob._id} className="bg-white p-4 rounded-xl border border-teal-100/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider truncate">Solved P{idx + 1}</span>
                            <div className="mt-2">
                              <span className="text-xl font-extrabold text-teal-950">{m.count}</span>
                              <span className="text-[10px] text-cyan-600 font-semibold block mt-0.5">{m.percent}% completion</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>
                )}

              </div>
            )}

      {/* ================= Create Lab Day Modal Form ================= */}
      {showAddLabForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-cyan-600" />
                Create Lab Day
              </h3>
              <button onClick={() => setShowAddLabForm(false)} className="text-xs font-bold text-gray-400 hover:text-gray-600">Cancel</button>
            </div>
            <form onSubmit={handleCreateLab} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Lab Title</label>
                <input
                  type="text"
                  placeholder="e.g. Lab 05 - Sorting Algorithms"
                  value={newLab.title}
                  onChange={e => setNewLab({ ...newLab, title: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Date</label>
                <input
                  type="date"
                  value={newLab.date}
                  onChange={e => setNewLab({ ...newLab, date: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Binary Search & Sorting"
                  value={newLab.topic}
                  onChange={e => setNewLab({ ...newLab, topic: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Description (Optional Notes)</label>
                <textarea
                  placeholder="Optional notes for students"
                  rows="3"
                  value={newLab.description}
                  onChange={e => setNewLab({ ...newLab, description: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button type="button" onClick={() => setShowAddLabForm(false)} className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all">Create Lab Day</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= Edit Lab Day Modal Form ================= */}
      {showEditLabModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-cyan-600" />
                Edit Lab Day Details
              </h3>
              <button onClick={() => setShowEditLabModal(false)} className="text-gray-400 hover:text-gray-600 text-xs font-bold">Cancel</button>
            </div>
            <form onSubmit={handleUpdateLabDay} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Lab Title</label>
                <input
                  type="text"
                  value={editLabForm.title}
                  onChange={e => setEditLabForm({ ...editLabForm, title: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Date</label>
                <input
                  type="date"
                  value={editLabForm.date}
                  onChange={e => setEditLabForm({ ...editLabForm, date: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Topic</label>
                <input
                  type="text"
                  value={editLabForm.topic}
                  onChange={e => setEditLabForm({ ...editLabForm, topic: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Description (Optional Notes)</label>
                <textarea
                  rows="3"
                  value={editLabForm.description}
                  onChange={e => setEditLabForm({ ...editLabForm, description: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Status</label>
                <select
                  value={editLabForm.status}
                  onChange={e => setEditLabForm({ ...editLabForm, status: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-bold focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button type="button" onClick={() => setShowEditLabModal(false)} className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

          </div>
        )}

      </div>

      {/* ================= মোডালসমূহ ================= */}

      {/* অ্যাড সেকশন মোডাল */}
      {showAddSectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm">Add New Section</h3>
              <button onClick={() => setShowAddSectionModal(false)} className="text-gray-400 hover:text-gray-600 text-xs font-bold">Cancel</button>
            </div>
            <form onSubmit={handleCreateSection} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Course Code</label>
                <input
                  type="text"
                  placeholder="e.g. CSE-220"
                  value={newSection.courseCode}
                  onChange={(e) => setNewSection({ ...newSection, courseCode: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Course Name</label>
                <input
                  type="text"
                  placeholder="e.g. Data Structures"
                  value={newSection.courseName}
                  onChange={(e) => setNewSection({ ...newSection, courseName: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Section Name</label>
                <input
                  type="text"
                  placeholder="e.g. Section A"
                  value={newSection.name}
                  onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Semester</label>
                <input
                  type="text"
                  placeholder="e.g. Fall 2026"
                  value={newSection.semester}
                  onChange={(e) => setNewSection({ ...newSection, semester: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Join Code (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Leave empty to auto-generate"
                    value={newSection.joinToken}
                    onChange={(e) => setNewSection({ ...newSection, joinToken: e.target.value })}
                    className="flex-1 bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-bold uppercase focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const prefix = newSection.courseCode ? newSection.courseCode.toUpperCase() : "CSE";
                      const hex = Math.floor(Math.random() * 16777215).toString(16).toUpperCase().padStart(6, '0');
                      setNewSection({ ...newSection, joinToken: `${prefix}-${hex}` });
                    }}
                    className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all whitespace-nowrap"
                  >
                    Generate Code
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button type="button" onClick={() => setShowAddSectionModal(false)} className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all">Create Section</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* এডিট সেকশন মোডাল */}
      {showEditSectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm">Edit Section Details</h3>
              <button onClick={() => setShowEditSectionModal(false)} className="text-gray-400 hover:text-gray-600 text-xs font-bold">Cancel</button>
            </div>
            <form onSubmit={handleUpdateSection} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Course Code</label>
                <input
                  type="text"
                  value={editSection.courseCode}
                  onChange={(e) => setEditSection({ ...editSection, courseCode: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Course Name</label>
                <input
                  type="text"
                  value={editSection.courseName}
                  onChange={(e) => setEditSection({ ...editSection, courseName: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Section Name</label>
                <input
                  type="text"
                  value={editSection.name}
                  onChange={(e) => setEditSection({ ...editSection, name: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Semester</label>
                <input
                  type="text"
                  value={editSection.semester}
                  onChange={(e) => setEditSection({ ...editSection, semester: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Join Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editSection.joinToken}
                    onChange={(e) => setEditSection({ ...editSection, joinToken: e.target.value })}
                    className="flex-1 bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-bold uppercase focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const prefix = editSection.courseCode ? editSection.courseCode.toUpperCase() : "CSE";
                      const hex = Math.floor(Math.random() * 16777215).toString(16).toUpperCase().padStart(6, '0');
                      setEditSection({ ...editSection, joinToken: `${prefix}-${hex}` });
                    }}
                    className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all whitespace-nowrap"
                  >
                    Generate Code
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100 text-xs font-bold gap-2">
                <button
                  type="button"
                  onClick={() => handleDeleteSection(editSection._id)}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-2.5 rounded-xl border border-red-100 transition-all flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" /> Delete Section
                </button>
                
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditSectionModal(false)}
                    className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* অ্যাড প্রবলেম মোডাল */}
      {showAddProblemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm">Add New Problem</h3>
              <button onClick={() => setShowAddProblemModal(false)} className="text-gray-400 hover:text-gray-600 text-xs font-bold">Cancel</button>
            </div>
            <form onSubmit={handleAddProblem} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Problem Title</label>
                <input
                  type="text"
                  placeholder="e.g. Binary Search"
                  value={newProblem.title}
                  onChange={(e) => setNewProblem({ ...newProblem, title: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Difficulty</label>
                <select
                  value={newProblem.difficulty}
                  onChange={(e) => setNewProblem({ ...newProblem, difficulty: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-bold focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Description/Notes</label>
                <textarea
                  placeholder="Optional description or input constraints"
                  rows="3"
                  value={newProblem.description}
                  onChange={(e) => setNewProblem({ ...newProblem, description: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button type="button" onClick={() => setShowAddProblemModal(false)} className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all">Add Problem</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* এডিট প্রবলেম মোডাল */}
      {showEditProblemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl border border-teal-100 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="font-bold text-teal-950 text-sm">Edit Problem</h3>
              <button onClick={() => setShowEditProblemModal(false)} className="text-gray-400 hover:text-gray-600 text-xs font-bold">Cancel</button>
            </div>
            <form onSubmit={handleUpdateProblem} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Problem Title</label>
                <input
                  type="text"
                  value={editProblem.title}
                  onChange={(e) => setEditProblem({ ...editProblem, title: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Difficulty</label>
                <select
                  value={editProblem.difficulty}
                  onChange={(e) => setEditProblem({ ...editProblem, difficulty: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-bold focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Description/Notes</label>
                <textarea
                  rows="3"
                  value={editProblem.description}
                  onChange={(e) => setEditProblem({ ...editProblem, description: e.target.value })}
                  className="w-full bg-[#EDFBF8] border border-teal-100/50 px-4 py-2.5 rounded-xl font-semibold focus:outline-none resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button type="button" onClick={() => setShowEditProblemModal(false)} className="px-4 py-2.5 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md transition-all">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}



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
  );
};

export default AdminDashboard;