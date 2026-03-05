import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, AdminRoute } from './guards/ProtectedRoutes';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';

// Lazy loading pages (or normal imports)
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FileViewer from './pages/FileViewer';
import AccessDenied from './pages/AccessDenied';
import AdminFiles from './pages/admin/AdminFiles';
import AdminUsers from './pages/admin/AdminUsers';
import Permissions from './pages/admin/Permissions';
import AuditLog from './pages/admin/AuditLog';

function App() {
    const { user, loading } = useAuth();

    if (loading) {
        return <div className="min-h-screen bg-vault-50 flex items-center justify-center text-vault-600 animate-pulse">Initializing SecureVault...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            {user && <Navbar />}

            <main className="flex-grow container mx-auto px-4 py-8">
                <Routes>
                    <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
                    <Route path="/access-denied" element={<AccessDenied />} />

                    {/* Protected Routes (User) */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/view/:uuid" element={<FileViewer />} />
                        <Route path="/" element={<Navigate to="/dashboard" />} />
                    </Route>

                    {/* Admin Routes */}
                    <Route element={<AdminRoute />}>
                        <Route path="/admin/files" element={<AdminFiles />} />
                        <Route path="/admin/users" element={<AdminUsers />} />
                        <Route path="/admin/permissions" element={<Permissions />} />
                        <Route path="/admin/audit" element={<AuditLog />} />
                        <Route path="/admin" element={<Navigate to="/admin/files" />} />
                    </Route>

                    <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
                </Routes>
            </main>
        </div>
    );
}

export default App;
