import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
    LogOut, Trash2, Shield, Calendar, Sparkles, User, 
    Mail, Phone, Heart, FileText, Lock
} from 'lucide-react';
import api from '../utils/api';

interface Nominee {
    nominee_id: number;
    memory_id: number;
    memory_title: string;
    name: string;
    email: string;
    phone: string;
    relation: string;
    aadhar: string;
    created_at: string;
}

const Nominees: React.FC = () => {
    const [nominees, setNominees] = useState<Nominee[]>([]);
    const [fetchLoading, setFetchLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }

        fetchNominees();
    }, [navigate]);

    const fetchNominees = async () => {
        try {
            const response = await api.get('/nominees');
            setNominees(response.data);
        } catch (err) {
            console.error('Failed to fetch nominees', err);
        } finally {
            setFetchLoading(false);
        }
    };

    const handleDeleteNominee = async (id: number) => {
        if (!window.confirm('Are you sure you want to remove this nominee?')) return;
        try {
            await api.delete(`/nominees/${id}`);
            fetchNominees();
        } catch (err) {
            console.error('Failed to delete nominee', err);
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
                    <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors pb-1">
                        Memories
                    </Link>
                    <Link to="/nominees" className="text-white font-semibold border-b-2 border-indigo-500 pb-1">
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

            <main className="max-w-7xl mx-auto px-6 mt-10 space-y-8">
                
                {/* Header Title */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
                            Appointed Nominees
                            <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded-full font-semibold border border-indigo-500/20">
                                {nominees.length} active
                            </span>
                        </h2>
                        <p className="text-sm text-gray-400 mt-1">
                            Trusted individuals authorized to retrieve specific vault memories in the future.
                        </p>
                    </div>

                    <div className="glass-panel px-4 py-2 border border-indigo-500/10 flex items-center gap-2 max-w-xs">
                        <Lock className="h-4 w-4 text-indigo-400" />
                        <span className="text-xs text-indigo-300 font-semibold uppercase tracking-wider">
                            End-to-End Cryptography Active
                        </span>
                    </div>
                </div>

                {fetchLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                        <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-gray-400 font-semibold">Decrypting Nominee Register...</p>
                    </div>
                ) : nominees.length === 0 ? (
                    <div className="glass-panel p-12 text-center border-dashed border-2 border-indigo-500/10 max-w-2xl mx-auto">
                        <Heart className="h-16 w-16 text-indigo-500/20 mx-auto mb-4" />
                        <h4 className="text-lg font-bold text-white mb-1">No nominees appointed</h4>
                        <p className="text-sm text-gray-400 mb-6">
                            You have not assigned any trust nominees to your preserved memories yet.
                        </p>
                        <Link 
                            to="/dashboard" 
                            className="btn-primary px-6 py-2.5 inline-flex items-center justify-center gap-2 w-auto"
                        >
                            <span>Go to Vault & Appoint</span>
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {nominees.map((nominee) => (
                            <div 
                                key={nominee.nominee_id} 
                                className="glass-panel p-6 border border-indigo-500/10 hover:border-indigo-500/35 transition-all duration-300 relative group flex flex-col justify-between"
                            >
                                <div className="space-y-4">
                                    {/* Top: Name & Relation */}
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-md">
                                                <User className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-extrabold text-base text-white">{nominee.name}</h4>
                                                <span className="text-xs text-indigo-300 font-semibold flex items-center gap-1">
                                                    <Heart className="h-3 w-3" /> {nominee.relation}
                                                </span>
                                            </div>
                                        </div>

                                        <button 
                                            onClick={() => handleDeleteNominee(nominee.nominee_id)}
                                            className="p-1.5 rounded-lg bg-red-500/5 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
                                            title="Remove nominee"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>

                                    {/* Linked Memory */}
                                    <div className="bg-slate-950/20 border border-white/5 p-3 rounded-lg flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-indigo-400 shrink-0" />
                                        <div className="min-w-0">
                                            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Authorized Memory</p>
                                            <p className="text-sm font-semibold text-gray-200 truncate">"{nominee.memory_title}"</p>
                                        </div>
                                    </div>

                                    {/* Contact Details */}
                                    <div className="space-y-2 text-sm text-gray-300 pt-2">
                                        <div className="flex items-center gap-2">
                                            <Mail className="h-4 w-4 text-gray-500 shrink-0" />
                                            <span className="truncate">{nominee.email}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Phone className="h-4 w-4 text-gray-500 shrink-0" />
                                            <span>{nominee.phone}</span>
                                        </div>
                                        {nominee.aadhar && (
                                            <div className="flex items-center gap-2 bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2 mt-2">
                                                <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
                                                <div className="min-w-0 text-xs">
                                                    <p className="text-[9px] text-emerald-500/70 uppercase font-bold tracking-wider">Aadhar Decrypted</p>
                                                    <p className="font-mono text-emerald-300 tracking-widest">{nominee.aadhar}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="text-[10px] text-gray-500 pt-6 flex items-center gap-1">
                                    <Calendar className="h-3 w-3" /> Appointed on {new Date(nominee.created_at).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default Nominees;
