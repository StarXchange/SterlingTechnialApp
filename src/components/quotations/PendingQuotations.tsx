//@ts-nocheck
const PendingQuotations = () => {
    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
                    <h1 className="text-2xl font-semibold text-gray-800">Pending Quotations</h1>
                </div>
                
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
                    <p className="text-amber-800">
                        ⏳ This feature is currently under development and will be available soon.
                    </p>
                </div>
                
                <div className="mt-6 text-sm text-gray-500">
                    <p>Expected features:</p>
                    <ul className="list-disc list-inside mt-2 space-y-1">
                        <li>Convert quotes to policies with one click</li>
                        <li>Review quote details before conversion</li>
                        <li>Automatic policy number generation</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default PendingQuotations;