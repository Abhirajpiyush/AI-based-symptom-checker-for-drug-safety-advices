import { Settings, X, Database } from 'lucide-react';
import { useState } from 'react';

interface DatasetSettingsProps {
  onDatasetChange: (provider: string) => void;
  currentDataset: string;
}

export function DatasetSettings({ onDatasetChange, currentDataset }: DatasetSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [provider, setProvider] = useState(currentDataset);

  const handleSave = () => {
    onDatasetChange(provider);
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 p-4 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors"
      >
        <Settings className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Dataset Settings</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm">
            <p className="text-blue-800">
              <strong>Note:</strong> Currently using mock data. In production, this would connect to real drug databases.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 flex items-center gap-2">
              <Database className="w-4 h-4" />
              Drug Database Source
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="fda">FDA Drug Database</option>
              <option value="rxnorm">RxNorm API</option>
              <option value="openfda">OpenFDA</option>
              <option value="drugbank">DrugBank</option>
              <option value="custom">Custom Dataset</option>
            </select>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleSave}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Save
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
