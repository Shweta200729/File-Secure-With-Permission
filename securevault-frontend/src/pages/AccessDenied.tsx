import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AccessDenied() {
    return (
        <div className="min-h-[70vh] flex items-center justify-center -mt-8">
            <div className="max-w-md w-full text-center">
                <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
                    <ShieldAlert className="h-12 w-12 text-red-600" />
                </div>
                <h1 className="text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">Access Denied</h1>
                <p className="text-lg text-gray-500 mb-8 max-w-sm mx-auto">
                    You do not have permission to access this resource or your authorization has expired.
                </p>
                <Link
                    to="/dashboard"
                    className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-vault-700 bg-vault-100 hover:bg-vault-200 transition-colors"
                >
                    Return to Dashboard
                </Link>
            </div>
        </div>
    );
}
