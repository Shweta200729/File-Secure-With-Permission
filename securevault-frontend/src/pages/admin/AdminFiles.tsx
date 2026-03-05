import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../../api/axios';
import { format } from 'date-fns';
import { UploadCloud, Trash2, File, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminFiles() {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    const fetchFiles = async () => {
        try {
            const { data } = await api.get('/admin/files/');
            setFiles(data);
        } catch (error) {
            toast.error('Failed to load files');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFiles();
    }, []);

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            toast.error('Only PDF files are allowed');
            return;
        }

        if (file.size > 50 * 1024 * 1024) {
            toast.error('File size exceeds 50MB limit');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        setUploading(true);
        const toastId = toast.loading('Encrypting and uploading...');

        try {
            await api.post('/admin/files/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            toast.success('File uploaded and encrypted successfully', { id: toastId });
            fetchFiles();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Upload failed', { id: toastId });
        } finally {
            setUploading(false);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false
    });

    const handleDelete = async (uuid, name) => {
        if (!window.confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) return;

        try {
            await api.delete(`/admin/files/${uuid}`);
            toast.success('File deleted successfully');
            fetchFiles();
        } catch (error) {
            toast.error('Failed to delete file');
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500 animate-pulse">Loading vault files...</div>;

    return (
        <div className="max-w-6xl mx-auto py-6">
            <div className="flex justify-between items-end mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">File Management</h1>
                    <p className="mt-2 text-gray-500">Upload AES-256 encrypted PDFs and manage storage.</p>
                </div>
            </div>

            <div
                {...getRootProps()}
                className={`mb-8 p-12 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-colors ${isDragActive ? 'border-vault-500 bg-vault-50' : 'border-gray-300 bg-white hover:bg-gray-50 hover:border-vault-300'
                    } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
            >
                <input {...getInputProps()} />
                <UploadCloud className={`mx-auto h-12 w-12 mb-4 ${isDragActive ? 'text-vault-500' : 'text-gray-400'}`} />
                <p className="text-lg font-medium text-gray-900">
                    {isDragActive ? 'Drop PDF here' : 'Drag & drop a PDF, or click to select'}
                </p>
                <p className="text-sm text-gray-500 mt-2 flex items-center justify-center gap-1">
                    <AlertCircle size={14} /> Max size: 50MB. File is encrypted server-side before storage.
                </p>
            </div>

            <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">File Name</th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Size</th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Upload Date</th>
                            <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            <th scope="col" className="relative px-6 py-4"><span className="sr-only">Actions</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {files.map((file) => (
                            <tr key={file.uuid} className={file.is_deleted ? 'bg-red-50/50' : 'hover:bg-gray-50 transition-colors'}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <File className={`mr-3 h-5 w-5 ${file.is_deleted ? 'text-red-400' : 'text-vault-500'}`} />
                                        <span className={`text-sm font-medium ${file.is_deleted ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                                            {file.original_name}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {(file.size_bytes / (1024 * 1024)).toFixed(2)} MB
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {format(new Date(file.created_at), 'MMM d, yyyy HH:mm')}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${file.is_deleted ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                                        {file.is_deleted ? 'Deleted' : 'Active'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    {!file.is_deleted && (
                                        <button
                                            onClick={() => handleDelete(file.uuid, file.original_name)}
                                            className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                                            title="Delete File"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {files.length === 0 && (
                            <tr>
                                <td colSpan="5" className="px-6 py-12 text-center text-gray-500 border-t border-gray-100 italic">
                                    No files uploaded yet in the secure vault.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
