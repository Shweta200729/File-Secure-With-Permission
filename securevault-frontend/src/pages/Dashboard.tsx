import { useState, useEffect } from 'react';
import api from '../api/axios';
import FileCard from '../components/FileCard';
import { PackageOpen } from 'lucide-react';

export default function Dashboard() {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchFiles();
    }, []);

    const fetchFiles = async () => {
        try {
            const { data } = await api.get('/files/');
            setFiles(data);
        } catch (error) {
            console.error('Failed to fetch files', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-vault-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto py-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">My Secure Files</h1>
                <p className="mt-2 text-gray-500">Documents you have been granted access to view or download.</p>
            </div>

            {files.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                    <div className="mx-auto w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                        <PackageOpen className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">No files available</h3>
                    <p className="mt-1 text-gray-500">You don't have access to any documents yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {files.map(file => (
                        <FileCard key={file.uuid} file={file} />
                    ))}
                </div>
            )}
        </div>
    );
}
