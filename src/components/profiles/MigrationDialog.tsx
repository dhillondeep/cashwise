import { useState } from 'react';
import { Database, Upload, AlertCircle, Loader2, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { clearData } from '../../services/storage';

export function MigrationDialog() {
  const { migrateLocalData } = useFinance();
  const [migrating, setMigrating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMigrate = async () => {
    setMigrating(true);
    setError(null);
    try {
      await migrateLocalData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed');
      setMigrating(false);
    }
  };

  const handleSkip = () => {
    // Clear local data and reload
    clearData();
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Database size={24} className="text-blue-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">
            Migrate Your Data
          </h2>
        </div>

        <p className="text-gray-600 mb-4">
          We found existing financial data in your browser. Would you like to migrate it to the new database?
        </p>

        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Benefits of migration:</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-green-500">+</span>
              <span>Data persists across browsers</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500">+</span>
              <span>Multiple profile support</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500">+</span>
              <span>Stored securely on your local server</span>
            </li>
          </ul>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-4">
            <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleSkip}
            disabled={migrating}
            className="flex-1 px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg transition-colors disabled:opacity-50"
          >
            Skip & Start Fresh
          </button>
          <button
            onClick={handleMigrate}
            disabled={migrating}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {migrating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Migrating...
              </>
            ) : (
              <>
                <Upload size={16} />
                Migrate Data
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
