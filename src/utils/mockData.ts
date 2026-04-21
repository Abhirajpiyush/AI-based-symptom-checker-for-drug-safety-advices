import { DrugInfo } from '../components/DrugSafetyCard';

export const symptomToDrugs: Record<string, DrugInfo[]> = {
  'Headache': [
    {
      name: 'Ibuprofen',
      dosage: '200-400mg every 4-6 hours',
      warnings: ['Do not exceed 1200mg per day', 'Take with food'],
      interactions: ['Blood thinners', 'Aspirin', 'Corticosteroids'],
      sideEffects: ['Stomach upset', 'Nausea', 'Dizziness'],
      safetyLevel: 'safe'
    },
    {
      name: 'Acetaminophen',
      dosage: '500-1000mg every 4-6 hours',
      warnings: ['Do not exceed 4000mg per day', 'Avoid with alcohol'],
      interactions: ['Warfarin', 'Isoniazid'],
      sideEffects: ['Rare allergic reactions', 'Liver damage (overdose)'],
      safetyLevel: 'safe'
    }
  ],
  'Fever': [
    {
      name: 'Acetaminophen',
      dosage: '500-1000mg every 4-6 hours',
      warnings: ['Do not exceed 4000mg per day', 'Monitor liver function'],
      interactions: ['Warfarin', 'Alcohol'],
      sideEffects: ['Rare allergic reactions', 'Nausea'],
      safetyLevel: 'safe'
    },
    {
      name: 'Ibuprofen',
      dosage: '200-400mg every 4-6 hours',
      warnings: ['Take with food', 'Monitor for stomach issues'],
      interactions: ['Blood thinners', 'ACE inhibitors'],
      sideEffects: ['Stomach upset', 'Heartburn'],
      safetyLevel: 'caution'
    }
  ],
  'Nausea': [
    {
      name: 'Ondansetron',
      dosage: '4-8mg every 8 hours',
      warnings: ['May cause constipation', 'Risk of serotonin syndrome'],
      interactions: ['Antidepressants', 'Tramadol', 'Other serotonergic drugs'],
      sideEffects: ['Headache', 'Constipation', 'Dizziness'],
      safetyLevel: 'caution'
    },
    {
      name: 'Metoclopramide',
      dosage: '10mg before meals',
      warnings: ['Risk of tardive dyskinesia', 'Limit use to 12 weeks'],
      interactions: ['Antipsychotics', 'Drugs affecting dopamine'],
      sideEffects: ['Drowsiness', 'Restlessness', 'Movement disorders'],
      safetyLevel: 'warning'
    }
  ],
  'Cough': [
    {
      name: 'Dextromethorphan',
      dosage: '10-20mg every 4 hours',
      warnings: ['Do not exceed 120mg per day', 'Avoid with MAO inhibitors'],
      interactions: ['SSRIs', 'MAO inhibitors', 'Quinidine'],
      sideEffects: ['Drowsiness', 'Dizziness', 'Nausea'],
      safetyLevel: 'safe'
    }
  ],
  'Chest Pain': [
    {
      name: 'Aspirin',
      dosage: '81-325mg (chew if emergency)',
      warnings: ['CALL 911 IMMEDIATELY for chest pain', 'Do not delay emergency care'],
      interactions: ['Blood thinners', 'NSAIDs', 'Corticosteroids'],
      sideEffects: ['Stomach upset', 'Bleeding risk'],
      safetyLevel: 'danger'
    }
  ],
  'Fatigue': [
    {
      name: 'Multivitamin',
      dosage: 'One daily with food',
      warnings: ['Do not exceed recommended dose', 'Check for allergies'],
      interactions: ['Minimal interactions with most medications'],
      sideEffects: ['Mild stomach upset', 'Nausea if taken on empty stomach'],
      safetyLevel: 'safe'
    }
  ]
};

export async function fetchDrugSafetyInfo(symptoms: string[]): Promise<DrugInfo[]> {
  await new Promise(resolve => setTimeout(resolve, 800));

  const allDrugs: DrugInfo[] = [];
  const seenDrugs = new Set<string>();

  symptoms.forEach(symptom => {
    const drugs = symptomToDrugs[symptom] || [];
    drugs.forEach(drug => {
      if (!seenDrugs.has(drug.name)) {
        seenDrugs.add(drug.name);
        allDrugs.push(drug);
      }
    });
  });

  return allDrugs;
}
