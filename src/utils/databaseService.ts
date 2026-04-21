// Database service for file-based storage using File System Access API
export interface AppUser {
  id: string;
  name?: string;
  created_at: number;
  updated_at: number;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: number;
  updated_at: number;
}

export interface Message {
  id: string;
  user_id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface UserProfile {
  id: string;
  user_id: string;
  name?: string;
  age?: number;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  created_at: number;
  updated_at: number;
}

export interface HealthProfile {
  id: string;
  user_id: string;
  conditions: string[];
  allergies: string[];
  current_medications: string[];
  emergency_contact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  updated_at: number;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  communication_style: 'formal' | 'casual' | 'concise' | 'detailed';
  notifications_enabled: boolean;
  theme: 'light' | 'dark' | 'auto';
  language: string;
  updated_at: number;
}

export interface PrivacySettings {
  id: string;
  user_id: string;
  data_collection_consent: boolean;
  analytics_enabled: boolean;
  data_retention_days: number;
  export_data_allowed: boolean;
  updated_at: number;
}

class FileDatabaseService {
  private dataDir: FileSystemDirectoryHandle | null = null;
  private data: {
    users: AppUser[];
    conversations: Conversation[];
    messages: Message[];
    user_profiles: UserProfile[];
    health_profiles: HealthProfile[];
    user_preferences: UserPreferences[];
    privacy_settings: PrivacySettings[];
  } = {
    users: [],
    conversations: [],
    messages: [],
    user_profiles: [],
    health_profiles: [],
    user_preferences: [],
    privacy_settings: [],
  };

  async init(): Promise<void> {
    try {
      // Try to get stored directory handle from IndexedDB (for persistence across sessions)
      const storedHandle = await this.getStoredDirectoryHandle();
      if (storedHandle) {
        this.dataDir = storedHandle;
        await this.loadAllData();
      }
      // If no stored handle, data will be empty and we'll wait for user to select directory
    } catch (error) {
      console.error('Failed to initialize file database:', error);
      // Don't throw - let app continue with empty state
    }
  }

  isInitialized(): boolean {
    return this.dataDir !== null;
  }

  async selectAndInitDirectory(): Promise<void> {
    try {
      // This must be called from a user gesture (click)
      this.dataDir = await this.selectDataDirectory();
      if (this.dataDir) {
        await this.storeDirectoryHandle(this.dataDir);
        await this.loadAllData();
      } else {
        throw new Error('No data directory selected');
      }
    } catch (error) {
      console.error('Failed to select directory:', error);
      throw error;
    }
  }

