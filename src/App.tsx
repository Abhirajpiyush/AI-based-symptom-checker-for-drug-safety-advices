import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { DatasetSettings } from './components/DatasetSettings';
import { UserProfileManager } from './components/UserProfileManager';
import { queryOllama } from './utils/ollamaService';
import { databaseService, AppUser, Conversation, Message as DBMessage, UserProfile, HealthProfile, UserPreferences } from './utils/databaseService';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [currentDataset, setCurrentDataset] = useState('fda');
  const [activeView, setActiveView] = useState<'chat' | 'profile'>('chat');
  const [activeChat, setActiveChat] = useState<string>('');
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [healthProfile, setHealthProfile] = useState<HealthProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [dbInitialized, setDbInitialized] = useState(false);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    initializeDatabase();
  }, []);

  useEffect(() => {
    if (dbInitialized) {
      loadAppData();
    }
  }, [dbInitialized]);

  useEffect(() => {
    if (activeChat) {
      loadMessages(activeChat);
    }
  }, [activeChat]);

  const initializeDatabase = async () => {
    try {
      console.log('Initializing file-based database...');
      await databaseService.init();
      
      if (databaseService.isInitialized()) {
        console.log('File-based database initialized successfully');
        setDbInitialized(true);
        setDbError(null);
      } else {
        console.log('Database not yet initialized - waiting for user to select directory');
      }
    } catch (error) {
      console.error('Error initializing database:', error);
      setDbError('Failed to initialize database');
    }
  };

  const handleSelectDirectory = async () => {
    setDbLoading(true);
    setDbError(null);
    try {
      console.log('User selecting data directory...');
      await databaseService.selectAndInitDirectory();
      console.log('Directory selected and database initialized');
      setDbInitialized(true);
    } catch (error) {
      console.error('Error selecting directory:', error);
      setDbError('Failed to select directory. Please try again.');
    } finally {
      setDbLoading(false);
    }
  };

  const loadAppData = async () => {
    try {
      const storedUsers = await databaseService.getAppUsers();
      console.log('Stored users:', storedUsers);
      let currentUser = storedUsers[0] || null;

      if (!currentUser) {
        currentUser = {
          id: `user-${Date.now()}`,
          name: 'User 1',
          created_at: Date.now(),
          updated_at: Date.now(),
        };
        await databaseService.saveAppUser(currentUser);
      }

      setUsers(storedUsers.length > 0 ? storedUsers : [currentUser]);
      setActiveUserId(currentUser.id);

      await loadUserData(currentUser.id);

      console.log('Loading conversations for user:', currentUser.id);
      const convs = await databaseService.getConversations(currentUser.id);
      console.log('Loaded conversations:', convs);
      setConversations(convs);

      if (convs.length > 0) {
        setActiveChat(convs[0].id);
      } else {
        await createNewConversation(currentUser.id);
      }
    } catch (error: any) {
      console.error('Error loading app data:', error);
      // If it's a permission error, reset the database and show setup screen
      if (error?.name === 'NotAllowedError') {
        setDbError('Permission lost. Please select your data folder again.');
        setDbInitialized(false);
      }
    }
  };

  const loadUserData = async (userId: string) => {
    const [profile, health, prefs] = await Promise.all([
      databaseService.getUserProfile(userId),
      databaseService.getHealthProfile(userId),
      databaseService.getUserPreferences(userId),
    ]);

    setUserProfile(profile);
    setHealthProfile(health);
    setPreferences(prefs);
  };

  const createNewUser = async () => {
    const newUser: AppUser = {
      id: `user-${Date.now()}`,
      name: `User ${users.length + 1}`,
      created_at: Date.now(),
      updated_at: Date.now(),
    };
    await databaseService.saveAppUser(newUser);
    const updatedUsers = await databaseService.getAppUsers();
    setUsers(updatedUsers);
    setActiveUserId(newUser.id);
    setActiveView('profile');
    await loadUserData(newUser.id);
    setActiveChat('');
    await createNewConversation(newUser.id);
  };

  const createNewConversation = async (userId: string) => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      user_id: userId,
      title: `Consultation ${new Date().toLocaleDateString()}`,
      created_at: Date.now(),
      updated_at: Date.now(),
    };

    await databaseService.saveConversation(newConversation);
    setConversations(prev => [newConversation, ...prev]);
    setActiveChat(newConversation.id);

    const welcomeMessage: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: 'Hello! I\'m your AI health advisor. I can help you understand symptoms and provide personalized health recommendations. Please describe your symptoms, and I\'ll provide guidance.\n\n⚠️ Medical Disclaimer: This tool provides general information only and is not a substitute for professional medical advice. Always consult a healthcare provider before starting or stopping any medication.',
    };

    setMessages([welcomeMessage]);
    await saveMessageToDB(welcomeMessage, newConversation.id, userId);
  };

  const loadMessages = async (conversationId: string) => {
    try {
      console.log('Loading messages for conversation:', conversationId);
      const dbMessages = await databaseService.getMessages(conversationId);
      console.log('Loaded messages from DB:', dbMessages);
      const uiMessages: Message[] = dbMessages.map(dbMsg => ({
        id: dbMsg.id,
        role: dbMsg.role,
        content: dbMsg.content,
      }));
      setMessages(uiMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const saveMessageToDB = async (message: Message, conversationId: string, userId: string) => {
    const dbMessage: DBMessage = {
      id: message.id,
      user_id: userId,
      conversation_id: conversationId,
      role: message.role,
      content: message.content,
      timestamp: Number(message.id),
    };

    console.log('Saving message to DB:', dbMessage);
    await databaseService.saveMessage(dbMessage);
    console.log('Message saved successfully');

    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
      const updatedConversation = { ...conversation, updated_at: Date.now() };
      await databaseService.saveConversation(updatedConversation);
      setConversations(prev => prev.map(c => c.id === conversationId ? updatedConversation : c));
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!activeChat) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      if (!activeUserId) throw new Error('No active user selected');

      // Save user message to database
      await saveMessageToDB(userMessage, activeChat, activeUserId);

      // Try to extract and update profile with health information
      await suggestProfileUpdate(message);

      await updateBasicProfile(message);

      // Create personalized prompt
      const prompt = buildPersonalizedPrompt(message);

      const llmResponse = await queryOllama(prompt);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: llmResponse,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      if (activeUserId) {
        await saveMessageToDB(assistantMessage, activeChat, activeUserId);
      }
    } catch (error) {
      console.error('Error processing message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error while processing your request. Please make sure Ollama is running locally and try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
      if (activeUserId) {
        await saveMessageToDB(errorMessage, activeChat, activeUserId);
      }
    } finally {
      setLoading(false);
    }
  };

  const buildPersonalizedPrompt = (userMessage: string): string => {
    let prompt = `You are a helpful AI health advisor. `;

    if (userProfile?.name) {
      prompt += `You are speaking with ${userProfile.name}. `;
    }

    if (healthProfile) {
      prompt += `\n\nUser's health profile:
- Age: ${userProfile?.age || 'Not specified'}
- Gender: ${userProfile?.gender || 'Not specified'}
- Medical conditions: ${healthProfile.conditions.length > 0 ? healthProfile.conditions.join(', ') : 'None specified'}
- Allergies: ${healthProfile.allergies.length > 0 ? healthProfile.allergies.join(', ') : 'None specified'}
- Current medications: ${healthProfile.current_medications.length > 0 ? healthProfile.current_medications.join(', ') : 'None specified'}`;

      if (healthProfile.emergency_contact) {
        prompt += `\n- Emergency contact: ${healthProfile.emergency_contact.name} (${healthProfile.emergency_contact.relationship})`;
      }
    }

    if (preferences?.communication_style) {
      prompt += `\n\nCommunication style: ${preferences.communication_style}`;
    }

    // Include recent conversation history for context
    if (messages.length > 1) { // More than just the welcome message
      prompt += `\n\nRecent conversation history:`;
      // Include last 10 messages for context (excluding the current message)
      const recentMessages = messages.slice(-10, -1); // Get messages before the current one
      recentMessages.forEach(msg => {
        const role = msg.role === 'user' ? 'User' : 'Assistant';
        prompt += `\n${role}: ${msg.content}`;
      });
    }

    prompt += `\n\nCurrent user query: "${userMessage}"

Please provide helpful, accurate health advice. Consider the user's medical history, current medications, and information shared in the conversation when making recommendations. Always emphasize that this is not medical advice and they should consult a healthcare professional.

Format your response clearly and include appropriate safety warnings.`;

    return prompt;
  };

  const extractHealthInfoFromMessage = (message: string): { conditions: string[], allergies: string[], medications: string[] } => {
    const lowerMessage = message.toLowerCase();
    const extracted = {
      conditions: [] as string[],
      allergies: [] as string[],
      medications: [] as string[]
    };
    

    // Common conditions to look for (expanded list)
    const conditions = [
      'diabetes', 'type 1 diabetes', 'type 2 diabetes', 'gestational diabetes',
      'hypertension', 'high blood pressure', 'low blood pressure', 'hypotension',
      'asthma', 'chronic asthma', 'arthritis', 'rheumatoid arthritis', 'osteoarthritis',
      'depression', 'anxiety', 'anxiety disorder', 'panic attacks', 'migraine', 'chronic migraine',
      'headache', 'chronic headache', 'back pain', 'chronic back pain', 'neck pain',
      'cancer', 'breast cancer', 'lung cancer', 'prostate cancer', 'colon cancer',
      'heart disease', 'coronary artery disease', 'heart attack', 'myocardial infarction',
      'stroke', 'mini stroke', 'tia', 'kidney disease', 'chronic kidney disease',
      'liver disease', 'hepatitis', 'cirrhosis', 'thyroid', 'hypothyroidism', 'hyperthyroidism',
      'pcos', 'polycystic ovary syndrome', 'endometriosis', 'fibromyalgia',
      'multiple sclerosis', 'ms', 'parkinson', 'parkinson\'s disease', 'alzheimer',
      'alzheimer\'s disease', 'dementia', 'epilepsy', 'seizures', 'crohn\'s disease',
      'ulcerative colitis', 'ibs', 'irritable bowel syndrome', 'gerd', 'acid reflux',
      'osteoporosis', 'glaucoma', 'macular degeneration', 'copd', 'emphysema'
    ];

    // Common allergies (expanded list)
    const allergies = [
      'penicillin', 'amoxicillin', 'ampicillin', 'sulfa', 'sulfonamides', 'bactrim',
      'aspirin', 'ibuprofen', 'advil', 'motrin', 'naproxen', 'aleve', 'codeine',
      'morphine', 'oxycodone', 'hydrocodone', 'latex', 'peanuts', 'tree nuts',
      'almonds', 'walnuts', 'cashews', 'pistachios', 'shellfish', 'shrimp', 'lobster',
      'crab', 'eggs', 'milk', 'dairy', 'wheat', 'gluten', 'soy', 'fish', 'salmon',
      'tuna', 'dust mites', 'pollen', 'cats', 'dogs', 'bees', 'wasps', 'stings',
      'nickel', 'jewelry allergy', 'perfume', 'cosmetics'
    ];

    // Common medications (expanded list)
    const medications = [
      'metformin', 'glucophage', 'insulin', 'lantus', 'levemir', 'novolog',
      'lisinopril', 'prinivil', 'zestril', 'amlodipine', 'norvasc', 'atorvastatin',
      'lipitor', 'simvastatin', 'zocor', 'omeprazole', 'prilosec', 'pantoprazole',
      'protonix', 'levothyroxine', 'synthroid', 'sertraline', 'zoloft', 'escitalopram',
      'lexapro', 'citalopram', 'celexa', 'tramadol', 'ultram', 'gabapentin', 'neurontin',
      'prednisone', 'deltasone', 'warfarin', 'coumadin', 'aspirin', 'baby aspirin',
      'clopidogrel', 'plavix', 'losartan', 'cozaar', 'valsartan', 'diovan',
      'metoprolol', 'lopressor', 'toprol', 'furosemide', 'lasix', 'hydrochlorothiazide',
      'hctz', 'albuterol', 'ventolin', 'fluticasone', 'flonase', 'montelukast', 'singulair'
    ];

    // Check for conditions with improved detection
    conditions.forEach(condition => {
      if (lowerMessage.includes(condition) &&
          (lowerMessage.includes('have') || lowerMessage.includes('suffer') ||
           lowerMessage.includes('diagnosed') || lowerMessage.includes('condition') ||
           lowerMessage.includes('suffering') || lowerMessage.includes('been told') ||
           lowerMessage.includes('doctor said'))) {
        // Capitalize first letter of each word for proper formatting
        const formattedCondition = condition.split(' ').map(word =>
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
        if (!extracted.conditions.includes(formattedCondition)) {
          extracted.conditions.push(formattedCondition);
        }
      }
    });

    // Check for allergies with improved detection
    allergies.forEach(allergy => {
      if (lowerMessage.includes(allergy) &&
          (lowerMessage.includes('allergic') || lowerMessage.includes('allergy') ||
           lowerMessage.includes('reaction') || lowerMessage.includes('can\'t take') ||
           lowerMessage.includes('sensitive'))) {
        const formattedAllergy = allergy.split(' ').map(word =>
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
        if (!extracted.allergies.includes(formattedAllergy)) {
          extracted.allergies.push(formattedAllergy);
        }
      }
    });

    // Check for medications with improved detection
    medications.forEach(medication => {
      if (lowerMessage.includes(medication) &&
          (lowerMessage.includes('take') || lowerMessage.includes('taking') ||
           lowerMessage.includes('prescribed') || lowerMessage.includes('medication') ||
           lowerMessage.includes('on ') || lowerMessage.includes('using'))) {
        const formattedMedication = medication.split(' ').map(word =>
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
        if (!extracted.medications.includes(formattedMedication)) {
          extracted.medications.push(formattedMedication);
        }
      }
    });

    return extracted;
  };
  const extractBasicInfo = (message: string) => {
  let name: string | undefined;
  let age: number | undefined;

  // Name detection
  const nameMatch = message.match(/my name is (\w+)/i);
  if (nameMatch) {
    name = nameMatch[1];
  }

  // Age detection
  const ageMatch = message.match(/i am (\d{1,3}) (years old)?/i);
  if (ageMatch) {
    age = parseInt(ageMatch[1]);
  }

  return { name, age };
  };
  const updateBasicProfile = async (message: string) => {
  if (!activeUserId) return;

  const extracted = extractBasicInfo(message);

  if (!extracted.name && !extracted.age) return;

  let currentProfile = userProfile;

  if (!currentProfile) {
    currentProfile = {
      id: `profile-${Date.now()}`,
      user_id: activeUserId,
      created_at: Date.now(),
      updated_at: Date.now()
    };
  }

  const updatedProfile = {
    ...currentProfile,
    name: extracted.name || currentProfile.name,
    age: extracted.age || currentProfile.age,
    updated_at: Date.now()
  };

  console.log("Updating BASIC profile:", updatedProfile);

  await databaseService.saveUserProfile(updatedProfile);
  setUserProfile(updatedProfile);
  };

  const suggestProfileUpdate = async (userMessage: string) => {
  if (!activeUserId) return;

  // STEP 1: Ensure profile exists
  let currentProfile = healthProfile;

  if (!currentProfile) {
    currentProfile = {
      id: `health-${Date.now()}`,
      user_id: activeUserId,
      conditions: [],
      allergies: [],
      current_medications: [],
      updated_at: Date.now()
    };
  }
console.log("Incoming message:", userMessage);
  // STEP 2: Extract info
  const extracted = extractHealthInfoFromMessage(userMessage);

  const newConditions = extracted.conditions.filter(c => !currentProfile!.conditions.includes(c));
  const newAllergies = extracted.allergies.filter(a => !currentProfile!.allergies.includes(a));
  const newMedications = extracted.medications.filter(m => !currentProfile!.current_medications.includes(m));
console.log("Extracted data:", extracted);
  // STEP 3: Save ONLY if something new found
  if (newConditions.length || newAllergies.length || newMedications.length) {
    const updatedHealthProfile = {
      ...currentProfile,
      conditions: [...currentProfile.conditions, ...newConditions],
      allergies: [...currentProfile.allergies, ...newAllergies],
      current_medications: [...currentProfile.current_medications, ...newMedications],
      updated_at: Date.now()
    };

    console.log("Updating health profile:", updatedHealthProfile);

    await databaseService.saveHealthProfile(updatedHealthProfile);
    setHealthProfile(updatedHealthProfile);
  }
};

  const handleDatasetChange = (provider: string) => {
    setCurrentDataset(provider);
    console.log(`Dataset changed to: ${provider}`);
  };

  const handleChatSelect = (chatId: string) => {
    setActiveChat(chatId);
    setActiveView('chat');
  };

  const handleNewChat = async () => {
    if (!activeUserId) return;
    await createNewConversation(activeUserId);
    setActiveView('chat');
  };

  const handleProfileUpdate = async () => {
    if (!activeUserId) return;
    await loadUserData(activeUserId);
  };

  const handleSwitchUser = async (userId: string) => {
    setActiveUserId(userId);
    await loadUserData(userId);
    const convs = await databaseService.getConversations(userId);
    setConversations(convs);
    setActiveChat(convs[0]?.id || '');
    setMessages([]);
    setActiveView('chat');
  };

  const sidebarChats = conversations.map(conv => ({
    id: conv.id,
    title: conv.title,
  }));

  // Show setup screen if database not initialized
  if (!dbInitialized) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Health Advisor</h1>
          <p className="text-gray-600 mb-6">Select a folder to store your health data</p>
          
          {dbError && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {dbError}
            </div>
          )}
          
          <button
            onClick={handleSelectDirectory}
            disabled={dbLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition mb-4"
          >
            {dbLoading ? 'Selecting...' : 'Select Data Folder'}
          </button>
          
          <p className="text-sm text-gray-500 mt-4">
            Your health information will be saved as JSON files in the folder you select. This data persists across sessions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white">
      <Sidebar
        chats={sidebarChats}
        activeChat={activeChat}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
        onNewUser={createNewUser}
        onProfileClick={() => setActiveView('profile')}
        activeView={activeView}
      />

      <div className="flex-1 flex flex-col min-h-0">
        {activeUserId && (
          <div className="px-4 py-2 bg-slate-50 border-b border-gray-200 text-sm text-gray-700">
            Active User ID: <span className="font-mono text-gray-900">{activeUserId}</span>
          </div>
        )}
        {activeView === 'chat' ? (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                />
              ))}

              {loading && (
                <ChatMessage
                  role="assistant"
                  content="Thinking about your health concerns..."
                />
              )}
            </div>

            <ChatInput onSend={handleSendMessage} disabled={loading} />
          </>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UserProfileManager
              activeUserId={activeUserId}
              users={users}
              onSwitchUser={handleSwitchUser}
              onCreateUser={createNewUser}
              onProfileUpdate={handleProfileUpdate}
            />
          </div>
        )}
      </div>

      <DatasetSettings
        onDatasetChange={handleDatasetChange}
        currentDataset={currentDataset}
      />
    </div>
  );
}
