import React, { useState, useEffect } from 'react';
import {
    Plus, Buildings, Users, Gear, ChartLineUp,
    CurrencyDollar, PencilSimple, Trash, UserPlus,
    ArrowRight, CheckCircle, WarningCircle, Sparkle,
    FileArrowUp, Calendar, Clock, Checks, FileText,
    Robot, HardDrive, MagnifyingGlass, HardHat,
    TreasureChest, ShieldCheck, ChatCircleText, TrendUp
} from '@phosphor-icons/react';
import api from '../../services/api';
import socketService from '../../services/socket';
import CreateProjectModal from '../../components/CreateProjectModal';
import AIPlanningModal from '../../components/AIPlanningModal';
import ScheduleGenerationModal from '../../components/ScheduleGenerationModal';
import MilestoneManagementModal from '../../components/MilestoneManagementModal';
import UploadDocsModal from '../../components/UploadDocsModal';

const BuilderDashboard = () => {
    const [showCreateProjectModal, setShowCreateProjectModal] = useState(false);
    const [showAIPlanningModal, setShowAIPlanningModal] = useState(false);
    const [showScheduleGenerationModal, setShowScheduleGenerationModal] = useState(false);
    const [showMilestoneModal, setShowMilestoneModal] = useState(false);
    const [showUploadDocsModal, setShowUploadDocsModal] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [projects, setProjects] = useState([]);
    const [subContractors, setSubContractors] = useState([]);
    const [financialSummary, setFinancialSummary] = useState({ totalBudget: 0, totalSpent: 0 });
    const [loading, setLoading] = useState(true);
    const [expenses, setExpenses] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [docSearch, setDocSearch] = useState('');
    const [attStats, setAttStats] = useState({ totalWorkers: 0, present: 0 });

    // helper to parse budget strings like "$1,200,000" to a number
    const parseMoney = (val) => {
        if (!val) return 0;
        if (typeof val === 'number') return val;
        return parseFloat(String(val).replace(/[^0-9.]/g, '')) || 0;
    };

    const inventoryAlerts = [
        { id: 1, item: 'Cement Bags', status: 'Low Stock', project: 'Skyline Towers' },
        { id: 2, item: 'Steel Rods', status: 'Reorder Now', project: 'Green Valley' }
    ];

    const purchaseOrders = [
        { id: 101, item: 'HVAC Units', amount: '$12,000', status: 'Pending Approval', vendor: 'AirCool Systems' },
        { id: 102, item: 'Safety Gear', amount: '$2,500', status: 'Approved', vendor: 'SafeBuild Inc.' }
    ];

    const safetyReports = [
        { id: 1, site: 'Downtown A', status: 'Compliant', date: '2026-02-18' },
        { id: 2, site: 'West Wing', status: 'Action Required', date: '2026-02-17' },
    ];

    useEffect(() => {
        fetchDashboardData();

        // Real-time listeners
        socketService.on('project-added', fetchDashboardData);
        socketService.on('project-updated', fetchDashboardData);
        socketService.on('attendanceUpdated', fetchDashboardData);

        return () => {
            socketService.off('project-added');
            socketService.off('project-updated');
            socketService.off('attendanceUpdated');
        };
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [projectsRes, subsRes, attStatsRes, expensesRes, docsRes] = await Promise.all([
                api.get('/projects').catch(() => ({ data: [] })),
                api.get('/users?role=subcontractor').catch(() => ({ data: [] })),
                api.get('/attendance/stats').catch(() => ({ data: { totalWorkers: 0, present: 0 } })),
                api.get('/expenses').catch(() => ({ data: [] })),
                api.get('/documents').catch(() => ({ data: [] }))
            ]);

            const projData = projectsRes.data || [];
            setProjects(projData);
            setSubContractors(subsRes.data || []);
            setAttStats(attStatsRes.data);
            setExpenses(expensesRes.data || []);
            setDocuments(docsRes.data || []);

            const totalBudget = projData.reduce((acc, curr) => acc + parseMoney(curr.budget), 0);
            const totalSpent = projData.reduce((acc, curr) => acc + parseMoney(curr.spent), 0);
            setFinancialSummary({ totalBudget, totalSpent });

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatBudget = (val) => {
        if (isNaN(val) || val === null || val === undefined) return "$0";
        if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
        if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
        return `$${val}`;
    };

    const handleExpenseAction = async (id, status) => {
        try {
            await api.patch(`/expenses/${id}`, { status });
            setExpenses(prev => prev.map(e => e._id === id ? { ...e, status } : e));
        } catch (err) {
            console.error('Failed to update expense status:', err);
        }
    };

    const handleAIAction = async (type) => {
        try {
            const endpoint = type === 'analyze' ? 'analyze-planning' : 'generate-schedule';
            await api.post(`/ai/${endpoint}`, {
                projectId: selectedProject?._id || projects[0]?._id
            });
            if (type === 'analyze') setShowAIPlanningModal(true);
            else setShowScheduleGenerationModal(true);
        } catch (err) {
            console.error(`AI ${type} failed:`, err);
        }
    };

    const handleCreateProject = async (projectData) => {
        try {
            const payload = {
                name: projectData.projectName,
                location: projectData.siteAddress || projectData.location,
                budget: projectData.estimatedCost ? `$${parseFloat(projectData.estimatedCost).toLocaleString()}` : "$0",
                description: projectData.description,
                status: projectData.status || 'Active',
                startDate: projectData.startDate,
                endDate: projectData.endDate
            };

            if (selectedProject) {
                // Update existing project
                const response = await api.patch(`/projects/${selectedProject._id}`, payload);
                setProjects(prev => prev.map(p => p._id === selectedProject._id ? response.data : p));
                console.log('✅ Project updated successfully');
            } else {
                // Create new project
                const response = await api.post('/projects', payload);
                setProjects(prev => [response.data, ...prev]);
                console.log('✅ Project created successfully');
            }

            setShowCreateProjectModal(false);
            setSelectedProject(null);
            fetchDashboardData(); // Refresh stats
        } catch (error) {
            console.error('Error saving project:', error);
            const errorMsg = error.response?.data?.message || error.message || 'Unknown error';
            alert(`Failed to save project: ${errorMsg}`);
        }
    };

    const isMobile = window.innerWidth <= 768;

    return (
        <div style={{ padding: isMobile ? '0.75rem' : '1.5rem', maxWidth: '1600px', margin: '0 auto', fontFamily: 'Inter, sans-serif', background: '#f8fafc', minHeight: '100vh', paddingBottom: '4rem' }}>
            {/* Header */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '1.5rem' : '2rem', fontWeight: 900, color: '#003380', margin: 0, letterSpacing: '-1px' }}>Project Portfolio</h1>
                    <p style={{ color: '#64748b', fontWeight: 600, fontSize: '0.85rem', marginTop: '4px' }} className="mobile-hide">Manage construction projects</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', width: isMobile ? '100%' : 'auto' }}>
                    <button
                        onClick={() => setShowUploadDocsModal(true)}
                        style={{
                            flex: isMobile ? 1 : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px 16px',
                            background: 'white', color: '#003380', border: '1.5px solid #003380',
                            borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem'
                        }}
                    >
                        <FileArrowUp size={18} weight="bold" /> Docs
                    </button>
                    <button
                        onClick={() => {
                            setSelectedProject(null);
                            setShowCreateProjectModal(true);
                        }}
                        style={{
                            flex: isMobile ? 1 : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px 16px',
                            background: '#0047AB', color: 'white', border: 'none',
                            borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem'
                        }}
                    >
                        <Plus size={18} weight="bold" /> New Project
                    </button>
                </div>
            </div>

            <div className="dashboard-grid">
                {/* Left Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>

                    {/* Quick Stats Grid */}
                    <div className="stats-grid">
                        <div className="stat-card blue" style={{
                            background: 'linear-gradient(135deg, #0047AB 0%, #003380 100%)',
                            padding: '1.5rem', borderRadius: '24px',
                            color: 'white', boxShadow: '0 15px 35px rgba(0, 71, 171, 0.2)',
                            position: 'relative', overflow: 'hidden'
                        }}>
                            <div style={{ position: 'relative', zIndex: 1 }}>
                                <TrendUp size={32} weight="bold" style={{ marginBottom: '1.2rem', opacity: 0.9 }} />
                                <div style={{ fontSize: '1rem', opacity: 0.8, fontWeight: 600, marginBottom: '0.4rem' }}>Portfolio Progress</div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                    <span style={{ fontSize: '2rem', fontWeight: 900 }}>
                                        {projects.length > 0 ? (projects.reduce((a, b) => a + (b.progress || 0), 0) / projects.length).toFixed(1) : "0.0"}%
                                    </span>
                                </div>
                            </div>
                            <ChartLineUp size={120} weight="thin" style={{ position: 'absolute', bottom: '-20px', right: '-20px', opacity: 0.1 }} />
                        </div>

                        <div className="stat-card" style={{
                            background: 'white', padding: '1.5rem', borderRadius: '24px',
                            border: '1px solid #f1f5f9', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)'
                        }}>
                            <CurrencyDollar size={28} weight="bold" color="#0047AB" style={{ marginBottom: '0.8rem' }} />
                            <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, marginBottom: '0.2rem' }}>Total Budget</div>
                            <div style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>
                                {formatBudget(financialSummary.totalBudget)}
                            </div>
                        </div>

                        <div className="stat-card" style={{
                            background: 'white', padding: '1.5rem', borderRadius: '24px',
                            border: '1px solid #f1f5f9', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)'
                        }}>
                            <Users size={28} weight="bold" color="#6366f1" style={{ marginBottom: '0.8rem' }} />
                            <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, marginBottom: '0.2rem' }}>Active Resources</div>
                            <div style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a' }}>{attStats.present}</div>
                        </div>
                    </div>

                    {/* Active Construction Projects */}
                    <div>
                        <h3 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <Buildings size={28} weight="fill" color="#0047AB" /> Active Construction Projects
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            {projects.length > 0 ? projects.map((project, idx) => (
                                <div key={project._id || idx} style={{
                                    background: 'white', padding: isMobile ? '1.25rem' : '2rem', borderRadius: '24px',
                                    border: '1px solid #f1f5f9', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <h4 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{project.name}</h4>
                                                <button
                                                    onClick={() => {
                                                        setSelectedProject(project);
                                                        setShowCreateProjectModal(true); // Reusing CreateProjectModal for editing
                                                    }}
                                                    style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                                                >
                                                    <PencilSimple size={16} weight="bold" />
                                                </button>
                                            </div>
                                            <p style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>{project.location || 'Location'}</p>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '1rem', fontWeight: 900, color: '#0047AB' }}>{project.progress || 0}%</div>
                                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700 }}>Progress</div>
                                        </div>
                                    </div>
                                    {/* Progress Bar */}
                                    <div style={{ marginBottom: '2rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 700 }}>Overall Construction Progress</span>
                                            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0047AB' }}>{project.progress || 0}%</span>
                                        </div>
                                        <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                                            <div style={{
                                                height: '100%',
                                                width: `${project.progress || 0}%`,
                                                background: 'linear-gradient(90deg, #0047AB 0%, #3b82f6 100%)',
                                                borderRadius: '9999px',
                                                transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)'
                                            }} />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Calendar size={20} weight="bold" color="#0047AB" /> Project Timeline
                                        </div>
                                        <button
                                            onClick={() => {
                                                setSelectedProject(project);
                                                setShowMilestoneModal(true);
                                            }}
                                            style={{ background: 'none', border: 'none', color: '#0047AB', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline' }}
                                        >
                                            Manage Milestones
                                        </button>
                                    </div>
                                    <div className="milestone-grid">
                                        {(project.timeline || [
                                            { label: 'Planning', date: 'Oct 2025', color: '#eef2ff', textColor: '#4338ca', active: true },
                                            { label: 'Foundation', date: 'Dec 2025', color: '#f8fafc', textColor: '#64748b' },
                                            { label: 'Structure', date: 'Mar 2026', color: '#f8fafc', textColor: '#64748b' }
                                        ]).slice(0, 3).map((item, midx) => (
                                            <div key={midx} style={{
                                                padding: '16px', background: item.color || '#f8fafc', borderRadius: '18px',
                                                border: item.active ? '1.5px solid #4338ca' : '1px solid #f1f5f9',
                                                transition: 'all 0.2s'
                                            }}>
                                                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: item.textColor || '#64748b', marginBottom: '4px' }}>{item.label}</div>
                                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: item.textColor || '#64748b', opacity: 0.7 }}>{item.date}</div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mini-grid">
                                        <div style={{ padding: isMobile ? '1.25rem' : '1.8rem', background: '#f8fafc', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Financial Snapshot</div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <div style={{ fontSize: isMobile ? '1.3rem' : '1.6rem', fontWeight: 900, color: '#0f172a' }}>{project.spent || '$0'}</div>
                                                    <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>Spent of <span style={{ color: '#0f172a' }}>{project.budget || '$0'}</span></div>
                                                </div>
                                                {!isMobile && (
                                                    <div style={{ padding: '12px', background: 'white', borderRadius: '14px', color: '#0047AB', boxShadow: '0 4px 10px rgba(0,0,0,0.03)' }}>
                                                        <CurrencyDollar size={28} weight="bold" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{ padding: isMobile ? '1.25rem' : '1.8rem', background: '#f8fafc', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Lead Assignment</div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                <div style={{
                                                    width: isMobile ? '36px' : '44px', height: isMobile ? '36px' : '44px', borderRadius: '14px', background: '#0047AB',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    color: 'white', fontSize: isMobile ? '0.8rem' : '1rem', fontWeight: 900,
                                                    boxShadow: '0 4px 12px rgba(0, 71, 171, 0.2)'
                                                }}>
                                                    {project.assignedTo?.name?.charAt(0) || 'U'}
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: isMobile ? '0.9rem' : '1rem', fontWeight: 800, color: '#0f172a' }}>{project.assignedTo?.name || 'Unassigned'}</div>
                                                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>Project Supervisor</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '24px', border: '1px dashed #cbd5e1' }}>
                                    <p style={{ color: '#64748b', fontWeight: 600 }}>No active projects found. Use the buttons above or the AI Advisor to get started.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                    {/* AI Project Advisor */}
                    <div style={{
                        background: '#001a4d', padding: '2.5rem 2rem', borderRadius: '30px',
                        color: 'white', position: 'relative', overflow: 'hidden',
                        boxShadow: '0 10px 30px rgba(0, 26, 77, 0.2)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.2rem' }}>
                            <Sparkle size={28} weight="fill" color="#ffd700" />
                            <h4 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0 }}>AI Project Advisor</h4>
                        </div>
                        <p style={{ fontSize: '0.95rem', lineHeight: '1.7', opacity: 0.9, fontWeight: 500, marginBottom: '2rem', position: 'relative', zIndex: 1 }}>
                            "Based on the steel shortage in North Suburbs, I recommend pre-stocking rebar for **Green Valley residency** within the next 48 hours to avoid a 12% cost hike."
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative', zIndex: 1 }}>
                            <button
                                onClick={() => handleAIAction('analyze')}
                                style={{
                                    width: '100%', padding: '14px', borderRadius: '14px',
                                    background: 'white', color: '#001a4d', border: 'none',
                                    fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}>Analyze Planning</button>
                            <button
                                onClick={() => handleAIAction('generate')}
                                style={{
                                    width: '100%', padding: '14px', borderRadius: '14px',
                                    background: 'transparent', color: 'white', border: '1.5px solid rgba(255,255,255,0.3)',
                                    fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}>Generate Schedule</button>
                        </div>
                        <Robot size={120} weight="light" style={{ position: 'absolute', bottom: '-30px', right: '-30px', opacity: 0.08 }} />
                    </div>

                    {/* Expense Approvals */}
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '30px',
                        border: '1px solid #f1f5f9', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.8rem' }}>
                            <h4 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <CheckCircle size={24} color="#16a34a" weight="bold" /> Expense Approvals
                            </h4>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                            {expenses.filter(e => e.status === 'Pending' || !e.status).length > 0 ? (
                                expenses.filter(e => e.status === 'Pending' || !e.status).slice(0, 5).map((expense) => (
                                    <div key={expense._id} style={{ padding: '1.4rem', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{expense.category}</div>
                                            <div style={{ fontSize: '1rem', fontWeight: 900, color: '#0047AB' }}>{expense.amount}</div>
                                        </div>
                                        <p style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, marginBottom: '1.2rem' }}>
                                            {expense.projectId?.name || 'General Project'} • Today
                                        </p>
                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button
                                                onClick={() => handleExpenseAction(expense._id, 'Approved')}
                                                style={{ flex: 1.5, padding: '10px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}
                                            >Approve</button>
                                            <button
                                                onClick={() => handleExpenseAction(expense._id, 'Declined')}
                                                style={{ flex: 1, padding: '10px', background: 'white', color: '#64748b', border: '1px solid #e2e8f0', borderRadius: '10px', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}
                                            >Decline</button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={{ padding: '3rem 2rem', textAlign: 'center', color: '#94a3b8', background: '#f8fafc', borderRadius: '24px', border: '1.5px dashed #e2e8f0' }}>
                                    <Checks size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
                                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem', color: '#64748b' }}>No pending approvals</p>
                                    <p style={{ fontSize: '0.8rem', marginTop: '4px', opacity: 0.8 }}>Everything is up to date!</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Project Documents */}
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '30px',
                        border: '1px solid #f1f5f9', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.03)'
                    }}>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0f172a', marginBottom: '1.8rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <HardDrive size={24} color="#0047AB" weight="bold" /> Project Documents
                        </h4>
                        <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
                            <MagnifyingGlass size={18} color="#64748b" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                            <input
                                type="text"
                                placeholder="Search project files..."
                                value={docSearch}
                                onChange={(e) => setDocSearch(e.target.value)}
                                style={{
                                    width: '100%', padding: '14px 14px 14px 48px',
                                    borderRadius: '14px', border: '1px solid #e2e8f0',
                                    fontSize: '0.9rem', boxSizing: 'border-box',
                                    background: '#f8fafc', fontWeight: 500
                                }}
                            />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
                            {documents.length > 0 ? (
                                documents
                                    .filter(d => !docSearch || d.title?.toLowerCase().includes(docSearch.toLowerCase()) || d.fileName?.toLowerCase().includes(docSearch.toLowerCase()))
                                    .slice(0, 10)
                                    .map((doc) => (
                                        <div key={doc._id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px', borderRadius: '14px', transition: 'background 0.2s', cursor: 'pointer' }}
                                            onMouseOver={(e) => e.currentTarget.style.background = '#f8fafc'}
                                            onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                                            <div style={{ padding: '12px', background: '#eff6ff', borderRadius: '14px', color: '#0047AB', flexShrink: 0 }}>
                                                <FileText size={22} weight="bold" />
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.fileName || doc.title}</div>
                                                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>{doc.category} • {doc.projectId?.name || 'General'}</div>
                                            </div>
                                        </div>
                                    ))
                            ) : (
                                // Placeholder docs if none exist (matching Image 2)
                                [
                                    { name: 'Blueprint_Final_v2.pdf', meta: 'Technical • Skyline Towers' },
                                    { name: 'Structural_Audit_Report.docx', meta: 'Compliance • Green Valley' }
                                ].map((doc, idx) => (
                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px', borderRadius: '14px' }}>
                                        <div style={{ padding: '12px', background: '#eff6ff', borderRadius: '14px', color: '#0047AB', flexShrink: 0 }}>
                                            <FileText size={22} weight="bold" />
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>{doc.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>{doc.meta}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Retaining AI Modals */}
            {
                showCreateProjectModal && (
                    <CreateProjectModal
                        project={selectedProject}
                        onClose={() => {
                            setShowCreateProjectModal(false);
                            setSelectedProject(null);
                        }}
                        onSave={handleCreateProject}
                    />
                )
            }
            {showAIPlanningModal && <AIPlanningModal onClose={() => setShowAIPlanningModal(false)} />}
            {showScheduleGenerationModal && <ScheduleGenerationModal onClose={() => setShowScheduleGenerationModal(false)} />}
            {
                showMilestoneModal && (
                    <MilestoneManagementModal
                        project={selectedProject}
                        onClose={() => {
                            setShowMilestoneModal(false);
                            setSelectedProject(null);
                        }}
                    />
                )
            }
            {
                showUploadDocsModal && (
                    <UploadDocsModal onClose={() => setShowUploadDocsModal(false)} />
                )
            }
        </div >
    );
};

export default BuilderDashboard;
