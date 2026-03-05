import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { format } from 'date-fns';
import { Lock, File as FileIcon, Trash2, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Permissions() {
    const [files, setFiles] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedFile, setSelectedFile] = useState('');
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(false);

    // Form State
    const [selectedUser, setSelectedUser] = useState('');
    const [canView, setCanView] = useState(true);
    const [canDownload, setCanDownload] = useState(false);
    const [expiresAt, setExpiresAt] = useState('');

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [filesRes, usersRes] = await Promise.all([
                api.get('/admin/files/'),
                api.get('/admin/users/')
            ]);
            setFiles(filesRes.data.filter(f => !f.is_deleted));
            setUsers(usersRes.data.filter(u => u.is_active));

            if (filesRes.data.length > 0) {
                setSelectedFile(filesRes.data.find(f => !f.is_deleted)?.uuid || '');
            }
        } catch (error) {
            toast.error('Failed to load system data');
        }
    };

    useEffect(() => {
        if (selectedFile) {
            fetchPermissions(selectedFile);
        }
    }, [selectedFile]);

    const fetchPermissions = async (fileUuid) => {
        setLoading(true);
        try {
            const { data } = await api.get(`/admin/permissions/file/${fileUuid}`);
            setPermissions(data);
        } catch (error) {
            toast.error('Failed to load permissions context');
        } finally {
            setLoading(false);
        }
    };

    const handleGrant = async (e) => {
        e.preventDefault();
        if (!selectedFile || !selectedUser) {
            toast.error('Please select both a file and a user');
            return;
        }

        const file = files.find(f => f.uuid === selectedFile);
        if (!file) return;

        try {
            await api.post('/admin/permissions/', {
                user_id: parseInt(selectedUser),
                file_id: file.id, // Ensure this exists, or we use file.uuid
                file_uuid: file.uuid,
                can_view: canView,
                can_download: canDownload,
                expires_at: expiresAt ? new Date(expiresAt).toISOString() : null
            });

            toast.success('Permission granted securely');
            fetchPermissions(selectedFile);

            // Reset form but keep selected file
            setSelectedUser('');
            setCanView(true);
            setCanDownload(false);
            setExpiresAt('');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to grant permission');
        }
    };

    const handleRevoke = async (permId) => {
        try {
            await api.delete(`/admin/permissions/${permId}`);
            toast.success('Access revoked instantly');
            fetchPermissions(selectedFile);
        } catch (error) {
            toast.error('Revocation failed');
        }
    };

    return (
        <div className="max-w-6xl mx-auto py-6">
            <div className="mb-8 border-b border-gray-200 pb-6">
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                    <KeyRound className="h-8 w-8 text-vault-600" /> Granular Access Control
                </h1>
                <p className="mt-2 text-gray-500">Assign view or download rights per user, per file. Revoke instantly.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left Side: Grant Form */}
                <div className="lg:col-span-1 border border-gray-200 bg-white shadow-sm rounded-xl p-6 h-fit sticky top-24">
                    <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-3 mb-4">Grant Access</h2>

                    <form onSubmit={handleGrant} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Target Document</label>
                            <select
                                value={selectedFile}
                                onChange={(e) => setSelectedFile(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-vault-500 focus:border-vault-500 bg-gray-50"
                            >
                                <option value="" disabled>Select a file...</option>
                                {files.map(f => <option key={f.uuid} value={f.uuid}>{f.original_name}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">User Account</label>
                            <select
                                value={selectedUser}
                                onChange={(e) => setSelectedUser(e.target.value)}
                                required
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-vault-500 focus:border-vault-500"
                            >
                                <option value="" disabled>Select user...</option>
                                {users.map(u => <option key={u.id} value={u.id}>{u.email}</option>)}
                            </select>
                        </div>

                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3">
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={canView}
                                    onChange={(e) => setCanView(e.target.checked)}
                                    className="rounded border-gray-300 text-vault-600 focus:ring-vault-500 w-4 h-4"
                                />
                                <span className="ml-2 text-sm text-gray-900 font-medium">Can View in Browser</span>
                            </label>
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={canDownload}
                                    onChange={(e) => setCanDownload(e.target.checked)}
                                    className="rounded border-gray-300 text-vault-600 focus:ring-vault-500 w-4 h-4"
                                />
                                <span className="ml-2 text-sm text-gray-900 font-medium">Can Download Raw File</span>
                            </label>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Expiration (Optional)</label>
                            <input
                                type="datetime-local"
                                value={expiresAt}
                                onChange={(e) => setExpiresAt(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-vault-500 focus:border-vault-500"
                            />
                            <p className="tracking-tight text-xs text-gray-500 mt-1">Leaves empty for no expiration.</p>
                        </div>

                        <button
                            type="submit"
                            className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-vault-600 hover:bg-vault-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-vault-500 transition-colors"
                        >
                            Issue Permission Token
                        </button>
                    </form>
                </div>

                {/* Right Side: Current Permissions */}
                <div className="lg:col-span-2">
                    {selectedFile ? (
                        <div className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/50 flex justify-between items-center">
                                <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                                    <FileIcon size={16} />
                                    {files.find(f => f.uuid === selectedFile)?.original_name}
                                </h2>
                                <span className="text-xs font-semibold px-2.5 py-1 bg-vault-100 text-vault-800 rounded-full">
                                    {permissions.length} Users Authorized
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-white">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Rights</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Expiry</th>
                                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {loading ? (
                                            <tr><td colSpan="4" className="p-8 text-center text-gray-400">Verifying ACL...</td></tr>
                                        ) : permissions.length === 0 ? (
                                            <tr><td colSpan="4" className="p-12 text-center text-gray-500 italic">No access granted for this document. It is locked.</td></tr>
                                        ) : (
                                            permissions.map((p) => {
                                                const isExpired = p.expires_at && new Date(p.expires_at) < new Date();
                                                return (
                                                    <tr key={p.id} className={`${isExpired ? 'opacity-50 line-through bg-gray-50' : 'hover:bg-gray-50'}`}>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{p.user_email}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex gap-2">
                                                                {p.can_view && <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded border border-blue-100">VIEW</span>}
                                                                {p.can_download && <span className="px-2 py-1 text-xs font-medium bg-purple-50 text-purple-700 rounded border border-purple-100">DL</span>}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 flex flex-col pt-5">
                                                            {p.expires_at ? format(new Date(p.expires_at), 'MMM d, HH:mm') : <span className="text-gray-400">Never</span>}
                                                            {isExpired && <span className="text-xs text-red-500 font-semibold uppercase tracking-tight mt-0.5">Expired</span>}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                            <button
                                                                onClick={() => handleRevoke(p.id)}
                                                                className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors inline-flex"
                                                                title="Revoke Permission"
                                                            >
                                                                <Lock size={16} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                )
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 min-h-[400px]">
                            <div className="text-center text-gray-500">
                                <KeyRound className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                                <p>Select a document from the locker to view its access control list.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
