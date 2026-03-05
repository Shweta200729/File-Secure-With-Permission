import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Document, Page, pdfjs } from 'react-pdf';
import api from '../api/axios';
import { ArrowLeft, ZoomIn, ZoomOut, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure pdfjs worker to run locally to avoid CORS issues if loading via CDN
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export default function FileViewer() {
    const { uuid } = useParams();
    const navigate = useNavigate();
    const [fileUrl, setFileUrl] = useState(null);
    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [scale, setScale] = useState(1.2);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let objectUrl = null;

        const fetchFile = async () => {
            try {
                const response = await api.get(`/files/${uuid}/view`, {
                    responseType: 'blob'
                });
                objectUrl = URL.createObjectURL(response.data);
                setFileUrl(objectUrl);
            } catch (err) {
                if (err.response?.status === 403) {
                    navigate('/access-denied');
                } else {
                    setError('Failed to load document. It may be corrupted or unavailable.');
                    toast.error('Decryption failed or access denied');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchFile();

        return () => {
            // Cleanup ObjectURL
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [uuid, navigate]);

    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
    }

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-vault-600 mx-auto mb-4"></div>
                    <p className="text-gray-500 font-medium tracking-wide animate-pulse">Decrypting document in memory...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-2xl mx-auto mt-12 bg-red-50 p-6 rounded-2xl border border-red-100 text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-red-800">{error}</h3>
                <button
                    onClick={() => navigate('/dashboard')}
                    className="mt-6 px-4 py-2 bg-white text-gray-700 rounded shadow-sm border border-gray-200 hover:bg-gray-50 transition-colors inline-block"
                >
                    Return to Dashboard
                </button>
            </div>
        )
    }

    return (
        <div className="max-w-5xl mx-auto bg-gray-50/50 -mt-4 py-4 min-h-screen flex flex-col">
            <div className="bg-white px-6 py-4 shadow-sm border-b border-gray-200 rounded-t-xl flex flex-wrap justify-between items-center sticky top-16 z-40">
                <button
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors font-medium text-sm"
                >
                    <ArrowLeft size={16} /> Back to Vault
                </button>

                <div className="flex items-center gap-4 bg-gray-100 rounded-lg p-1">
                    <button
                        disabled={pageNumber <= 1}
                        onClick={() => setPageNumber(prev => Math.max(prev - 1, 1))}
                        className="px-3 py-1 bg-white rounded shadow-sm disabled:opacity-50 text-sm font-medium hover:bg-gray-50 transition"
                    >
                        Prev
                    </button>
                    <span className="text-sm font-medium text-gray-700 w-24 text-center">
                        {pageNumber} of {numPages || '--'}
                    </span>
                    <button
                        disabled={pageNumber >= numPages}
                        onClick={() => setPageNumber(prev => Math.min(prev + 1, numPages))}
                        className="px-3 py-1 bg-white rounded shadow-sm disabled:opacity-50 text-sm font-medium hover:bg-gray-50 transition"
                    >
                        Next
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={() => setScale(s => Math.max(0.5, s - 0.2))} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"><ZoomOut size={18} /></button>
                    <span className="text-sm font-medium w-12 text-center">{Math.round(scale * 100)}%</span>
                    <button onClick={() => setScale(s => Math.min(3, s + 0.2))} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"><ZoomIn size={18} /></button>
                </div>
            </div>

            <div className="flex-1 overflow-auto bg-gray-200/50 p-8 flex justify-center rounded-b-xl border-x border-b border-gray-200 shadow-inner">
                <Document
                    file={fileUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                    className="pdf-document"
                    loading={<div className="text-gray-500 animate-pulse">Rendering PDF...</div>}
                >
                    <Page
                        pageNumber={pageNumber}
                        scale={scale}
                        className="shadow-2xl"
                        renderTextLayer={true}
                        renderAnnotationLayer={true}
                    />
                </Document>
            </div>
        </div>
    );
}
