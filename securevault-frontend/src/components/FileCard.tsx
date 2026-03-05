import { File, Eye, Download, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function FileCard({ file, onDownload }) {

    const formatSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleDownload = async () => {
        if (!file.can_download) return;
        try {
            const toastId = toast.loading('Decrypting and downloading...');
            const response = await api.get(`/files/${file.uuid}/download`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', file.original_name);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success('Download complete', { id: toastId });
        } catch (error) {
            toast.error('Download failed or denied');
            console.error(error);
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow flex flex-col group">
            <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-red-50 text-red-500 rounded-lg shrink-0">
                    <File size={32} />
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 truncate" title={file.original_name}>
                        {file.original_name}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">{formatSize(file.size_bytes)}</p>
                </div>
            </div>

            <div className="mt-auto space-y-3">
                {file.expires_at && (
                    <div className="flex items-center text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded w-fit gap-1">
                        <Clock size={14} />
                        Expires {format(new Date(file.expires_at), 'MMM d, yyyy')}
                    </div>
                )}

                <div className="flex gap-2 pt-3 border-t border-gray-50">
                    {file.can_view && (
                        <Link
                            to={`/view/${file.uuid}`}
                            className="flex-1 flex justify-center items-center gap-2 bg-vault-50 text-vault-700 py-2 rounded-lg text-sm font-medium hover:bg-vault-100 transition-colors"
                        >
                            <Eye size={16} /> View
                        </Link>
                    )}
                    {file.can_download && (
                        <button
                            onClick={handleDownload}
                            className="flex-1 flex justify-center items-center gap-2 bg-gray-50 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
                        >
                            <Download size={16} /> Download
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
