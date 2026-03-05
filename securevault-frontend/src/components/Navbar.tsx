import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, LogOut, FileText, Users, Lock, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        toast.success('Logged out securely');
        navigate('/login');
    };

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex">
                        <Link to="/dashboard" className="flex-shrink-0 flex items-center gap-2">
                            <Shield className="h-8 w-8 text-vault-600" />
                            <span className="font-bold text-xl tracking-tight text-gray-900">SecureVault</span>
                        </Link>
                    </div>

                    {user && (
                        <div className="flex items-center gap-4">
                            <div className="hidden md:ml-6 md:flex md:space-x-4">
                                <Link to="/dashboard" className="text-gray-500 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors">Dashboard</Link>

                                {user.role === 'admin' && (
                                    <>
                                        <Link to="/admin/files" className="text-gray-500 hover:text-vault-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors"><FileText size={16} /> Files</Link>
                                        <Link to="/admin/users" className="text-gray-500 hover:text-vault-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors"><Users size={16} /> Users</Link>
                                        <Link to="/admin/permissions" className="text-gray-500 hover:text-vault-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors"><Lock size={16} /> Permissions</Link>
                                        <Link to="/admin/audit" className="text-gray-500 hover:text-vault-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1 transition-colors"><Activity size={16} /> Logs</Link>
                                    </>
                                )}
                            </div>

                            <div className="flex items-center gap-3 ml-4 pl-4 border-l border-gray-200">
                                <span className="text-xs font-semibold px-2 py-1 bg-vault-100 text-vault-800 rounded-full uppercase tracking-wider">
                                    {user.role}
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="p-2 text-gray-400 hover:text-red-600 transition-colors rounded-full hover:bg-red-50"
                                    title="Logout"
                                >
                                    <LogOut size={20} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
