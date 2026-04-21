import { AlertTriangle, CheckCircle, Info, AlertCircle } from 'lucide-react';

export interface DrugInfo {
  name: string;
  dosage: string;
  warnings: string[];
  interactions: string[];
  sideEffects: string[];
  safetyLevel: 'safe' | 'caution' | 'warning' | 'danger';
}

interface DrugSafetyCardProps {
  drug: DrugInfo;
}

const safetyConfig = {
  safe: {
    icon: CheckCircle,
    color: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-200',
    label: 'Generally Safe'
  },
  caution: {
    icon: Info,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    label: 'Use with Caution'
  },
  warning: {
    icon: AlertCircle,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    label: 'Warning'
  },
  danger: {
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    label: 'Contraindicated'
  }
};

export function DrugSafetyCard({ drug }: DrugSafetyCardProps) {
  const config = safetyConfig[drug.safetyLevel];
  const Icon = config.icon;

  return (
    <div className={`border ${config.border} rounded-lg p-4 ${config.bg}`}>
      <div className="flex items-start gap-3 mb-3">
        <Icon className={`w-6 h-6 ${config.color} flex-shrink-0 mt-0.5`} />
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{drug.name}</h3>
          <p className="text-sm text-gray-600">{drug.dosage}</p>
          <span className={`inline-block mt-1 px-2 py-0.5 text-xs rounded ${config.color}`}>
            {config.label}
          </span>
        </div>
      </div>

      {drug.warnings.length > 0 && (
        <div className="mb-3">
          <h4 className="font-medium text-sm mb-1">Warnings:</h4>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {drug.warnings.map((warning, i) => (
              <li key={i} className="text-gray-700">{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {drug.interactions.length > 0 && (
        <div className="mb-3">
          <h4 className="font-medium text-sm mb-1">Drug Interactions:</h4>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {drug.interactions.map((interaction, i) => (
              <li key={i} className="text-gray-700">{interaction}</li>
            ))}
          </ul>
        </div>
      )}

      {drug.sideEffects.length > 0 && (
        <div>
          <h4 className="font-medium text-sm mb-1">Common Side Effects:</h4>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {drug.sideEffects.map((effect, i) => (
              <li key={i} className="text-gray-700">{effect}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