  private async selectDataDirectory(): Promise<FileSystemDirectoryHandle> {
    if (!('showDirectoryPicker' in window)) {
      throw new Error('File System Access API not supported in this browser');
    }

    try {
      const dirHandle = await (window as any).showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'documents'
      });
      return dirHandle;
    } catch (error) {
      if ((error as any).name === 'AbortError') {
        throw new Error('Directory selection cancelled');
      }
      throw error;
    }
  }

  private async getStoredDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    try {
      const db = await this.openIndexedDB();
      const transaction = db.transaction(['meta'], 'readonly');
      const store = transaction.objectStore('meta');
      const request = store.get('dataDirHandle');

      return new Promise((resolve) => {
        request.onsuccess = () => {
          resolve(request.result || null);
        };
        request.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  private async storeDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
    const db = await this.openIndexedDB();
    const transaction = db.transaction(['meta'], 'readwrite');
    const store = transaction.objectStore('meta');
    await this.promisifyRequest(store.put(handle, 'dataDirHandle'));
  }

  private async openIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('HealthAdvisorMeta', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      };
    });
  }

  private async loadAllData(): Promise<void> {
    if (!this.dataDir) return;

    const dataTypes = ['users', 'conversations', 'messages', 'user_profiles', 'health_profiles', 'user_preferences', 'privacy_settings'] as const;

    for (const type of dataTypes) {
      try {
        const fileHandle = await this.dataDir.getFileHandle(`${type}.json`, { create: false });
        const file = await fileHandle.getFile();
        const content = await file.text();
        this.data[type] = JSON.parse(content);
      } catch (error: any) {
        // If permission was denied, log it - user will need to re-select directory
        if (error?.name === 'NotAllowedError') {
          console.error(`Permission lost accessing ${type}.json - user will need to re-select directory`);
            throw error; // Re-throw so app knows to show setup screen
        }
        // File doesn't exist, initialize empty array
        this.data[type] = [];
      }
    }
  }

  private async saveDataToFile(type: keyof typeof this.data): Promise<void> {
    if (!this.dataDir) return;

    try {
      const fileHandle = await this.dataDir.getFileHandle(`${type}.json`, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(this.data[type], null, 2));
      await writable.close();
    } catch (error: any) {
      // If permission was denied, log it - user will need to re-select directory
      if (error?.name === 'NotAllowedError') {
        console.error(`Permission lost saving ${type}.json - user will need to re-select directory`);
        throw error; // Re-throw so caller knows permissions were lost
      }
      throw error;
    }
  }
  private promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Users
  async saveAppUser(user: AppUser): Promise<void> {
    const existingIndex = this.data.users.findIndex(u => u.id === user.id);
    if (existingIndex >= 0) {
      this.data.users[existingIndex] = user;
    } else {
      this.data.users.push(user);
    }
    await this.saveDataToFile('users');
  }

  async getAppUsers(): Promise<AppUser[]> {
    return [...this.data.users];
  }

  // Conversations
  async saveConversation(conversation: Conversation): Promise<void> {
    const existingIndex = this.data.conversations.findIndex(c => c.id === conversation.id);
    if (existingIndex >= 0) {
      this.data.conversations[existingIndex] = conversation;
    } else {
      this.data.conversations.push(conversation);
    }
    await this.saveDataToFile('conversations');
  }

  async getConversations(userId?: string): Promise<Conversation[]> {
    let conversations = [...this.data.conversations];
    if (userId) {
      conversations = conversations.filter(c => c.user_id === userId);
    }
    return conversations.sort((a, b) => b.updated_at - a.updated_at);
  }

  async deleteConversation(id: string): Promise<void> {
    this.data.conversations = this.data.conversations.filter(c => c.id !== id);
    this.data.messages = this.data.messages.filter(m => m.conversation_id !== id);
    await this.saveDataToFile('conversations');
    await this.saveDataToFile('messages');
  }

  // Messages
  async saveMessage(message: Message): Promise<void> {
    const existingIndex = this.data.messages.findIndex(m => m.id === message.id);
    if (existingIndex >= 0) {
      this.data.messages[existingIndex] = message;
    } else {
      this.data.messages.push(message);
    }
    await this.saveDataToFile('messages');
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    return this.data.messages
      .filter(m => m.conversation_id === conversationId)
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  // User profiles
  async saveUserProfile(profile: UserProfile): Promise<void> {
    const existingIndex = this.data.user_profiles.findIndex(p => p.id === profile.id);
    if (existingIndex >= 0) {
      this.data.user_profiles[existingIndex] = profile;
    } else {
      this.data.user_profiles.push(profile);
    }
    await this.saveDataToFile('user_profiles');
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    return this.data.user_profiles.find(p => p.user_id === userId) || null;
  }

  // Health profiles
  async saveHealthProfile(profile: HealthProfile): Promise<void> {
    const existingIndex = this.data.health_profiles.findIndex(p => p.id === profile.id);
    if (existingIndex >= 0) {
      this.data.health_profiles[existingIndex] = profile;
    } else {
      this.data.health_profiles.push(profile);
    }
    await this.saveDataToFile('health_profiles');
  }

  async getHealthProfile(userId: string): Promise<HealthProfile | null> {
    return this.data.health_profiles.find(p => p.user_id === userId) || null;
  }

  // User preferences
  async saveUserPreferences(prefs: UserPreferences): Promise<void> {
    const existingIndex = this.data.user_preferences.findIndex(p => p.id === prefs.id);
    if (existingIndex >= 0) {
      this.data.user_preferences[existingIndex] = prefs;
    } else {
      this.data.user_preferences.push(prefs);
    }
    await this.saveDataToFile('user_preferences');
  }

  async getUserPreferences(userId: string): Promise<UserPreferences | null> {
    return this.data.user_preferences.find(p => p.user_id === userId) || null;
  }

  // Privacy settings
  async savePrivacySettings(settings: PrivacySettings): Promise<void> {
    const existingIndex = this.data.privacy_settings.findIndex(s => s.id === settings.id);
    if (existingIndex >= 0) {
      this.data.privacy_settings[existingIndex] = settings;
    } else {
      this.data.privacy_settings.push(settings);
    }
    await this.saveDataToFile('privacy_settings');
  }

  async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    return this.data.privacy_settings.find(s => s.user_id === userId) || null;
  }

  // Data export
  async exportAllData(userId?: string): Promise<string> {
    const [users, conversations, userProfile, healthProfile, preferences, privacySettings] = await Promise.all([
      this.getAppUsers(),
      this.getConversations(userId),
      userId ? this.getUserProfile(userId) : Promise.resolve(null),
      userId ? this.getHealthProfile(userId) : Promise.resolve(null),
      userId ? this.getUserPreferences(userId) : Promise.resolve(null),
      userId ? this.getPrivacySettings(userId) : Promise.resolve(null),
    ]);

    const messages: Message[] = [];
    for (const conversation of conversations) {
      const conversationMessages = await this.getMessages(conversation.id);
      messages.push(...conversationMessages);
    }

    const exportData = {
      exportDate: new Date().toISOString(),
      users,
      conversations,
      messages,
      userProfile,
      healthProfile,
      preferences,
      privacySettings,
    };

    return JSON.stringify(exportData, null, 2);
  }

  // Data deletion
  async deleteAllData(): Promise<void> {
    this.data = {
      users: [],
      conversations: [],
      messages: [],
      user_profiles: [],
      health_profiles: [],
      user_preferences: [],
      privacy_settings: [],
    };

    // Save empty data to files
    const dataTypes = ['users', 'conversations', 'messages', 'user_profiles', 'health_profiles', 'user_preferences', 'privacy_settings'] as const;
    for (const type of dataTypes) {
      await this.saveDataToFile(type);
    }
  }
}

export const databaseService = new FileDatabaseService();