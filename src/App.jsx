import React, { useState, useEffect } from 'react';
import './App.css';
import AuthPage, { getStoredAuth, storeAuth, clearAuth, getAuthToken } from './AuthPage.jsx';

const API_BASE = '/api';

function App() {
  // Global States
  const [activeTab, setActiveTab] = useState('discover');
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sessions, setSessions] = useState([]);
  
  // Settings & Keys
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem('gemini_key') || '');
  const [loginEmail, setLoginEmail] = useState('student1@aitr.edu.in');
  
  // UI Panels / Modals toggles
  const [showAiPanel, setShowAiPanel] = useState(true);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [showSummaryViewModal, setShowSummaryViewModal] = useState(false);

  // Active items for modals
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);

  // Form Inputs
  const [onboardingForm, setOnboardingForm] = useState({
    name: '',
    bio: '',
    linkedin: '',
    availability: 'Flexible',
    teaches: [],
    learns: [],
    experienceLevel: 'Beginner',
  });
  const [teachInput, setTeachInput] = useState('');
  const [learnInput, setLearnInput] = useState('');

  const [requestForm, setRequestForm] = useState({
    senderTeach: '',
    receiverTeach: '',
    message: ''
  });

  const [scheduleForm, setScheduleForm] = useState({
    date: '',
    time: '14:00',
    mode: 'Online',
    details: 'https://meet.google.com/abc-defg-hij',
    topic: 'React Components & Props'
  });

  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    reviewText: '',
    sessionNotes: '',
    isGeneratingSummary: false
  });

  // Quiz Form
  const [quizAnswers, setQuizAnswers] = useState({ q1: '', q2: '', q3: '' });
  const [quizScore, setQuizScore] = useState(null);

  // AI Chat States
  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Welcome to **SkillSwap Matchmaker**! I can search the student database for your target topics. Type what you want to learn and teach (e.g., *"I want to learn Flutter and can teach Python"*).' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Skill Gap Analysis States
  const [resumeText, setResumeText] = useState('');
  const [gapResult, setGapResult] = useState(null);
  const [gapLoading, setGapLoading] = useState(false);

  // Fetch initial data
  const fetchData = async (userEmail) => {
    try {
      // Login/Fetch User profile
      const userRes = await fetch(`${API_BASE}/users/login/${userEmail}`);
      const userData = await userRes.json();
      setCurrentUser(userData);

      // Fetch All directory users
      const allUsersRes = await fetch(`${API_BASE}/users`);
      const allUsersData = await allUsersRes.json();
      setAllUsers(allUsersData);

      // Fetch active user requests and sessions
      if (userData && userData._id) {
        fetchUserRequestsAndSessions(userData._id);
      }
    } catch (error) {
      console.error('Error loading initial MERN data:', error);
    }
  };

  const fetchUserRequestsAndSessions = async (userId) => {
    try {
      const reqsRes = await fetch(`${API_BASE}/swaps/requests/${userId}`);
      const reqsData = await reqsRes.json();
      setRequests(reqsData);

      const sessRes = await fetch(`${API_BASE}/swaps/sessions/${userId}`);
      const sessData = await sessRes.json();
      setSessions(sessData);
    } catch (error) {
      console.error('Error fetching requests/sessions:', error);
    }
  };

  // ── Check stored auth on mount
  useEffect(() => {
    const stored = getStoredAuth();
    if (stored) {
      setCurrentUser(stored.user);
      setIsAuthenticated(true);
      loadAppData(stored.user._id);
    }
    setAuthChecked(true);
  }, []);

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    loadAppData(user._id);
  };

  const handleLogout = () => {
    clearAuth();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setAllUsers([]);
    setRequests([]);
    setSessions([]);
    setActiveTab('discover');
  };

  // Load all app data after auth
  const loadAppData = async (userId) => {
    try {
      const token = getAuthToken();
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch All directory users
      const allUsersRes = await fetch(`${API_BASE}/users`, { headers });
      const allUsersData = await allUsersRes.json();
      setAllUsers(Array.isArray(allUsersData) ? allUsersData : []);

      // Fetch fresh user profile
      const meRes = await fetch(`${API_BASE}/auth/me`, { headers });
      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData);
        // Update localStorage with fresh data
        const stored = getStoredAuth();
        if (stored) storeAuth(meData, stored.token);
      }

      // Fetch active user requests and sessions
      if (userId) fetchUserRequestsAndSessions(userId);
    } catch (error) {
      console.error('Error loading app data:', error);
    }
  };

  const handleProfileSwitch = (email) => {
    setLoginEmail(email);
    fetchData(email);
  };

  const saveApiKey = (key) => {
    setApiKey(key);
    sessionStorage.setItem('gemini_key', key);
  };

  // Onboarding action
  const handleOnboardingSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/users/${currentUser._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(onboardingForm)
      });
      const updated = await res.json();
      setCurrentUser(updated);
      setShowOnboardingModal(false);
      
      // Refresh directory list
      const allUsersRes = await fetch(`${API_BASE}/users`);
      setAllUsers(await allUsersRes.json());
    } catch (error) {
      console.error('Onboarding failed:', error);
    }
  };

  // Request connection swap action
  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedPeer) return;
    try {
      const res = await fetch(`${API_BASE}/swaps/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser._id,
          receiverId: selectedPeer._id,
          skillsProposed: {
            senderTeach: requestForm.senderTeach,
            receiverTeach: requestForm.receiverTeach
          },
          message: requestForm.message
        })
      });
      const data = await res.json();
      setRequests([...requests, data]);
      setShowRequestModal(false);
      // Trigger roadmap creation right away in the background (using mock or api)
      createRoadmap(data._id, requestForm.senderTeach, requestForm.receiverTeach);
    } catch (error) {
      console.error('Connection request failed:', error);
    }
  };

  const createRoadmap = async (requestId, teach, learn) => {
    try {
      const roadmapRes = await fetch(`${API_BASE}/ai/learning-path`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teachSkill: teach, learnSkill: learn, apiKey })
      });
      const roadmapData = await roadmapRes.json();
      // Store locally or bind to pending roadmap. Sessions will query this.
      sessionStorage.setItem(`roadmap_${requestId}`, JSON.stringify(roadmapData.learningPath));
    } catch (error) {
      console.error('Failed to create roadmap:', error);
    }
  };

  // Accept or Decline incoming request
  const handleRequestStatusChange = async (requestId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/swaps/requests/${requestId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const updated = await res.json();
      
      // Update local request array
      setRequests(requests.map(r => r._id === requestId ? updated : r));
      
      // If accepted, reward user with points (+20 points for accepting connection)
      if (newStatus === 'Accepted' && currentUser) {
        await awardPoints(currentUser._id, 20);
      }
    } catch (error) {
      console.error('Failed to update request:', error);
    }
  };

  const awardPoints = async (userId, pts) => {
    try {
      const user = await fetch(`${API_BASE}/users/${userId}`).then(r => r.json());
      const newPoints = (user.points || 0) + pts;
      const newLevel = Math.floor(newPoints / 100) + 1;
      let newRank = user.rank;
      if (newLevel >= 15) newRank = 'VIP';
      else if (newLevel >= 11) newRank = 'Finalist';
      else if (newLevel >= 7) newRank = 'Survivor';
      else if (newLevel >= 4) newRank = 'Contestant';

      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: newPoints, level: newLevel, rank: newRank })
      });
      const updated = await res.json();
      if (userId === currentUser._id) {
        setCurrentUser(updated);
      }
    } catch (error) {
      console.error('Failed to update user stats:', error);
    }
  };

  // Schedule Session
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedRequest) return;
    
    const partnerId = selectedRequest.senderId._id === currentUser._id 
      ? selectedRequest.receiverId._id 
      : selectedRequest.senderId._id;

    try {
      // 1. Generate AI agenda first
      const agendaRes = await fetch(`${API_BASE}/ai/agenda`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderTeach: selectedRequest.skillsProposed.senderTeach,
          receiverTeach: selectedRequest.skillsProposed.receiverTeach,
          apiKey
        })
      });
      const agendaData = await agendaRes.json();
      
      // Get previously generated 4-week roadmap
      const storedRoadmap = JSON.parse(sessionStorage.getItem(`roadmap_${selectedRequest._id}`)) || [];

      // 2. Create scheduled session
      const res = await fetch(`${API_BASE}/swaps/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequest._id,
          senderId: selectedRequest.senderId._id,
          receiverId: selectedRequest.receiverId._id,
          date: scheduleForm.date,
          time: scheduleForm.time,
          mode: scheduleForm.mode,
          details: scheduleForm.details,
          topic: scheduleForm.topic,
          agenda: agendaData.agenda,
          learningPath: storedRoadmap
        })
      });
      
      const newSession = await res.json();
      setSessions([...sessions, newSession]);
      setShowScheduleModal(false);
    } catch (error) {
      console.error('Failed to schedule session:', error);
    }
  };

  // Review & Complete Session
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedSession) return;

    // Identify who taught us this session (the partner)
    const partnerId = selectedSession.senderId._id === currentUser._id 
      ? selectedSession.receiverId._id 
      : selectedSession.senderId._id;

    try {
      setReviewForm(prev => ({ ...prev, isGeneratingSummary: true }));

      // 1. Generate AI summary
      const summaryRes = await fetch(`${API_BASE}/ai/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionNotes: reviewForm.sessionNotes,
          topic: selectedSession.topic,
          apiKey
        })
      });
      const summaryData = await summaryRes.json();

      // 2. Complete session
      const res = await fetch(`${API_BASE}/swaps/sessions/${selectedSession._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'Completed',
          rating: reviewForm.rating,
          review: reviewForm.reviewText,
          summary: summaryData,
          teacherId: partnerId
        })
      });
      
      const updatedSess = await res.json();
      setSessions(sessions.map(s => s._id === selectedSession._id ? updatedSess : s));
      
      // Award self points for review submission (+30 points)
      await awardPoints(currentUser._id, 30);
      
      setReviewForm(prev => ({ ...prev, isGeneratingSummary: false }));
      setShowReviewModal(false);
    } catch (error) {
      console.error('Failed to complete review:', error);
      setReviewForm(prev => ({ ...prev, isGeneratingSummary: false }));
    }
  };

  // Conversational AI Matchmaker
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !currentUser) return;
    
    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE}/ai/matchmaker`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: userMsg,
          currentUserId: currentUser._id,
          apiKey
        })
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: data.reply,
        matchedUserId: data.matchedUserId 
      }]);
    } catch (error) {
      console.error('AI chat failed:', error);
    } finally {
      setChatLoading(false);
    }
  };

  // Resume Gap Analysis
  const runGapAnalysis = async () => {
    if (!resumeText.trim() || !currentUser) return;
    setGapLoading(true);
    setGapResult(null);

    try {
      const res = await fetch(`${API_BASE}/ai/gap-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          userSkills: currentUser.teaches,
          apiKey
        })
      });
      const data = await res.json();
      setGapResult(data);
    } catch (error) {
      console.error('Gap analysis failed:', error);
    } finally {
      setGapLoading(false);
    }
  };

  // Verification Mini Quiz logic
  const handleQuizSubmit = (e) => {
    e.preventDefault();
    let score = 0;
    if (quizAnswers.q1.toLowerCase().includes('react')) score += 1;
    if (quizAnswers.q2.toLowerCase().includes('virtual')) score += 1;
    if (quizAnswers.q3.toLowerCase().includes('props')) score += 1;

    setQuizScore(score);

    if (score === 3 && currentUser) {
      // Award Community Verified status!
      fetch(`${API_BASE}/users/${currentUser._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ badge: '🟢 Verified Mentor' })
      })
      .then(r => r.json())
      .then(updated => setCurrentUser(updated));
    }
  };

  // Search/Filter state for directory
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDomain, setFilterDomain] = useState('All');
  const [filterBadge, setFilterBadge] = useState('All');

  // Filter peers
  const filteredPeers = allUsers.filter(u => {
    if (currentUser && u._id === currentUser._id) return false;
    
    const query = searchQuery.toLowerCase();
    const matchesSearch = u.name.toLowerCase().includes(query) ||
      u.teaches.some(t => t.toLowerCase().includes(query)) ||
      u.learns.some(l => l.toLowerCase().includes(query));

    const matchesDomain = filterDomain === 'All' || 
      u.teaches.some(t => {
        if (filterDomain === 'AI/ML') return t.match(/machine|deep|pytorch|python|science/i);
        if (filterDomain === 'Web Dev') return t.match(/web|react|html|css|js|node|express/i);
        if (filterDomain === 'Design') return t.match(/figma|design|ui|ux/i);
        return false;
      });

    const matchesBadge = filterBadge === 'All' || 
      (filterBadge === 'Verified' && u.badge === '🟢 Verified Mentor') ||
      (filterBadge === 'Certified' && u.badge === '🔵 Industry Certified');

    return matchesSearch && matchesDomain && matchesBadge;
  });

  // ── Show AuthPage if not authenticated
  if (!authChecked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#08090c', color: '#9ca3af', fontFamily: "'Outfit', sans-serif" }}>
        Loading SkillSwap...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-container">
      {/* 1. TOP NAVBAR */}
      <header className="navbar">
        <div className="logo">
          ⚡ SkillSwap <span className="circle">○</span> <span className="triangle">△</span> <span className="square">□</span>
        </div>

        {/* Dynamic tabs switching */}
        <nav className="nav-tabs">
          <button 
            className={`nav-tab-btn ${activeTab === 'discover' ? 'active' : ''}`}
            onClick={() => setActiveTab('discover')}
          >
            Discover Board
          </button>
          <button 
            className={`nav-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-tab-btn ${activeTab === 'gap-analysis' ? 'active' : ''}`}
            onClick={() => setActiveTab('gap-analysis')}
          >
            AI Skill Gap
          </button>
          <button 
            className={`nav-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Config
          </button>
        </nav>

        {/* User stats indicator */}
        <div className="nav-actions">
          {currentUser && (
            <div className="user-status-widget" onClick={() => {
              setOnboardingForm({
                name: currentUser.name,
                bio: currentUser.bio || '',
                linkedin: currentUser.linkedin || '',
                availability: currentUser.availability || 'Flexible',
                teaches: currentUser.teaches || [],
                learns: currentUser.learns || [],
                experienceLevel: currentUser.experienceLevel || 'Beginner'
              });
              setShowOnboardingModal(true);
            }}>
              <div className="avatar-circle">
                {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
              </div>
              <div className="user-stats-short">
                <span className="name">{currentUser.name}</span>
                <span className="level">Lvl {currentUser.level} {currentUser.rank}</span>
              </div>
            </div>
          )}
          
          <button className="ai-toggle-btn" onClick={() => setShowAiPanel(!showAiPanel)}>
            🤖
          </button>

          <button
            onClick={handleLogout}
            style={{
              background: 'none',
              border: '1px solid rgba(255,0,85,0.3)',
              color: '#ff0055',
              fontFamily: "'Outfit', sans-serif",
              fontSize: '13px',
              fontWeight: 600,
              padding: '7px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => e.target.style.borderColor = '#ff0055'}
            onMouseLeave={e => e.target.style.borderColor = 'rgba(255,0,85,0.3)'}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* 2. MAIN HUB WORKSPACE LAYOUT */}
      <main className="main-layout">
        
        {/* LEFT SIDEBAR FILTERS (Only visible on Discover board) */}
        {activeTab === 'discover' && (
          <aside className="filters-sidebar">
            <h2 className="sidebar-title">🔍 Filters</h2>
            
            <div className="filter-section">
              <span className="filter-section-title">Search Directory</span>
              <input 
                type="text" 
                placeholder="Name, skill, interest..." 
                className="search-input"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="filter-section">
              <span className="filter-section-title">Specialty Domain</span>
              <div className="radio-group">
                {['All', 'Web Dev', 'AI/ML', 'Design'].map(dom => (
                  <label key={dom} className="radio-label">
                    <input 
                      type="radio" 
                      name="domain" 
                      checked={filterDomain === dom}
                      onChange={() => setFilterDomain(dom)}
                    />
                    {dom}
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-section">
              <span className="filter-section-title">Verification level</span>
              <div className="checkbox-group">
                {['All', 'Verified', 'Certified'].map(b => (
                  <label key={b} className="checkbox-label">
                    <input 
                      type="checkbox" 
                      checked={filterBadge === b}
                      onChange={() => setFilterBadge(b)}
                    />
                    {b}
                  </label>
                ))}
              </div>
            </div>
            
            <div className="filter-section" style={{ marginTop: '40px' }}>
              <button className="btn-primary" style={{ width: '100%' }} onClick={() => {
                setQuizAnswers({ q1: '', q2: '', q3: '' });
                setQuizScore(null);
                setShowQuizModal(true);
              }}>
                Take Skills Quiz 🟢
              </button>
            </div>
          </aside>
        )}

        {/* MIDDLE CONTENT VIEWS PANEL */}
        <section className="content-panel">
          
          {/* TAB VIEW: DISCOVER PEERS */}
          {activeTab === 'discover' && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Exchange Board</h1>
                <p className="page-subtitle">Browse student profiles, search skills, and pull connections (Tug of War).</p>
              </div>

              <div className="peer-grid">
                {filteredPeers.map(peer => (
                  <div key={peer._id} className={`peer-card ${
                    peer.badge === '🟢 Verified Mentor' ? 'verified-mentor' :
                    peer.badge === '🟡 Community Verified' ? 'community-verified' :
                    peer.badge === '🔵 Industry Certified' ? 'industry-certified' : ''
                  }`}>
                    <div className="peer-card-header">
                      <div className="peer-info">
                        <span className="peer-name">{peer.name}</span>
                        <span className="peer-rank-badge">Lvl {peer.level} | {peer.rank}</span>
                      </div>
                      {peer.badge !== 'None' && (
                        <span className={`verification-badge ${
                          peer.badge.includes('Verified') ? 'mentor' : 'industry'
                        }`}>
                          {peer.badge}
                        </span>
                      )}
                    </div>

                    <p className="peer-bio">"{peer.bio || 'Seeking peer learning swaps.'}"</p>

                    <div className="skills-container">
                      <div className="skills-section">
                        <span className="skills-label">Can Teach</span>
                        <div className="skills-chips">
                          {peer.teaches.map(t => (
                            <span key={t} className="skill-chip teach">{t}</span>
                          ))}
                        </div>
                      </div>

                      <div className="skills-section">
                        <span className="skills-label">Wants to Learn</span>
                        <div className="skills-chips">
                          {peer.learns.map(l => (
                            <span key={l} className="skill-chip learn">{l}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="peer-card-footer">
                      <span className="peer-rating">⭐️ 4.9</span>
                      <button className="peer-card-btn" onClick={() => {
                        setSelectedPeer(peer);
                        // Setup default values for request form
                        setRequestForm({
                          senderTeach: currentUser ? currentUser.teaches[0] || 'Java' : 'Java',
                          receiverTeach: peer.teaches[0] || 'React',
                          message: `Hi ${peer.name}, I would love to teach you ${currentUser ? currentUser.teaches[0] || 'Java' : 'Java'} in exchange for learning ${peer.teaches[0]}. Let's connect!`
                        });
                        setShowRequestModal(true);
                      }}>
                        Request Swap
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB VIEW: DASHBOARD & STATS */}
          {activeTab === 'dashboard' && currentUser && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Tug-of-War Dashboard</h1>
                <p className="page-subtitle">Track your connections, scheduled sessions, and leveling accomplishments.</p>
              </div>

              <div className="dashboard-grid">
                {/* Left pane: Active & Pending Swaps */}
                <div>
                  {/* Requests Lists */}
                  <div className="dashboard-card">
                    <h3 className="dashboard-card-title">Pending Connections</h3>
                    <div className="list-container">
                      {requests.filter(r => r.status === 'Pending').map(req => {
                        const isOutgoing = req.senderId._id === currentUser._id;
                        const partner = isOutgoing ? req.receiverId : req.senderId;
                        return (
                          <div key={req._id} className="list-item">
                            <div className="list-item-info">
                              <span className="list-item-title">
                                {isOutgoing ? `Outgoing Swap to ${partner.name}` : `Incoming Swap from ${partner.name}`}
                              </span>
                              <span className="list-item-meta">
                                Exchanging: {req.skillsProposed.senderTeach} for {req.skillsProposed.receiverTeach}
                              </span>
                              <span className="list-item-meta" style={{ fontStyle: 'italic' }}>
                                "{req.message}"
                              </span>
                            </div>
                            
                            <div className="list-item-actions">
                              {isOutgoing ? (
                                <span className="verification-badge community" style={{ opacity: 0.8 }}>Pending Peer</span>
                              ) : (
                                <>
                                  <button 
                                    className="btn-icon-accept"
                                    onClick={() => handleRequestStatusChange(req._id, 'Accepted')}
                                  >
                                    Accept
                                  </button>
                                  <button 
                                    className="btn-icon-decline"
                                    onClick={() => handleRequestStatusChange(req._id, 'Rejected')}
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {requests.filter(r => r.status === 'Pending').length === 0 && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No pending connection requests.</p>
                      )}
                    </div>
                  </div>

                  {/* Active Swaps (Accepted Requests) */}
                  <div className="dashboard-card">
                    <h3 className="dashboard-card-title">Active Swaps</h3>
                    <div className="list-container">
                      {requests.filter(r => r.status === 'Accepted').map(req => {
                        const partner = req.senderId._id === currentUser._id ? req.receiverId : req.senderId;
                        return (
                          <div key={req._id} className="list-item">
                            <div className="list-item-info">
                              <span className="list-item-title">Connected with {partner.name}</span>
                              <span className="list-item-meta">
                                Exchanging: {req.skillsProposed.senderTeach} ➔ {req.skillsProposed.receiverTeach}
                              </span>
                            </div>
                            <div className="list-item-actions">
                              <button className="btn-primary" onClick={() => {
                                setSelectedRequest(req);
                                setScheduleForm(prev => ({
                                  ...prev,
                                  topic: `Swap Session: ${req.skillsProposed.senderTeach} & ${req.skillsProposed.receiverTeach}`
                                }));
                                setShowScheduleModal(true);
                              }}>
                                Schedule Swap
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {requests.filter(r => r.status === 'Accepted').length === 0 && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No active connections. Browse members to start.</p>
                      )}
                    </div>
                  </div>

                  {/* Scheduled Sessions */}
                  <div className="dashboard-card">
                    <h3 className="dashboard-card-title">Scheduled Sessions</h3>
                    <div className="list-container">
                      {sessions.filter(s => s.status === 'Scheduled').map(sess => {
                        const partner = sess.senderId._id === currentUser._id ? sess.receiverId : sess.senderId;
                        return (
                          <div key={sess._id} className="list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div className="list-item-info">
                                <span className="list-item-title">{sess.topic}</span>
                                <span className="list-item-meta">With {partner.name} | {sess.date} @ {sess.time}</span>
                              </div>
                              <span className="verification-badge mentor">{sess.mode} Session</span>
                            </div>

                            {/* Meeting details */}
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '6px', border: '1px dashed var(--border-default)', fontSize: '13px' }}>
                              <strong>Location/Link: </strong>
                              {sess.mode === 'Online' ? (
                                <a href={sess.details} target="_blank" rel="noreferrer" style={{ color: 'var(--color-teal)' }}>{sess.details}</a>
                              ) : (
                                <span>{sess.details}</span>
                              )}
                            </div>

                            {/* Agenda generated by AI */}
                            {sess.agenda && (
                              <div style={{ background: 'rgba(3, 218, 197, 0.03)', padding: '12px', borderRadius: '6px', border: '1px solid rgba(3, 218, 197, 0.2)', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                <strong style={{ color: 'var(--color-teal)', display: 'block', marginBottom: '4px' }}>🤖 AI Generated Lesson Agenda:</strong>
                                <pre style={{ fontFamily: 'inherit', whiteSpace: 'pre-wrap', margin: 0 }}>{sess.agenda}</pre>
                              </div>
                            )}

                            {/* Roadmap weekly steps */}
                            {sess.learningPath && sess.learningPath.length > 0 && (
                              <div style={{ background: 'rgba(255, 0, 85, 0.02)', padding: '12px', borderRadius: '6px', border: '1px solid rgba(255, 0, 85, 0.1)', fontSize: '12px' }}>
                                <strong style={{ color: 'var(--color-pink)', display: 'block', marginBottom: '6px' }}>📍 AI Custom Learning Roadmap:</strong>
                                <div className="roadmap-timeline">
                                  {sess.learningPath.map((step, idx) => (
                                    <div key={idx} className="roadmap-step">
                                      <p className="roadmap-step-title">{step}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                              <button className="btn-primary" onClick={() => {
                                setSelectedSession(sess);
                                setReviewForm({
                                  rating: 5,
                                  reviewText: '',
                                  sessionNotes: '',
                                  isGeneratingSummary: false
                                });
                                setShowReviewModal(true);
                              }}>
                                Mark Completed
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {sessions.filter(s => s.status === 'Scheduled').length === 0 && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No scheduled learning sessions.</p>
                      )}
                    </div>
                  </div>

                  {/* Completed sessions logs */}
                  <div className="dashboard-card">
                    <h3 className="dashboard-card-title">Completed Logs</h3>
                    <div className="list-container">
                      {sessions.filter(s => s.status === 'Completed').map(sess => {
                        const partner = sess.senderId._id === currentUser._id ? sess.receiverId : sess.senderId;
                        return (
                          <div key={sess._id} className="list-item">
                            <div className="list-item-info">
                              <span className="list-item-title">{sess.topic} (Verified)</span>
                              <span className="list-item-meta">Shared with {partner.name} | Rating: {'⭐️'.repeat(sess.rating)}</span>
                            </div>
                            <div className="list-item-actions">
                              <button className="btn-secondary" onClick={() => {
                                setSelectedSession(sess);
                                setShowSummaryViewModal(true);
                              }}>
                                View AI Summary
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {sessions.filter(s => s.status === 'Completed').length === 0 && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No completed exchange history found.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right pane: Gamified Stats banner */}
                <div>
                  <div className="dashboard-card rank-display-card">
                    <span className="xp-lbl">Active Rank</span>
                    <h2 className="rank-title">{currentUser.rank}</h2>
                    <div className="avatar-circle" style={{ width: '80px', height: '80px', fontSize: '28px' }}>
                      {currentUser.name[0].toUpperCase()}
                    </div>
                    <span style={{ fontSize: '18px', fontWeight: 'bold' }}>Player 456</span>
                    
                    <div className="stats-grid" style={{ width: '100%', marginTop: '16px' }}>
                      <div className="stat-item">
                        <div className="stat-val">{currentUser.points}</div>
                        <div className="stat-lbl">XP Points</div>
                      </div>
                      <div className="stat-item">
                        <div className="stat-val teal-val">{currentUser.level}</div>
                        <div className="stat-lbl">Level</div>
                      </div>
                      <div className="stat-item">
                        <div className="stat-val gold-val">4.9</div>
                        <div className="stat-lbl">Rating</div>
                      </div>
                    </div>

                    <div className="xp-bar-container">
                      <div className="xp-bar-fill" style={{ width: `${(currentUser.points % 100)}%` }}></div>
                    </div>
                    <span className="xp-lbl">{(currentUser.points % 100)} / 100 XP to next level</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB VIEW: AI SKILL GAP ANALYSER */}
          {activeTab === 'gap-analysis' && currentUser && (
            <div>
              <div className="page-header">
                <h1 className="page-title">AI Skill Gap Analyser</h1>
                <p className="page-subtitle">Paste your resume details or LinkedIn profile summary. Gemini AI will analyze your skill gap, recommend target badges, and search for active mentors.</p>
              </div>

              <div className="dashboard-card">
                <div className="form-group">
                  <label className="form-label">Resume / LinkedIn Profile Content</label>
                  <textarea 
                    className="form-textarea" 
                    style={{ minHeight: '180px' }}
                    placeholder="E.g., I am a Web Developer studying CS. I know React, HTML, CSS, JavaScript, and Node.js. Looking for positions as a backend developer. Need cloud infrastructure knowledge..."
                    value={resumeText}
                    onChange={e => setResumeText(e.target.value)}
                  />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn-primary" onClick={runGapAnalysis} disabled={gapLoading || !resumeText.trim()}>
                    {gapLoading ? 'Analyzing...' : 'Generate Analysis'}
                  </button>
                </div>
              </div>

              {/* Analysis Result Drawer */}
              {gapResult && (
                <div className="dashboard-card" style={{ borderLeft: '4px solid var(--color-teal)', background: 'rgba(3, 218, 197, 0.02)' }}>
                  <h3 className="dashboard-card-title" style={{ color: 'var(--color-teal)' }}>🤖 AI Analysis Outcome</h3>
                  
                  <div style={{ marginBottom: '20px', lineHeight: '1.6', fontSize: '15px' }}>
                    <p>{gapResult.readinessText}</p>
                  </div>

                  <div className="stats-grid" style={{ marginBottom: '24px' }}>
                    <div className="stat-item">
                      <h4 className="skills-label" style={{ color: 'var(--color-pink)', marginBottom: '8px' }}>Missing Skills</h4>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px' }}>
                        {gapResult.missingSkills.map(s => <li key={s}>📍 {s}</li>)}
                      </ul>
                    </div>
                    <div className="stat-item">
                      <h4 className="skills-label" style={{ color: 'var(--color-teal)', marginBottom: '8px' }}>Trending Skills</h4>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px' }}>
                        {gapResult.trendingSkills.map(s => <li key={s}>🔥 {s}</li>)}
                      </ul>
                    </div>
                    <div className="stat-item">
                      <h4 className="skills-label" style={{ color: 'var(--color-gold)', marginBottom: '8px' }}>Gap Recommendations</h4>
                      <div className="skills-chips" style={{ justifyContent: 'center' }}>
                        {gapResult.recommendedSkills.map(tag => (
                          <span key={tag} className="skill-chip learn">{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Button to update profile teaches/learns directly */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => {
                      // Apply recommended skills to profile learns list
                      const uniqueLearns = Array.from(new Set([...currentUser.learns, ...gapResult.recommendedSkills]));
                      fetch(`${API_BASE}/users/${currentUser._id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ learns: uniqueLearns })
                      })
                      .then(r => r.json())
                      .then(updated => {
                        setCurrentUser(updated);
                        alert('Your target learning skills have been successfully updated in your profile!');
                      });
                    }}>
                      Add Tags to Learning Goals
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB VIEW: SETTINGS & QUICK SEED */}
          {activeTab === 'settings' && (
            <div>
              <div className="page-header">
                <h1 className="page-title">Platform Configuration</h1>
                <p className="page-subtitle">Adjust configuration endpoints, seed database profiles, and set custom Gemini API credentials.</p>
              </div>

              <div className="dashboard-card">
                <h3 className="dashboard-card-title">Gemini API Key Credentials</h3>
                <div className="form-group">
                  <label className="form-label">Google Gemini API Key (Stored in Session Only)</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="Enter your AIzaSy... API key"
                    value={apiKey}
                    onChange={e => saveApiKey(e.target.value)}
                  />
                  <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '6px' }}>
                    * The key will be used directly for client/server AI operations. If left blank, server simulates realistic AI fallbacks.
                  </p>
                </div>
              </div>

              <div className="dashboard-card">
                <h3 className="dashboard-card-title">Simulator Profiles (Switch Logged-in User)</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px' }}>
                  Use these options to simulate connection requests and swaps from different student accounts during your hackathon evaluation:
                </p>
                
                <div className="stats-grid">
                  <div className="stat-item" style={{ cursor: 'pointer', borderColor: loginEmail === 'arjun@aitr.edu.in' ? 'var(--color-teal)' : 'var(--border-default)' }} onClick={() => handleProfileSwitch('arjun@aitr.edu.in')}>
                    <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>Arjun Sharma</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Teaches ML/Python (Lvl 12)</span>
                  </div>
                  <div className="stat-item" style={{ cursor: 'pointer', borderColor: loginEmail === 'priya@aitr.edu.in' ? 'var(--color-teal)' : 'var(--border-default)' }} onClick={() => handleProfileSwitch('priya@aitr.edu.in')}>
                    <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>Priya Patel</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Teaches React/Node (Lvl 8)</span>
                  </div>
                  <div className="stat-item" style={{ cursor: 'pointer', borderColor: loginEmail === 'student1@aitr.edu.in' ? 'var(--color-teal)' : 'var(--border-default)' }} onClick={() => handleProfileSwitch('student1@aitr.edu.in')}>
                    <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>New Student</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Standard Mock Tester</span>
                  </div>
                </div>
              </div>

              <div className="dashboard-card">
                <h3 className="dashboard-card-title">Database Seeding</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px' }}>
                  If your Atlas MongoDB database is empty, seed it with initial mock student profile cards:
                </p>
                <button className="btn-secondary" onClick={() => {
                  fetch(`${API_BASE}/users/seed`, { method: 'POST' })
                    .then(r => r.json())
                    .then(data => {
                      alert(data.message || 'Seeded successfully.');
                      fetchData(loginEmail);
                    });
                }}>
                  Force DB Seeding ⚡
                </button>
              </div>
            </div>
          )}

        </section>

        {/* 3. RIGHT COLLAPSIBLE AI PANEL */}
        <aside className={`ai-matchmaker-panel ${showAiPanel ? '' : 'collapsed'}`}>
          <div className="ai-panel-header">
            <span className="ai-panel-title">🤖 Gemini Matchmaker</span>
            <button className="modal-close-btn" onClick={() => setShowAiPanel(false)}>×</button>
          </div>

          <div className="ai-chat-history">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble ${msg.role}`}>
                <p>{msg.text}</p>
                {msg.matchedUserId && (
                  <button className="btn-primary" style={{ fontSize: '11px', padding: '4px 8px', marginTop: '6px' }} onClick={() => {
                    const peer = allUsers.find(u => u._id === msg.matchedUserId);
                    if (peer) {
                      setSelectedPeer(peer);
                      setRequestForm({
                        senderTeach: currentUser ? currentUser.teaches[0] || 'Java' : 'Java',
                        receiverTeach: peer.teaches[0] || 'React',
                        message: `Hi ${peer.name}, I would love to teach you ${currentUser ? currentUser.teaches[0] || 'Java' : 'Java'} in exchange for learning ${peer.teaches[0]}. Let's connect!`
                      });
                      setShowRequestModal(true);
                    }
                  }}>
                    Send Swap Request
                  </button>
                )}
              </div>
            ))}
            {chatLoading && <div className="chat-bubble bot">Searching student profiles...</div>}
          </div>

          <form className="ai-input-form" onSubmit={handleChatSubmit}>
            <input 
              type="text" 
              placeholder="Ask for matches..." 
              className="ai-chat-input"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
            />
            <button className="ai-chat-send-btn" type="submit">➔</button>
          </form>
        </aside>

      </main>

      {/* === MODAL: EDIT PROFILE / ONBOARDING === */}
      {showOnboardingModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">✏️ Edit Profile Info</h2>
              <button className="modal-close-btn" onClick={() => setShowOnboardingModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleOnboardingSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={onboardingForm.name}
                  onChange={e => setOnboardingForm({ ...onboardingForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Short Bio</label>
                <textarea 
                  className="form-textarea"
                  value={onboardingForm.bio}
                  onChange={e => setOnboardingForm({ ...onboardingForm, bio: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">LinkedIn Profile URL</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={onboardingForm.linkedin}
                  onChange={e => setOnboardingForm({ ...onboardingForm, linkedin: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Availability Description</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={onboardingForm.availability}
                  onChange={e => setOnboardingForm({ ...onboardingForm, availability: e.target.value })}
                />
              </div>

              <div className="form-group form-chips-input">
                <label className="form-label">Skills You Can Teach</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={teachInput}
                    onChange={e => setTeachInput(e.target.value)}
                    placeholder="E.g. Python, Flutter"
                  />
                  <button type="button" className="btn-secondary" onClick={() => {
                    if (teachInput.trim() && !onboardingForm.teaches.includes(teachInput.trim())) {
                      setOnboardingForm({ ...onboardingForm, teaches: [...onboardingForm.teaches, teachInput.trim()] });
                      setTeachInput('');
                    }
                  }}>+</button>
                </div>
                <div className="form-chips-container">
                  {onboardingForm.teaches.map(t => (
                    <span key={t} className="form-chip">
                      {t}
                      <button type="button" onClick={() => setOnboardingForm({ ...onboardingForm, teaches: onboardingForm.teaches.filter(x => x !== t) })}>×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="form-group form-chips-input">
                <label className="form-label">Skills You Want To Learn</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={learnInput}
                    onChange={e => setLearnInput(e.target.value)}
                    placeholder="E.g. Figma, React"
                  />
                  <button type="button" className="btn-secondary" onClick={() => {
                    if (learnInput.trim() && !onboardingForm.learns.includes(learnInput.trim())) {
                      setOnboardingForm({ ...onboardingForm, learns: [...onboardingForm.learns, learnInput.trim()] });
                      setLearnInput('');
                    }
                  }}>+</button>
                </div>
                <div className="form-chips-container">
                  {onboardingForm.learns.map(l => (
                    <span key={l} className="form-chip">
                      {l}
                      <button type="button" onClick={() => setOnboardingForm({ ...onboardingForm, learns: onboardingForm.learns.filter(x => x !== l) })}>×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowOnboardingModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: REQUEST SWAP === */}
      {showRequestModal && selectedPeer && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">⚔️ Request Skill Swap</h2>
              <button className="modal-close-btn" onClick={() => setShowRequestModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSendRequest}>
              <div className="form-group">
                <label className="form-label">Skill You Will Teach</label>
                <select 
                  className="form-select"
                  value={requestForm.senderTeach}
                  onChange={e => setRequestForm({ ...requestForm, senderTeach: e.target.value })}
                >
                  {currentUser ? currentUser.teaches.map(t => <option key={t} value={t}>{t}</option>) : <option>Java</option>}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Skill You Want from {selectedPeer.name}</label>
                <select 
                  className="form-select"
                  value={requestForm.receiverTeach}
                  onChange={e => setRequestForm({ ...requestForm, receiverTeach: e.target.value })}
                >
                  {selectedPeer.teaches.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Personal Message</label>
                <textarea 
                  className="form-textarea"
                  value={requestForm.message}
                  onChange={e => setRequestForm({ ...requestForm, message: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowRequestModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Send Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: SESSION SCHEDULER === */}
      {showScheduleModal && selectedRequest && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">📅 Coordinate Learning Session</h2>
              <button className="modal-close-btn" onClick={() => setShowScheduleModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleScheduleSubmit}>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={scheduleForm.date}
                  onChange={e => setScheduleForm({ ...scheduleForm, date: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Time</label>
                <input 
                  type="time" 
                  className="form-input" 
                  value={scheduleForm.time}
                  onChange={e => setScheduleForm({ ...scheduleForm, time: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Meeting Mode</label>
                <select 
                  className="form-select"
                  value={scheduleForm.mode}
                  onChange={e => setScheduleForm({ ...scheduleForm, mode: e.target.value })}
                >
                  <option value="Online">Online (Video Call)</option>
                  <option value="Offline">Offline (On-Campus)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{scheduleForm.mode === 'Online' ? 'Google Meet / Zoom URL' : 'Campus Location Room'}</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={scheduleForm.details}
                  onChange={e => setScheduleForm({ ...scheduleForm, details: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Session Primary Focus</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={scheduleForm.topic}
                  onChange={e => setScheduleForm({ ...scheduleForm, topic: e.target.value })}
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowScheduleModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Schedule Session</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: REVIEW & COMPLETE SESSION === */}
      {showReviewModal && selectedSession && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">⭐ Review Exchange Session</h2>
              <button className="modal-close-btn" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label className="form-label">Session Rating (1-5 Stars)</label>
                <select 
                  className="form-select"
                  value={reviewForm.rating}
                  onChange={e => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                >
                  <option value="5">⭐⭐⭐⭐⭐ Excellent</option>
                  <option value="4">⭐⭐⭐⭐ Good</option>
                  <option value="3">⭐⭐⭐ Satisfactory</option>
                  <option value="2">⭐⭐ Poor</option>
                  <option value="1">⭐ Terrible</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Written Feedback</label>
                <textarea 
                  className="form-textarea"
                  placeholder="How well did your peer explain concepts? What did they teach you?"
                  value={reviewForm.reviewText}
                  onChange={e => setReviewForm({ ...reviewForm, reviewText: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ background: 'rgba(3, 218, 197, 0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(3, 218, 197, 0.2)' }}>
                <label className="form-label" style={{ color: 'var(--color-teal)' }}>📝 Notes for Gemini AI Summary</label>
                <textarea 
                  className="form-textarea"
                  placeholder="Paste raw bullet points, keywords, or outline of what was discussed to auto-generate summary documents..."
                  value={reviewForm.sessionNotes}
                  onChange={e => setReviewForm({ ...reviewForm, sessionNotes: e.target.value })}
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={reviewForm.isGeneratingSummary}>
                  {reviewForm.isGeneratingSummary ? 'AI Summarizing...' : 'Submit & Complete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: SKILL VERIFICATION QUIZ === */}
      {showQuizModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">📝 Web Development Verification Quiz</h2>
              <button className="modal-close-btn" onClick={() => setShowQuizModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleQuizSubmit}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                Answer all 3 questions correctly to earn your **Verified Mentor Badge** (🟢) immediately.
              </p>

              <div className="form-group">
                <label className="form-label">Q1: Which library focuses on building declarative component UIs in JS?</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="E.g., Angular, React..."
                  value={quizAnswers.q1}
                  onChange={e => setQuizAnswers({ ...quizAnswers, q1: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Q2: React uses what kind of Dom representation to optimize page rendering speed?</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="E.g., shadow dom, virtual dom..."
                  value={quizAnswers.q2}
                  onChange={e => setQuizAnswers({ ...quizAnswers, q2: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Q3: What parameters are used to pass properties dynamically into React elements?</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="E.g., state, props..."
                  value={quizAnswers.q3}
                  onChange={e => setQuizAnswers({ ...quizAnswers, q3: e.target.value })}
                  required
                />
              </div>

              {quizScore !== null && (
                <div style={{ padding: '12px', borderRadius: '6px', textAlign: 'center', background: quizScore === 3 ? 'var(--color-teal-bg)' : 'var(--color-pink-bg)', color: quizScore === 3 ? 'var(--color-teal)' : 'var(--color-pink)', border: '1px solid', fontSize: '14px', marginBottom: '16px' }}>
                  {quizScore === 3 
                    ? '🎉 3/3 Correct! Verified Mentor Badge (🟢) awarded successfully!' 
                    : `❌ Score: ${quizScore}/3. Try again. Hint: react, virtual dom, props`
                  }
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowQuizModal(false)}>Close</button>
                <button type="submit" className="btn-primary">Submit Answers</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: VIEW COMPLETED AI SUMMARY === */}
      {showSummaryViewModal && selectedSession && selectedSession.summary && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ color: 'var(--color-teal)' }}>🤖 Gemini Session Summary Note</h2>
              <button className="modal-close-btn" onClick={() => setShowSummaryViewModal(false)}>×</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '14px', lineHeight: '1.6' }}>
              <div>
                <strong>Topic: </strong> {selectedSession.topic}
              </div>

              <div>
                <strong style={{ color: 'var(--color-teal)', display: 'block', marginBottom: '6px' }}>Concepts Learned:</strong>
                <ul style={{ paddingLeft: '20px' }}>
                  {selectedSession.summary.keyConcepts.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>

              <div>
                <strong style={{ color: 'var(--color-teal)', display: 'block', marginBottom: '6px' }}>Action Items:</strong>
                <ul style={{ paddingLeft: '20px' }}>
                  {selectedSession.summary.actionItems.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>

              <div>
                <strong style={{ color: 'var(--color-teal)', display: 'block', marginBottom: '6px' }}>Resources Discussed:</strong>
                <ul style={{ paddingLeft: '20px' }}>
                  {selectedSession.summary.resources.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>

              <div>
                <strong style={{ color: 'var(--color-teal)', display: 'block', marginBottom: '6px' }}>Homework Task:</strong>
                <ul style={{ paddingLeft: '20px' }}>
                  {selectedSession.summary.homework.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-primary" onClick={() => setShowSummaryViewModal(false)}>Close Summary</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
