import { useState, useEffect } from 'react';
import { User, Heart, Settings, Shield, Download, Trash2, Plus, Users } from 'lucide-react';
import { databaseService, AppUser, UserProfile, HealthProfile, UserPreferences, PrivacySettings } from '../utils/databaseService';

interface UserProfileManagerProps {
  activeUserId: string | null;
  users: AppUser[];
  onCreateUser: () => Promise<void>;
  onSwitchUser: (userId: string) => Promise<void>;
  onProfileUpdate?: () => void;
}

export function UserProfileManager({ activeUserId, users, onCreateUser, onSwitchUser, onProfileUpdate }: UserProfileManagerProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'health' | 'preferences' | 'privacy'>('profile');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [healthProfile, setHealthProfile] = useState<HealthProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeUserId]);

  const loadData = async () => {
    setLoading(true);
    if (!activeUserId) {
      setLoading(false);
      return;
    }

    try {
      const [profile, health, prefs, privacy] = await Promise.all([
        databaseService.getUserProfile(activeUserId),
        databaseService.getHealthProfile(activeUserId),
        databaseService.getUserPreferences(activeUserId),
        databaseService.getPrivacySettings(activeUserId),
      ]);
      setUserProfile(profile);
      setHealthProfile(health);
      setPreferences(prefs);
      setPrivacySettings(privacy);
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveUserProfile = async (profile: UserProfile) => {
    if (!activeUserId) return;
    try {
      await databaseService.saveUserProfile(profile);
      setUserProfile(profile);
      onProfileUpdate?.();
    } catch (error) {
      console.error('Error saving user profile:', error);
    }
  };

  const saveHealthProfile = async (health: HealthProfile) => {
    if (!activeUserId) return;
    try {
      await databaseService.saveHealthProfile(health);
      setHealthProfile(health);
      onProfileUpdate?.();
    } catch (error) {
      console.error('Error saving health profile:', error);
    }
  };

  const savePreferences = async (prefs: UserPreferences) => {
    if (!activeUserId) return;
    try {
      await databaseService.saveUserPreferences(prefs);
      setPreferences(prefs);
      onProfileUpdate?.();
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  };

  const savePrivacySettings = async (settings: PrivacySettings) => {
    if (!activeUserId) return;
    try {
      await databaseService.savePrivacySettings(settings);
      setPrivacySettings(settings);
      onProfileUpdate?.();
    } catch (error) {
      console.error('Error saving privacy settings:', error);
    }
  };

  const exportData = async () => {
    try {
      const data = await databaseService.exportAllData(activeUserId ?? undefined);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `health-advisor-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Error exporting data. Please try again.');
    }
  };

  const deleteAllData = async () => {
    if (!confirm('Are you sure you want to delete all local data? This action cannot be undone.')) {
      return;
    }
    try {
      await databaseService.deleteAllData();
      setUserProfile(null);
      setHealthProfile(null);
      setPreferences(null);
      setPrivacySettings(null);
      onProfileUpdate?.();
      alert('All data has been deleted.');
    } catch (error) {
      console.error('Error deleting data:', error);
      alert('Error deleting data. Please try again.');
    }
  };

  const currentUser = users.find((user) => user.id === activeUserId);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-500">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">User Profile</h2>
            {currentUser && (
              <div className="text-sm text-gray-600">
                Active user: <span className="font-semibold">{currentUser.name || currentUser.id}</span>
                <span className="ml-2 font-mono text-gray-700">{currentUser.id}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCreateUser}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <Plus className="w-4 h-4" />
              New User
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 mb-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-gray-200">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Switch User</h3>
                <p className="text-sm text-gray-600">Select a stored local user ID to keep data separated.</p>
              </div>
              <Users className="w-5 h-5 text-gray-500" />
            </div>

            <div className="grid gap-3">
              {users.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => onSwitchUser(user.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border ${user.id === activeUserId ? 'border-blue-500 bg-blue-50 text-blue-900' : 'border-gray-200 bg-white text-gray-700'} hover:border-blue-500`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{user.name || user.id}</span>
                    <span className="text-xs font-mono text-gray-500">{user.id}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-lg border border-gray-200 bg-white">
            <div className="text-sm text-gray-600">
              Each user has their own conversation history and personalization data. Make sure to save the user ID so it can be reused.
            </div>
          </div>
        </div>

        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'health', label: 'Health', icon: Heart },
            { id: 'preferences', label: 'Preferences', icon: Settings },
            { id: 'privacy', label: 'Privacy', icon: Shield },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          {activeTab === 'profile' && (
            <ProfileTab profile={userProfile} onSave={saveUserProfile} activeUserId={activeUserId} />
          )}

          {activeTab === 'health' && (
            <HealthTab profile={healthProfile} onSave={saveHealthProfile} activeUserId={activeUserId} />
          )}

          {activeTab === 'preferences' && (
            <PreferencesTab preferences={preferences} onSave={savePreferences} activeUserId={activeUserId} />
          )}

          {activeTab === 'privacy' && (
            <PrivacyTab
              settings={privacySettings}
              onSave={savePrivacySettings}
              onExport={exportData}
              onDelete={deleteAllData}
              activeUserId={activeUserId}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileTab({ profile, onSave, activeUserId }: { profile: UserProfile | null; onSave: (profile: UserProfile) => void; activeUserId: string | null }) {
  const [formData, setFormData] = useState<{
    name: string;
    age: string;
    gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  }>({
    name: '',
    age: '',
    gender: 'prefer_not_to_say',
  });

  useEffect(() => {
    setFormData({
      name: profile?.name || '',
      age: profile?.age?.toString() || '',
      gender: profile?.gender || 'prefer_not_to_say',
    });
  }, [profile, activeUserId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId) return;

    const updatedProfile: UserProfile = {
      id: `user_profile_${activeUserId}`,
      user_id: activeUserId,
      name: formData.name || undefined,
      age: formData.age ? parseInt(formData.age) : undefined,
      gender: formData.gender,
      created_at: profile?.created_at || Date.now(),
      updated_at: Date.now(),
    };
    onSave(updatedProfile);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter your name (optional)"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Age</label>
        <input
          type="number"
          value={formData.age}
          onChange={(e) => setFormData({ ...formData, age: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter your age (optional)"
          min="1"
          max="120"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
        <select
          value={formData.gender}
          onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="prefer_not_to_say">Prefer not to say</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        Save Profile
      </button>
    </form>
  );
}

function HealthTab({ profile, onSave, activeUserId }: { profile: HealthProfile | null; onSave: (profile: HealthProfile) => void; activeUserId: string | null }) {
  const [formData, setFormData] = useState({
    conditions: '',
    allergies: '',
    medications: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelationship: '',
  });

  useEffect(() => {
    setFormData({
      conditions: profile?.conditions.join(', ') || '',
      allergies: profile?.allergies.join(', ') || '',
      medications: profile?.current_medications.join(', ') || '',
      emergencyName: profile?.emergency_contact?.name || '',
      emergencyPhone: profile?.emergency_contact?.phone || '',
      emergencyRelationship: profile?.emergency_contact?.relationship || '',
    });
  }, [profile, activeUserId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId) return;

    const updatedProfile: HealthProfile = {
      id: `health_profile_${activeUserId}`,
      user_id: activeUserId,
      conditions: formData.conditions.split(',').map(s => s.trim()).filter(Boolean),
      allergies: formData.allergies.split(',').map(s => s.trim()).filter(Boolean),
      current_medications: formData.medications.split(',').map(s => s.trim()).filter(Boolean),
      emergency_contact: formData.emergencyName ? {
        name: formData.emergencyName,
        phone: formData.emergencyPhone,
        relationship: formData.emergencyRelationship,
      } : undefined,
      updated_at: Date.now(),
    };
    onSave(updatedProfile);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
        <div className="flex">
          <Shield className="w-5 h-5 text-yellow-400 mr-2" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800">Privacy Notice</h3>
            <p className="text-sm text-yellow-700 mt-1">
              This health information is stored locally on your device and is never shared with external services.
            </p>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Medical Conditions
        </label>
        <input
          type="text"
          value={formData.conditions}
          onChange={(e) => setFormData({ ...formData, conditions: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., diabetes, hypertension (comma-separated)"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Allergies</label>
        <input
          type="text"
          value={formData.allergies}
          onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., penicillin, nuts (comma-separated)"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Current Medications
        </label>
        <input
          type="text"
          value={formData.medications}
          onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., aspirin, metformin (comma-separated)"
        />
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Emergency Contact</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
            <input
              type="text"
              value={formData.emergencyName}
              onChange={(e) => setFormData({ ...formData, emergencyName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
            <input
              type="tel"
              value={formData.emergencyPhone}
              onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Relationship</label>
          <input
            type="text"
            value={formData.emergencyRelationship}
            onChange={(e) => setFormData({ ...formData, emergencyRelationship: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g., spouse, parent, sibling"
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        Save Health Profile
      </button>
    </form>
  );
}

function PreferencesTab({ preferences, onSave, activeUserId }: { preferences: UserPreferences | null; onSave: (prefs: UserPreferences) => void; activeUserId: string | null }) {
  const [formData, setFormData] = useState<{
    communication_style: 'formal' | 'casual' | 'concise' | 'detailed';
    notifications_enabled: boolean;
    theme: 'light' | 'dark' | 'auto';
    language: string;
  }>({
    communication_style: 'casual',
    notifications_enabled: true,
    theme: 'light',
    language: 'en',
  });

  useEffect(() => {
    setFormData({
      communication_style: preferences?.communication_style || 'casual',
      notifications_enabled: preferences?.notifications_enabled ?? true,
      theme: preferences?.theme || 'light',
      language: preferences?.language || 'en',
    });
  }, [preferences, activeUserId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId) return;

    const updatedPrefs: UserPreferences = {
      id: `user_preferences_${activeUserId}`,
      user_id: activeUserId,
      communication_style: formData.communication_style,
      notifications_enabled: formData.notifications_enabled,
      theme: formData.theme,
      language: formData.language,
      updated_at: Date.now(),
    };
    onSave(updatedPrefs);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Communication Style
        </label>
        <select
          value={formData.communication_style}
          onChange={(e) => setFormData({ ...formData, communication_style: e.target.value as any })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="formal">Formal</option>
          <option value="casual">Casual</option>
          <option value="concise">Concise</option>
          <option value="detailed">Detailed</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Theme</label>
        <select
          value={formData.theme}
          onChange={(e) => setFormData({ ...formData, theme: e.target.value as any })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="auto">Auto (System)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
        <select
          value={formData.language}
          onChange={(e) => setFormData({ ...formData, language: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="en">English</option>
          <option value="es">Spanish</option>
          <option value="fr">French</option>
          <option value="de">German</option>
        </select>
      </div>

      <div className="flex items-center">
        <input
          type="checkbox"
          id="notifications"
          checked={formData.notifications_enabled}
          onChange={(e) => setFormData({ ...formData, notifications_enabled: e.target.checked })}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label htmlFor="notifications" className="ml-2 text-sm text-gray-700">
          Enable notifications for health reminders
        </label>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        Save Preferences
      </button>
    </form>
  );
}

function PrivacyTab({
  settings,
  onSave,
  onExport,
  onDelete,
  activeUserId,
}: {
  settings: PrivacySettings | null;
  onSave: (settings: PrivacySettings) => void;
  onExport: () => void;
  onDelete: () => void;
  activeUserId: string | null;
}) {
  const [formData, setFormData] = useState({
    data_collection_consent: false,
    analytics_enabled: false,
    data_retention_days: 365,
    export_data_allowed: true,
  });

  useEffect(() => {
    setFormData({
      data_collection_consent: settings?.data_collection_consent ?? false,
      analytics_enabled: settings?.analytics_enabled ?? false,
      data_retention_days: settings?.data_retention_days || 365,
      export_data_allowed: settings?.export_data_allowed ?? true,
    });
  }, [settings, activeUserId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId) return;

    const updatedSettings: PrivacySettings = {
      id: `privacy_settings_${activeUserId}`,
      user_id: activeUserId,
      data_collection_consent: formData.data_collection_consent,
      analytics_enabled: formData.analytics_enabled,
      data_retention_days: formData.data_retention_days,
      export_data_allowed: formData.export_data_allowed,
      updated_at: Date.now(),
    };
    onSave(updatedSettings);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Data Retention (days)
          </label>
          <input
            type="number"
            value={formData.data_retention_days}
            onChange={(e) => setFormData({ ...formData, data_retention_days: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            min="30"
            max="3650"
          />
          <p className="text-sm text-gray-500 mt-1">
            How long to keep your conversation history (30-3650 days)
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="data_consent"
              checked={formData.data_collection_consent}
              onChange={(e) => setFormData({ ...formData, data_collection_consent: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="data_consent" className="ml-2 text-sm text-gray-700">
              I consent to local data collection for personalized health advice
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="analytics"
              checked={formData.analytics_enabled}
              onChange={(e) => setFormData({ ...formData, analytics_enabled: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="analytics" className="ml-2 text-sm text-gray-700">
              Enable anonymous usage analytics (helps improve the app)
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="export_allowed"
              checked={formData.export_data_allowed}
              onChange={(e) => setFormData({ ...formData, export_data_allowed: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="export_allowed" className="ml-2 text-sm text-gray-700">
              Allow data export functionality
            </label>
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Save Privacy Settings
        </button>
      </form>

      <div className="border-t pt-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Data Management</h3>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onExport}
            className="flex items-center space-x-2 w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <Download className="w-4 h-4" />
            <span>Export All Data</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="flex items-center space-x-2 w-full px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All Data</span>
          </button>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          Your data is stored locally on your device and is never transmitted to external servers.
        </p>
      </div>
    </div>
  );
}
