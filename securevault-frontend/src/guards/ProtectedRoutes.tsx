import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = () => {
    const { user, loading } = useAuth();

    if (loading) return <div className="p-8 flex justify-center text-vault-600">Loading vault...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return <Outlet />;
};

export const AdminRoute = () => {
    const { user, loading } = useAuth();

    if (loading) return <div className="p-8 flex justify-center text-vault-600">Loading vault...</div>;
    if (!user || user.role !== 'admin') return <Navigate to="/dashboard" replace />;

    return <Outlet />;
};
