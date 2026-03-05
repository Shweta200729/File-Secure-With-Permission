import { useState, useEffect, useCallback } from 'react';
import api from '../../api/axios';
import { format } from 'date-fns';
import { Activity, DownloadCloud, AlertTriangle, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuditLog() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Filters
    const [actionFilter, setActionFilter] = useState('');

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            let url = `/admin/users/audit-logs?page=${page}&per_page=20`;
            if (actionFilter) url += `&action=${actionFilter}`;

            const { data } = await api.get(url);
            setLogs(data.logs);
            setTotalPages(data.pages);
        } catch (error) {
            toast.error('Failed to retrieve audit trail');
        } finally {
            setLoading(false);
        }
    }, [page, actionFilter]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const handleExport = async () => {
        try {
            const toastId = toast.loading('Generating immutable log export...');
            const response = await api.get('/admin/users/audit-logs/export', { responseType: 'blob' });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `securevault_audit_${new Date().getTime()}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success('Export initiated securely', { id: toastId });
        } catch (error) {
            toast.error('Export failed');
        }
    };

    const getStatusIcon = (status) => {
        if (status === 'success') return <ShieldCheck className="h-4 w-4 text-green-500" />;
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
    };

    return (
        <div className="max-w-6xl mx-auto py-6">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Activity className="h-8 w-8 text-vault-600" /> System Audit Trail
                    </h1>
                    <p className="mt-2 text-gray-500">Immutable record of all access events, authentication attempts, and authorization changes.</p>
                </div>
                <button
                    onClick={handleExport}
                    className="bg-white border text-gray-700 border-gray-300 hover:bg-gray-50 hover:text-gray-900 px-4 py-2.5 rounded-xl text-sm font-medium shadow-sm transition flex items-center gap-2"
                >
                    <DownloadCloud size={18} /> Export CSV
                </button>
            </div>

            <div className="bg-white p-4 rounded-t-xl border-x border-t border-gray-200 shadow-sm flex items-center gap-4">
                <label className="text-sm font-semibold text-gray-700">Filter Event Type:</label>
                <select
                    value={actionFilter}
                    onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
                    className="border border-gray-300 rounded-lg text-sm px-3 py-1.5 focus:ring-vault-500 focus:border-vault-500"
                >
                    <option value="">All Events</option>
                    <option value="LOGIN">Authentication</option>
                    <option value="VIEW_FILE">Document Access (View)</option>
                    <option value="DOWNLOAD_FILE">Document Download</option>
                    <option value="UPLOAD_FILE">Document Upload</option>
                    <option value="PERMISSION_GRANT">Privilege Escalation</option>
                    <option value="PERMISSION_REVOKE">Privilege Revocation</option>
                    <option value="ADMIN_ACCESS">Unauthorized Admin Access</option>
                </select>
            </div>

            <div className="bg-white shadow-sm overflow-hidden border-x border-b border-gray-200 rounded-b-xl">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-[#1e293b] font-mono">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Timestamp (UTC)</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Action</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">User ID</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">File ID</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">IP Address</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Status</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100/60 font-mono text-sm">
                        {logs.map((log) => (
                            <tr key={log.id} className="hover:bg-gray-50">
                                <td className="px-6 py-3 whitespace-nowrap text-gray-500 text-xs">
                                    {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap font-medium text-gray-800">
                                    {log.action}
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-gray-600">UID: {log.user_id}</td>
                                <td className="px-6 py-3 whitespace-nowrap text-gray-600">{log.file_id ? `FID: ${log.file_id}` : '-'}</td>
                                <td className="px-6 py-3 whitespace-nowrap text-gray-500">{log.ip_address}</td>
                                <td className="px-6 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-1.5 font-semibold font-sans tracking-wide uppercase text-[10px] bg-white rounded px-2 w-fit">
                                        {getStatusIcon(log.status)}
                                        <span className={log.status === 'success' ? 'text-green-700' : 'text-red-700'}>{log.status}</span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {loading && <tr><td colSpan="6" className="p-8 text-center text-gray-400 font-sans animate-pulse">Scanning audit logs...</td></tr>}
                        {!loading && logs.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-gray-400 font-sans italic">No events match the criteria.</td></tr>}
                    </tbody>
                </table>

                {/* Pagination */}
                {!loading && totalPages > 1 && (
                    <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                        <span className="text-sm text-gray-700">Page <span className="font-semibold">{page}</span> of <span className="font-semibold">{totalPages}</span></span>
                        <div className="flex gap-2">
                            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 bg-white border border-gray-300 rounded shadow-sm text-sm disabled:opacity-50">Previous</button>
                            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 bg-white border border-gray-300 rounded shadow-sm text-sm disabled:opacity-50">Next</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
