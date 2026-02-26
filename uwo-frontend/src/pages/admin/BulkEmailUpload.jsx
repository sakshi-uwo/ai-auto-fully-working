import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Upload, CheckCircle, XCircle, Clock, PaperPlaneTilt, FileText, ArrowClockwise, X, EnvelopeSimple, Calendar, Tag, Article, Trash } from '@phosphor-icons/react';
import toast from 'react-hot-toast';

const BulkEmailUpload = () => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [stats, setStats] = useState({ PENDING: 0, SENT: 0, FAILED: 0 });
    const [recent, setRecent] = useState([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedNote, setSelectedNote] = useState(null); // for the modal
    const [isEditing, setIsEditing] = useState(false);
    const [editedDescription, setEditedDescription] = useState('');

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchStatus = async () => {
        setIsRefreshing(true);
        try {
            const { data } = await api.get('/bulk-email/status');
            setStats(data.stats || { PENDING: 0, SENT: 0, FAILED: 0 });
            setRecent(data.recent || []);
        } catch (err) {
            console.error('Failed to fetch stats', err);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this notification record?')) return;
        try {
            await api.delete(`/bulk-email/${id}`);
            toast.success('Notification deleted');
            if (selectedNote?._id === id) setSelectedNote(null);
            fetchStatus();
        } catch (err) {
            toast.error('Failed to delete notification');
        }
    };

    const handleUpdate = async () => {
        if (!selectedNote) return;
        try {
            const { data } = await api.patch(`/bulk-email/${selectedNote._id}`, {
                description: editedDescription
            });
            toast.success('Notification updated');
            setSelectedNote(data.note);
            setIsEditing(false);
            fetchStatus();
        } catch (err) {
            toast.error('Failed to update notification');
        }
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            toast.success(`Selected: ${selectedFile.name}`);
        }
    };

    const handleUpload = async () => {
        if (!file) return toast.error('Please select an Excel file');
        const formData = new FormData();
        formData.append('file', file);
        setUploading(true);
        try {
            const { data } = await api.post('/bulk-email/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            toast.success(data.message);
            setFile(null);
            fetchStatus();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to upload file');
        } finally {
            setUploading(false);
        }
    };

    const statusBadgeStyle = (status) => ({
        padding: '4px 12px',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: 600,
        textTransform: 'uppercase',
        background: status === 'SENT' ? '#def7ec' : status === 'FAILED' ? '#fde8e8' : '#e1effe',
        color: status === 'SENT' ? '#03543f' : status === 'FAILED' ? '#9b1c1c' : '#1e429f'
    });

    const isMobile = window.innerWidth <= 768;

    return (
        <div style={{ padding: isMobile ? '1rem' : '2rem', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>

            {/* Header + Stats */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: isMobile ? 'column' : 'row' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '1.5rem' : '2rem', fontWeight: 800, color: 'var(--pivot-blue-dark)', marginBottom: '0.25rem' }}>Email Automation</h1>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Bulk schedule system notifications</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
                    {[
                        { label: 'PENDING', value: stats.PENDING || 0, icon: <Clock size={28} weight="duotone" color="var(--pivot-blue-light)" />, color: '#4D88FF' },
                        { label: 'SENT', value: stats.SENT || 0, icon: <CheckCircle size={28} weight="duotone" color="#10b981" />, color: '#10b981' },
                        { label: 'FAILED', value: stats.FAILED || 0, icon: <XCircle size={28} weight="duotone" color="#ef4444" />, color: '#ef4444' }
                    ].map(({ label, value, icon, color }) => (
                        <div key={label} style={{ flex: isMobile ? '1 1 calc(33% - 0.5rem)' : 'auto', padding: isMobile ? '0.6rem' : '0.85rem 1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--glass-bg)', border: `1px solid ${color}44`, backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', gap: isMobile ? '0.5rem' : '0.75rem', boxShadow: 'var(--shadow-elevation)', minWidth: isMobile ? '80px' : 'auto' }}>
                            {React.cloneElement(icon, { size: isMobile ? 22 : 28 })}
                            <div>
                                <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-dim)', display: 'block', letterSpacing: '0.05em' }}>{label}</span>
                                <span style={{ fontSize: isMobile ? '1.1rem' : '1.4rem', fontWeight: 800 }}>{value}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Upload Card */}
            <div className="card" style={{ padding: isMobile ? '1.5rem' : '2.5rem', textAlign: 'center' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <Upload size={22} weight="bold" color="var(--pivot-blue)" /> Upload Excel Data
                    </h2>
                    <p style={{ color: 'var(--text-dim)', marginBottom: '1.5rem', fontSize: '0.8rem' }}>
                        Required: <strong>email</strong>, <strong>reminderdate</strong>, <strong>description</strong>
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'stretch', flexDirection: isMobile ? 'column' : 'row' }}>
                        <label style={{ flex: 1, border: '2px dashed var(--glass-border)', borderRadius: 'var(--radius-md)', padding: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--pivot-blue-soft)', transition: 'var(--transition)' }}>
                            <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} style={{ display: 'none' }} />
                            <FileText size={isMobile ? 28 : 36} weight="duotone" color="var(--pivot-blue)" />
                            <div style={{ textAlign: 'left', minWidth: 0 }}>
                                <p style={{ fontWeight: 600, color: 'var(--pivot-blue-dark)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>{file ? file.name : 'Choose Excel File'}</p>
                                <p style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{file ? `${(file.size / 1024).toFixed(1)} KB` : '.xlsx, .xls'}</p>
                            </div>
                        </label>
                        <button onClick={handleUpload} disabled={uploading || !file} style={{ padding: '0.8rem 1.5rem', borderRadius: 'var(--radius-md)', background: 'var(--pivot-blue)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', opacity: (uploading || !file) ? 0.6 : 1, transition: 'var(--transition)', boxShadow: '0 4px 12px rgba(0, 71, 171, 0.2)', whiteSpace: 'nowrap' }}>
                            {uploading ? <ArrowClockwise className="spin" size={18} /> : <PaperPlaneTilt size={18} weight="bold" />}
                            {uploading ? 'Scheduling...' : 'Schedule'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Activity Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '1.25rem 2rem', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0, 71, 171, 0.03)' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--pivot-blue-dark)' }}>Recent Activity</h3>
                    <button onClick={fetchStatus} style={{ background: 'none', border: 'none', color: 'var(--pivot-blue)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.85rem' }}>
                        <ArrowClockwise className={isRefreshing ? 'spin' : ''} size={16} /> Refresh
                    </button>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: 'rgba(0,0,0,0.02)', textAlign: 'left' }}>
                                {['Recipient', 'Subject', 'Date', 'Status', 'Action'].map(h => (
                                    <th key={h} style={{ padding: isMobile ? '0.7rem' : '0.9rem 1.5rem', fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {recent.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                                        No recent records.
                                    </td>
                                </tr>
                            ) : (
                                recent.map((note) => (
                                    <tr key={note._id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                        <td style={{ padding: isMobile ? '0.7rem' : '1rem 1.5rem', fontWeight: 600, fontSize: '0.85rem' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                {note.recipientEmail?.split('@')[0]}
                                                {note.whatsappNumber && (
                                                    <span style={{ fontSize: '0.7rem', color: '#25D366', marginTop: '0.1rem' }}>
                                                        {note.whatsappNumber}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: isMobile ? '0.7rem' : '1rem 1.5rem', color: 'var(--text-dim)', fontSize: '0.8rem' }}>{note.subject || 'No Subject'}</td>
                                        <td style={{ padding: isMobile ? '0.7rem' : '1rem 1.5rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                                            {new Date(note.scheduledDate).toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: isMobile ? '0.7rem' : '1rem 1.5rem' }}>
                                            <span style={statusBadgeStyle(note.status)}>{note.status}</span>
                                        </td>
                                        <td style={{ padding: isMobile ? '0.7rem' : '1rem 1.5rem' }}>
                                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                <button onClick={() => setSelectedNote(note)} style={{ padding: '4px 8px', borderRadius: '6px', background: 'var(--pivot-blue-soft)', color: 'var(--pivot-blue)', border: 'none', fontWeight: 700, fontSize: '0.7rem', cursor: 'pointer' }}>
                                                    View
                                                </button>
                                                {!isMobile && note.whatsappNumber && (
                                                    <button
                                                        onClick={() => window.open(`https://wa.me/${note.whatsappNumber.replace(/[\s\-\+\(\)]/g, '')}?text=${encodeURIComponent(note.subject + '\n\n' + note.description)}`, '_blank')}
                                                        style={{ padding: '4px 8px', borderRadius: '6px', background: '#dcfce7', color: '#166534', border: 'none', fontWeight: 700, fontSize: '0.7rem', cursor: 'pointer' }}
                                                    >
                                                        WA
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDelete(note._id)}
                                                    style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
                                                >
                                                    <Trash size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Detail Modal */}
            {
                selectedNote && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => { setSelectedNote(null); setIsEditing(false); }}>
                        <div onClick={e => e.stopPropagation()} style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 'var(--radius-lg)', backdropFilter: 'blur(20px)', padding: '2rem', maxWidth: '520px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.2)' }}>
                            {/* Modal Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
                                <h3 style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--pivot-blue-dark)' }}>Notification Detail</h3>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        onClick={() => handleDelete(selectedNote._id)}
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '6px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                        title="Delete this record"
                                        onMouseEnter={(e) => e.currentTarget.style.background = '#fee2e2'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                    >
                                        <Trash size={20} weight="fill" />
                                    </button>
                                    <button onClick={() => { setSelectedNote(null); setIsEditing(false); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)', padding: '4px', borderRadius: '50%' }}>
                                        <X size={22} weight="bold" />
                                    </button>
                                </div>
                            </div>

                            {/* Status Badge */}
                            <span style={{ ...statusBadgeStyle(selectedNote.status), marginBottom: '1.5rem', display: 'inline-block' }}>
                                {selectedNote.status}
                            </span>

                            {/* Fields */}
                            {[
                                { icon: <EnvelopeSimple size={18} weight="duotone" color="var(--pivot-blue)" />, label: 'Recipient', value: selectedNote.recipientEmail },
                                { icon: <PaperPlaneTilt size={18} weight="duotone" color="#25D366" />, label: 'WhatsApp', value: selectedNote.whatsappNumber || 'Not provided' },
                                { icon: <Tag size={18} weight="duotone" color="var(--pivot-blue)" />, label: 'Subject', value: selectedNote.subject },
                                { icon: <Calendar size={18} weight="duotone" color="var(--pivot-blue)" />, label: 'Reminder Date', value: new Date(selectedNote.scheduledDate).toLocaleString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) },
                            ].map(({ icon, label, value }) => (
                                <div key={label} style={{ marginBottom: '1.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                        {icon}
                                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
                                    </div>
                                    <p style={{ fontWeight: 600, color: 'var(--text-main)', paddingLeft: '1.75rem' }}>{value}</p>
                                </div>
                            ))}

                            {/* Message body */}
                            <div style={{ marginBottom: '1.25rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <Article size={18} weight="duotone" color="var(--pivot-blue)" />
                                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Message</span>
                                    </div>
                                    {!isEditing ? (
                                        <button
                                            onClick={() => {
                                                setIsEditing(true);
                                                setEditedDescription(selectedNote.description);
                                            }}
                                            style={{ background: 'none', border: 'none', color: 'var(--pivot-blue)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase' }}
                                        >
                                            Edit
                                        </button>
                                    ) : (
                                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                                            <button
                                                onClick={() => setIsEditing(false)}
                                                style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase' }}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={handleUpdate}
                                                style={{ background: 'none', border: 'none', color: '#10b981', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', textTransform: 'uppercase' }}
                                            >
                                                Save
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {!isEditing ? (
                                    <div style={{ background: 'var(--pivot-blue-soft)', borderRadius: 'var(--radius-md)', padding: '1rem', color: 'var(--text-main)', lineHeight: 1.6, paddingLeft: '1.75rem' }}>
                                        {selectedNote.description}
                                    </div>
                                ) : (
                                    <textarea
                                        value={editedDescription}
                                        onChange={(e) => setEditedDescription(e.target.value)}
                                        style={{ width: '100%', minHeight: '120px', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--pivot-blue-light)', background: 'white', color: 'var(--text-main)', fontSize: '0.9rem', lineHeight: 1.6, outline: 'none', resize: 'vertical' }}
                                    />
                                )}
                            </div>

                            {/* Send WhatsApp Button in Modal */}
                            {selectedNote.whatsappNumber && (
                                <button
                                    onClick={() => window.open(`https://wa.me/${selectedNote.whatsappNumber.replace(/[\s\-\+\(\)]/g, '')}?text=${encodeURIComponent(selectedNote.subject + '\n\n' + selectedNote.description)}`, '_blank')}
                                    style={{
                                        width: '100%',
                                        padding: '1rem',
                                        borderRadius: '12px',
                                        background: '#25D366',
                                        color: 'white',
                                        border: 'none',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.75rem',
                                        marginBottom: '1.5rem',
                                        boxShadow: '0 4px 15px rgba(37, 211, 102, 0.3)',
                                        transition: 'var(--transition)'
                                    }}
                                >
                                    <PaperPlaneTilt size={20} weight="bold" /> Send WhatsApp Message
                                </button>
                            )}

                            {/* Error log if any */}
                            {selectedNote.errorLog && (
                                <div style={{ background: '#fde8e8', borderRadius: 'var(--radius-md)', padding: '0.85rem 1rem', color: '#9b1c1c', fontSize: '0.85rem', marginBottom: '1rem' }}>
                                    <strong>Error:</strong> {selectedNote.errorLog}
                                </div>
                            )}

                            <div style={{ display: 'flex', fontSize: '0.75rem', color: 'var(--text-dim)', justifyContent: 'space-between', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                                <span>Uploaded: {new Date(selectedNote.createdAt).toLocaleString()}</span>
                                <span>ID: {selectedNote._id?.slice(-8)}</span>
                            </div>
                        </div>
                    </div>
                )
            }

            <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
            `}</style>
        </div >
    );
};

export default BulkEmailUpload;
