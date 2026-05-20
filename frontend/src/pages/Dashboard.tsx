import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
    LogOut, Plus, Trash2, FileText, Sparkles, 
    Calendar, Shield, Link as LinkIcon, UserCheck
} from 'lucide-react';
import api from '../utils/api';

interface Memory {
    memory_id: number;
    title: string;
    description: string;
    file_path: string | null;
    created_at: string;
    nominees_count: number;
}

const Dashboard: React.FC = () => {
    const [memories, setMemories] = useState<Memory[]>([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(true);
    
    // Quick Nominee Modal / State
    const [nomineeMemoryId, setNomineeMemoryId] = useState<number | null>(null);
    const [nomineeName, setNomineeName] = useState('');
    const [nomineeEmail, setNomineeEmail] = useState('');
    const [nomineePhone, setNomineePhone] = useState('');
    const [nomineeRelation, setNomineeRelation] = useState('');
    const [nomineeAadhar, setNomineeAadhar] = useState('');
    const [nomineeLoading, setNomineeLoading] = useState(false);
    
    const [userName, setUserName] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }

        const userStr = localStorage.getItem('user');
        if (userStr) {
            const user = JSON.parse(userStr);
            setUserName(user.name);
        }

        fetchMemories();
    }, [navigate]);

    const fetchMemories = async () => {
        try {
            const response = await api.get('/memories');
            setMemories(response.data);
        } catch (err) {
            console.error('Failed to fetch memories', err);
        } finally {
            setFetchLoading(false);
        }
    };

    const handleCreateMemory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !description) return;
        setLoading(true);

        const formData = new FormData();
        formData.append('title', title);
        formData.append('description', description);
        if (file) {
            formData.append('file', file);
        }

        try {
            await api.post('/memories', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            setTitle('');
            setDescription('');
            setFile(null);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if (fileInput) fileInput.value = '';
            fetchMemories();
        } catch (err) {
            console.error('Failed to create memory', err);
            alert('Failed to create memory. Please check fields.');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteMemory = async (id: number) => {
        if (!window.confirm('Are you sure you want to delete this memory? This will also remove any linked nominees.')) return;
        try {
            await api.delete(`/memories/${id}`);
            fetchMemories();
        } catch (err) {
            console.error('Failed to delete memory', err);
        }
    };

    const handleAddNominee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!nomineeMemoryId || !nomineeName || !nomineeEmail || !nomineePhone || !nomineeRelation) return;
        setNomineeLoading(true);

        try {
            await api.post('/nominees', {
                memory_id: nomineeMemoryId,
                name: nomineeName,
                email: nomineeEmail,
                phone: nomineePhone,
                relation: nomineeRelation,
                aadhar: nomineeAadhar
            });

            // Reset nominee form
            setNomineeMemoryId(null);
            setNomineeName('');
            setNomineeEmail('');
            setNomineePhone('');
            setNomineeRelation('');
            setNomineeAadhar('');
            
            // Refetch
            fetchMemories();
            alert('Nominee linked to memory successfully!');
        } catch (err) {
            console.error('Failed to link nominee', err);
            alert('Failed to link nominee.');
        } finally {
            setNomineeLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <div className="min-h-screen pb-20">
            {/* Navigation Header */}
            <nav className="glass-panel rounded-none border-t-0 border-x-0 bg-slate-950/40 sticky top-0 z-40 backdrop-blur-md px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles className="h-6 w-6 text-indigo-400 animate-pulse" />
                    <span className="font-extrabold text-xl bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
                        AfterLife Vault
                    </span>
                </div>

                <div className="flex items-center gap-6">
                    <Link to="/dashboard" className="text-white font-semibold border-b-2 border-indigo-500 pb-1">
                        Memories
                    </Link>
                    <Link to="/nominees" className="text-gray-300 hover:text-white transition-colors pb-1">
                        Nominees
                    </Link>
                    <button 
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-200 border border-red-500/30 transition-all font-medium text-sm cursor-pointer"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-6 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Left Side: Create Memory & Summary */}
                <div className="lg:col-span-1 space-y-8">
                    {/* User profile card */}
                    <div className="glass-panel p-6 border border-indigo-500/10 flex items-center gap-4">
                        <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                            {userName ? userName[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-white">Welcome back, {userName || 'User'}</h3>
                            <p className="text-xs text-indigo-300 flex items-center gap-1 mt-0.5">
                                <Shield className="h-3 w-3" /> Secure digital heritage active
                            </p>
                        </div>
                    </div>

                    {/* Create Memory Form */}
                    <div className="glass-panel p-6 border border-indigo-500/15 relative overflow-hidden">
                        <div className="absolute -top-10 -left-10 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl"></div>
                        
                        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                            <Plus className="h-5 w-5 text-indigo-400" /> Preserve New Memory
                        </h3>

                        <form onSubmit={handleCreateMemory} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                    Memory Title
                                </label>
                                <input 
                                    type="text"
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="My Secret Journal, Safe Deposit, Family Message..."
                                    className="input-field py-2.5 text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                    Description / Message
                                </label>
                                <textarea 
                                    required
                                    rows={4}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Type your message, storage details, instructions..."
                                    className="input-field py-2.5 text-sm resize-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                    Attach Media / File (Optional)
                                </label>
                                <input 
                                    id="file-upload"
                                    type="file"
                                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-500/10 file:text-indigo-300 hover:file:bg-indigo-500/20 file:transition-colors file:cursor-pointer input-field p-2 border-dashed border-2"
                                />
                            </div>

                            <button 
                                type="submit"
                                disabled={loading}
                                className="btn-primary py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
                            >
                                {loading ? (
                                    <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                    <>
                                        <Plus className="h-5 w-5" />
                                        <span>Seal in Vault</span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Right Side: Memories List */}
                <div className="lg:col-span-2 space-y-6">
                    <h3 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
                        Your Encrypted Vault
                        <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded-full font-semibold border border-indigo-500/20">
                            {memories.length} item{memories.length !== 1 ? 's' : ''}
                        </span>
                    </h3>

                    {fetchLoading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-sm text-gray-400 font-semibold">Opening Vault...</p>
                        </div>
                    ) : memories.length === 0 ? (
                        <div className="glass-panel p-12 text-center border-dashed border-2 border-indigo-500/10">
                            <Shield className="h-16 w-16 text-indigo-500/20 mx-auto mb-4" />
                            <h4 className="text-lg font-bold text-white mb-1">Your vault is empty</h4>
                            <p className="text-sm text-gray-400 max-w-md mx-auto">
                                No secure memories have been sealed yet. Start by using the form on the left to preserve your first digital memory.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6">
                            {memories.map((memory) => (
                                <div key={memory.memory_id} className="glass-panel p-6 border border-indigo-500/10 relative group hover:border-indigo-500/30 transition-all duration-300 shadow-md">
                                    <div className="flex items-start justify-between gap-4 mb-2">
                                        <div>
                                            <h4 className="font-extrabold text-lg text-white group-hover:text-indigo-300 transition-colors">
                                                {memory.title}
                                            </h4>
                                            <span className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                                <Calendar className="h-3 w-3" /> {new Date(memory.created_at).toLocaleDateString()}
                                            </span>
                                        </div>

                                        <button 
                                            onClick={() => handleDeleteMemory(memory.memory_id)}
                                            className="p-2 rounded-lg bg-red-500/5 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
                                            title="Delete memory"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>

                                    <p className="text-sm text-gray-300 leading-relaxed bg-slate-950/20 p-3.5 rounded-lg border border-white/5 mb-4 whitespace-pre-line">
                                        {memory.description}
                                    </p>

                                    {memory.file_path && (
                                        <div className="flex items-center gap-2 text-xs bg-indigo-500/5 border border-indigo-500/10 px-3 py-2 rounded-lg text-indigo-300 mb-4 inline-flex">
                                            <FileText className="h-4 w-4" />
                                            <a 
                                                href={`http://localhost:5001${memory.file_path}`} 
                                                target="_blank" 
                                                rel="noreferrer"
                                                className="hover:underline font-semibold"
                                            >
                                                Download Attached Document
                                            </a>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/5">
                                        <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                            <UserCheck className="h-4 w-4 text-indigo-400" />
                                            <span>
                                                Nominees linked:{' '}
                                                <strong className="text-indigo-300 font-semibold">{memory.nominees_count}</strong>
                                            </span>
                                        </div>

                                        <button 
                                            onClick={() => setNomineeMemoryId(memory.memory_id)}
                                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/20 hover:border-indigo-500/30 transition-all cursor-pointer"
                                        >
                                            <LinkIcon className="h-3.5 w-3.5" />
                                            <span>Appoint Nominee</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {/* Link Nominee Dialog / Overlay */}
            {nomineeMemoryId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg glass-panel p-8 border border-indigo-500/20 relative shadow-[0_0_50px_rgba(99,102,241,0.2)]">
                        <h3 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
                            <UserCheck className="h-6 w-6 text-indigo-400" /> Appoint Nominee
                        </h3>
                        <p className="text-xs text-gray-400 mb-6">
                            Appoint a trust nominee for memory: <strong className="text-indigo-300">"{memories.find(m => m.memory_id === nomineeMemoryId)?.title}"</strong>.
                        </p>

                        <form onSubmit={handleAddNominee} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                                        Nominee Name
                                    </label>
                                    <input 
                                        type="text" 
                                        required
                                        value={nomineeName}
                                        onChange={(e) => setNomineeName(e.target.value)}
                                        placeholder="Full Name"
                                        className="input-field py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                                        Relation
                                    </label>
                                    <input 
                                        type="text" 
                                        required
                                        value={nomineeRelation}
                                        onChange={(e) => setNomineeRelation(e.target.value)}
                                        placeholder="Spouse, Child, Brother..."
                                        className="input-field py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                                        Email Address
                                    </label>
                                    <input 
                                        type="email" 
                                        required
                                        value={nomineeEmail}
                                        onChange={(e) => setNomineeEmail(e.target.value)}
                                        placeholder="nominee@example.com"
                                        className="input-field py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-400 mb-1">
                                        Phone Number
                                    </label>
                                    <input 
                                        type="text" 
                                        required
                                        value={nomineePhone}
                                        onChange={(e) => setNomineePhone(e.target.value)}
                                        placeholder="+1 234-567-890"
                                        className="input-field py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-400 mb-1">
                                    Aadhar Number (AES Encrypted in database)
                                </label>
                                <input 
                                    type="text" 
                                    value={nomineeAadhar}
                                    onChange={(e) => setNomineeAadhar(e.target.value)}
                                    placeholder="12-digit Aadhar Card Number"
                                    className="input-field py-2 text-sm"
                                />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button 
                                    type="button"
                                    onClick={() => setNomineeMemoryId(null)}
                                    className="w-1/2 py-2.5 rounded-lg border border-white/10 text-gray-300 font-semibold hover:bg-white/5 transition-all text-sm cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={nomineeLoading}
                                    className="w-1/2 btn-primary py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {nomineeLoading ? (
                                        <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <>
                                            <UserCheck className="h-5 w-5" />
                                            <span>Secure Nominee</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
