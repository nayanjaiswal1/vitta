import { useState } from 'react';
import ChatInputWithAutocomplete from './ChatInputWithAutocomplete';

export default function AutocompleteTest() {
    const [message, setMessage] = useState('');

    const handleSubmit = () => {
        console.log('Message submitted:', message);
        alert(`Message: ${message}`);
        setMessage('');
    };

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-2xl mx-auto">
                <h1 className="text-3xl font-bold mb-6 text-gray-900">
                    Autocomplete Test Page
                </h1>

                <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800">
                        Instructions:
                    </h2>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                        <li>Type <code className="bg-gray-100 px-2 py-1 rounded">#</code> to see categories and tags</li>
                        <li>Type <code className="bg-gray-100 px-2 py-1 rounded">@</code> to see groups</li>
                        <li>Use ↑ ↓ arrows to navigate</li>
                        <li>Press Enter or Tab to select</li>
                        <li>Press Esc to close</li>
                    </ul>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800">
                        Test Input:
                    </h2>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Try typing: "I spent $50 on groceries #" or "Split dinner with @"
                            </label>
                            <ChatInputWithAutocomplete
                                value={message}
                                onChange={setMessage}
                                onSubmit={handleSubmit}
                                placeholder="Type @ or # to test autocomplete..."
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-base"
                            />
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg">
                            <h3 className="text-sm font-semibold text-gray-700 mb-2">Current Value:</h3>
                            <p className="text-gray-900 font-mono text-sm">
                                {message || '(empty)'}
                            </p>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={!message}
                            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Submit Message
                        </button>
                    </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
                    <h3 className="text-sm font-semibold text-yellow-800 mb-2">
                        🔍 Debug:
                    </h3>
                    <p className="text-sm text-yellow-700">
                        Open browser console (F12) to see autocomplete debug logs
                    </p>
                </div>
            </div>
        </div>
    );
}
