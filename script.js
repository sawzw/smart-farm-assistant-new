// Smart Farm Assistant - Main JavaScript
// TODO areas are marked for student completion

// ===== Global State Management =====
const appState = {
    user: {
        name: '',
        location: '',
        experience: '',
        gardenType: ''
    },
    chatHistory: [],
    currentSeason: '',
    preferences: {}
};

// ===== DOM Elements =====
const welcomeScreen = document.getElementById('welcomeScreen');
const chatInterface = document.getElementById('chatInterface');
const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const startBtn = document.getElementById('startBtn');
const menuBtn = document.getElementById('menuBtn');
const sideMenu = document.getElementById('sideMenu');
const closeMenuBtn = document.getElementById('closeMenuBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const toast = document.getElementById('toast');

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadUserPreferences();
});

function initializeApp() {
    // Set current season
    const month = new Date().getMonth();
    appState.currentSeason = seasonalInfo[month].season;
    document.getElementById('currentSeason').textContent = seasonalInfo[month].advice;
}

// ===== Event Listeners =====
function setupEventListeners() {
    // Start button
    startBtn.addEventListener('click', handleStart);

    // Send message
    sendBtn.addEventListener('click', handleSendMessage);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSendMessage();
    });

    // Menu controls
    menuBtn.addEventListener('click', () => sideMenu.classList.add('active'));
    closeMenuBtn.addEventListener('click', () => sideMenu.classList.remove('active'));

    // Topic buttons
    document.querySelectorAll('.topic-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const topic = btn.dataset.topic;
            handleTopicClick(topic);
        });
    });

    // Quick action buttons
    document.querySelectorAll('.quick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const question = btn.dataset.question;
            userInput.value = question;
            handleSendMessage();
        });
    });

    // Clear chat
    document.getElementById('clearChatBtn').addEventListener('click', clearChat);

    // Settings
    document.getElementById('settingsBtn').addEventListener('click', showSettings);
}

// ===== User Onboarding =====
function handleStart() {
    // Get user input
    const name = document.getElementById('userName').value.trim();
    const location = document.getElementById('userLocation').value.trim();
    const experience = document.getElementById('experienceLevel').value;
    const gardenType = document.getElementById('gardenType').value;

    // Validate input
    if (!name || !location) {
        showToast('Please fill in your name and location!');
        return;
    }

    // Save user data
    appState.user = { name, location, experience, gardenType };

    // Save user preferences to localStorage so they persist between sessions
    localStorage.setItem('userPreferences', JSON.stringify(appState.user));

    // Update UI
    document.getElementById('userNameDisplay').textContent = name;
    document.getElementById('locationDisplay').textContent = location;

    // Switch screens
    welcomeScreen.classList.add('hidden');
    chatInterface.classList.remove('hidden');

    // Send welcome message
    setTimeout(() => {
        const welcomeMsg = `Hello ${name}! 🌱 I'm your Smart Farm Assistant. I can help you with gardening and farming questions. What would you like to know about growing plants in ${location}?`;
        addMessage('bot', welcomeMsg);
    }, 500);
}

function loadUserPreferences() {
    // Load user preferences from localStorage if they exist
    const savedUser = localStorage.getItem('userPreferences');
    if (savedUser) {
        try {
            const userData = JSON.parse(savedUser);
            appState.user = userData;
            
            // Update UI
            document.getElementById('userNameDisplay').textContent = userData.name;
            document.getElementById('locationDisplay').textContent = userData.location;
            
            // Skip welcome screen
            welcomeScreen.classList.add('hidden');
            chatInterface.classList.remove('hidden');
            
            // Send welcome back message
            sendMessage('bot', `Welcome back, ${userData.name}! How can I help you with your ${userData.gardenType} garden today?`);
            return true;
        } catch (e) {
            console.error('Error parsing saved user data:', e);
            localStorage.removeItem('userPreferences'); // Clear invalid data
        }
    }
    return false;

    /* Example implementation:
    const saved = localStorage.getItem('userPreferences');
    if (saved) {
        appState.user = JSON.parse(saved);
        // Update UI and show chat interface
        document.getElementById('userNameDisplay').textContent = appState.user.name;
        document.getElementById('locationDisplay').textContent = appState.user.location;
        welcomeScreen.classList.add('hidden');
        chatInterface.classList.remove('hidden');
    }
    */
}

// ===== Message Handling =====
function handleSendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    // Add user message
    addMessage('user', message);
    userInput.value = '';

    // Show loading
    showLoading(true);
    
    // Process the user's message and generate a response
    const response = generateResponse(message);
    
    // Simulate thinking time (0.5-1.5 seconds)
    const delay = 500 + Math.random() * 1000;
    
    setTimeout(() => {
        // Send the generated response
        addMessage('bot', response);
        showLoading(false);
    }, delay);
}

function generateResponse(userMessage) {
    // Enhanced keyword matching with context awareness
    const message = userMessage.toLowerCase().trim();
    
    // Check for specific plant information in the knowledge base first
    for (const category in farmingKnowledge) {
        const topic = farmingKnowledge[category];
        // Check if the message matches any response pattern
        for (const item of topic.responses || []) {
            if (item.pattern.test(message)) {
                return personalizeResponse(item.answer);
            }
        }
        // Also check the keywords for partial matches
        if (topic.keywords.some(keyword => 
            message.includes(keyword) && keyword.length > 3 // Only match keywords longer than 3 letters
        )) {
            return personalizeResponse(topic.general);
        }
    }
    
    // Extract context from the conversation history
    const lastUserMessages = appState.chatHistory
        .filter(msg => msg.sender === 'user')
        .slice(-3) // Consider last 3 user messages for context
        .map(msg => msg.text.toLowerCase());
    
    // Check for greeting patterns
    const greetingPatterns = [/^hello\b/i, /^hi\b/i, /^hey\b/i, /^greetings?\b/i];
    if (greetingPatterns.some(pattern => pattern.test(message))) {
        const time = new Date().getHours();
        const timeOfDay = time < 12 ? 'morning' : time < 18 ? 'afternoon' : 'evening';
        return `Good ${timeOfDay}${appState.user ? ' ' + appState.user.name : ''}! I'm your Smart Farm Assistant. How can I help with your ${appState.user?.gardenType || 'garden'} today?`;
    }
    
    // Check for thanks/acknowledgment
    if (/(thanks|thank you|appreciate|helpful)/i.test(message)) {
        return "You're welcome! Is there anything else you'd like to know about gardening?";
    }
    
    // Enhanced keyword matching with context
    const context = {
        isFollowUp: lastUserMessages.length > 0 && lastUserMessages.some(msg => 
            /(water|watering|irrigation)/i.test(msg) ||
            /(soil|dirt|compost)/i.test(msg) ||
            /(sun|sunlight|light|shade)/i.test(msg) ||
            /(pest|bug|insect|disease|mold|mildew|whitefly|aphid|slug|snail)/i.test(msg)
        ),
        userGardenType: appState.user?.gardenType || 'garden',
        userExperience: appState.user?.experience || 'beginner'
    };
    
    // Watering related queries
    if (/(water|irrigation|hydrate|dry|moisture)/i.test(message)) {
        const advice = {
            beginner: "A good rule of thumb is to water when the top inch of soil feels dry to the touch.",
            intermediate: "Consider using a moisture meter for more accurate readings. Most plants prefer deep, infrequent watering to encourage deep root growth.",
            advanced: "You might want to implement a drip irrigation system for water efficiency. Monitor soil moisture at different depths to optimize watering."
        };
        
        let response = "For watering your " + context.userGardenType + ":\n\n";
        response += advice[context.userExperience] || advice.beginner;
        
        if (context.userGardenType.includes('container')) {
            response += " Container gardens typically need more frequent watering than in-ground gardens, especially in hot weather.";
        } else if (context.userGardenType.includes('vegetable')) {
            response += " Most vegetables need about 1-1.5 inches of water per week, including rainfall.";
        }
        
        return response + "\n\nWould you like more specific advice about watering " + context.userGardenType + "?";
    }
    
    // Sunlight related queries
    if (/(sun|sunlight|light|shade|shadow|dark)/i.test(message)) {
        let response = "Most edible plants need at least 6 hours of direct sunlight daily. ";
        
        if (context.userGardenType.includes('indoor')) {
            response += "For indoor gardens, place plants near a south-facing window or use grow lights. ";
        } else if (context.userGardenType.includes('vegetable')) {
            response += "Vegetables like tomatoes and peppers need full sun (6+ hours), while leafy greens can tolerate partial shade. ";
        }
        
        return response + "Would you like more specific advice about light requirements for your plants?";
    }
    
    // Soil related queries
    if (/(soil|dirt|compost|fertiliz|nutrient)/i.test(message)) {
        let response = "Healthy soil is crucial for plant growth. ";
        
        if (context.userExperience === 'beginner') {
            response += "Start with a good quality potting mix for containers or amend garden soil with compost. ";
        } else {
            response += "Consider getting a soil test to understand your soil's pH and nutrient levels. ";
        }
        
        if (context.userGardenType.includes('vegetable')) {
            response += "Vegetable gardens benefit from rich, well-draining soil with plenty of organic matter. ";
        }
        
        return response + "Would you like to know more about soil amendments or testing?";
    }
    
    // Pest control queries
    if (/(pest|bug|insect|disease|mold|mildew|whitefly|aphid|slug|snail)/i.test(message)) {
        let response = "For pest control, I recommend starting with identification. ";
        
        if (message.includes('organic') || message.includes('natural')) {
            response += "Organic options include neem oil, insecticidal soap, and introducing beneficial insects. ";
        } else {
            response += "You can use physical barriers, companion planting, or organic treatments. ";
        }
        
        if (context.userGardenType) {
            response += `For ${context.userGardenType} gardens, common pests might include `;
            if (context.userGardenType.includes('vegetable')) {
                response += "aphids, caterpillars, and beetles. ";
            } else if (context.userGardenType.includes('indoor')) {
                response += "fungus gnats, spider mites, and mealybugs. ";
            } else {
                response += "various insects and diseases. ";
            }
        }
        return response + "Could you describe the pest or problem you're seeing?";
    }
    
    // If no specific topic matched, use fallback responses
    const fallbackResponses = [
        "I'm not sure I understand. Could you rephrase your question about gardening?",
        `I'm still learning about ${context.userGardenType} gardening. Could you tell me more about what you'd like to know?`,
        "I want to make sure I understand. Are you asking about plant care, pest control, or something else?",
        "Hmm, I'm not sure about that one. I can help with topics like watering, sunlight, soil, and pest control. Which would you like to know more about?",
        `Based on your ${context.userGardenType} garden, I can help with specific advice. Could you tell me what aspect you're interested in?`
    ];
    
    // If this is a follow-up question, try to maintain context
    const lastTopic = lastUserMessages.find(msg => 
        /(water|sun|soil|pest|plant|grow)/i.test(msg)
    );
    
    if (lastTopic) {
        return `I'm not sure I understand your question about ${lastTopic}. Could you rephrase it or ask about a different aspect of ${lastTopic}?`;
    }
    
    // Return a random fallback response
    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
}

function personalizeResponse(response) {
    if (!appState.user) return response;
    
    let personalizedResponse = response;
    const { experience, gardenType, location } = appState.user;
    
    // Add experience-based tips
    if (experience === 'beginner') {
        personalizedResponse += '\n\n💡 As a beginner, start with easy-to-grow plants and don\'t be afraid to make mistakes!';
    } else if (experience === 'intermediate') {
        personalizedResponse += '\n\n🔍 Since you have some experience, you might want to experiment with companion planting or new varieties.';
    } else if (experience === 'advanced') {
        personalizedResponse += '\n\n🌱 You probably already know this, but it never hurts to have a reminder!';
    }
    
    // Add garden-type specific tips
    if (gardenType) {
        if (gardenType.includes('container')) {
            personalizedResponse += '\n\n🏡 Since you\'re using containers, remember to water more frequently and refresh the soil annually.';
        } else if (gardenType.includes('indoor')) {
            personalizedResponse += '\n\n🌿 For indoor gardens, make sure your plants get enough light and proper air circulation.';
        } else if (gardenType.includes('vegetable')) {
            personalizedResponse += '\n\n🥕 Rotate your vegetable crops each year to prevent soil-borne diseases.';
        }
    }
    
    // Add location-based tips if available
    if (location) {
        personalizedResponse += `\n\n📍 Since you're in ${location}, you might want to check local planting guides for the best results.`;
    }
    
    return personalizedResponse;
}

function getFallbackResponse(message) {
    const fallbacks = [
        "I'm not sure about that specific question. Could you ask about vegetables, fruits, herbs, soil, watering, pests, seasons, or tools?",
        "That's interesting! I specialize in gardening and farming. Try asking about planting, soil care, or pest control.",
        "I'd love to help, but I need more details. What aspect of gardening or farming are you curious about?",
        `Great question! While I focus on gardening topics, I'd be happy to help with questions about growing crops in ${appState.user.location}.`
    ];

    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

function handleTopicClick(topic) {
    sideMenu.classList.remove('active');
    
    // Get the topic information from farmingKnowledge
    const topicInfo = farmingKnowledge[topic];
    
    if (!topicInfo) {
        addMessage('bot', `I don't have information about ${topic} yet. Could you try asking about something else?`);
        return;
    }
    
    // Create a rich message with the topic information
    let response = `# ${topic.charAt(0).toUpperCase() + topic.slice(1)} 🌱\n\n`;
    
    // Add the general information
    if (topicInfo.general) {
        response += `**Overview:** ${topicInfo.general}\n\n`;
    }
    
    // Add tips based on user's garden type if available
    if (appState.user?.gardenType) {
        const gardenType = appState.user.gardenType.toLowerCase();
        if (gardenType.includes('container') && topicInfo.containerTips) {
            response += `**For Container Gardens:** ${topicInfo.containerTips}\n\n`;
        } else if (gardenType.includes('indoor') && topicInfo.indoorTips) {
            response += `**For Indoor Gardens:** ${topicInfo.indoorTips}\n\n`;
        } else if (gardenType.includes('vegetable') && topicInfo.vegetableTips) {
            response += `**For Vegetable Gardens:** ${topicInfo.vegetableTips}\n\n`;
        }
    }
    
    // Add any additional tips or notes
    if (topicInfo.tips) {
        response += `**Pro Tips:** ${topicInfo.tips}\n\n`;
    }
    
    // Add a call to action
    response += `Would you like more specific information about ${topic}?`;
    
    // Send the message
    addMessage('bot', response);
}

// ===== Message Display =====
function addMessage(sender, text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${sender}`;

    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.textContent = text;

    messageDiv.appendChild(bubbleDiv);
    chatMessages.appendChild(messageDiv);

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Save to history
    const messageObj = { sender, text, time: new Date() };
    appState.chatHistory.push(messageObj);
    
    // Keep only the last 20 messages
    if (appState.chatHistory.length > 20) {
        appState.chatHistory = appState.chatHistory.slice(-20);
    }
    
    // Save to localStorage
    localStorage.setItem('chatHistory', JSON.stringify(appState.chatHistory));
}

// ===== Utility Functions =====
function showLoading(show) {
    if (show) {
        loadingIndicator.classList.remove('hidden');
    } else {
        loadingIndicator.classList.add('hidden');
    }
}

function showToast(message, duration = 3000) {
    toast.textContent = message;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, duration);
}

function clearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        // Clear all messages safely
        while (chatMessages.firstChild) {
            chatMessages.removeChild(chatMessages.firstChild);
        }
        appState.chatHistory = [];
        
        // Remove chat history from localStorage when cleared
        localStorage.removeItem('chatHistory');
        
        // Show confirmation message
        showToast('Chat history cleared successfully!');

        showToast('Chat history cleared!');
        sideMenu.classList.remove('active');
    }
}

function showSettings() {
    // TODO 10: IMPLEMENT SETTINGS PANEL
    // Create a settings panel where users can:
    // - Change their profile information
    // - Toggle dark mode
    // - Adjust notification preferences
    // - Clear all data

    showToast('Settings feature - To be implemented!');
    sideMenu.classList.remove('active');
}

// ===== Geolocation API Integration =====
// TODO 11: ADD GEOLOCATION SUPPORT (OPTIONAL ENHANCEMENT)
// Use the Geolocation API to automatically detect user's location
// This can provide more accurate climate and seasonal advice

function getLocation() {
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                // Success callback
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                // TODO: Use coordinates to determine climate zone
                console.log('Location:', lat, lon);
            },
            (error) => {
                // Error callback
                console.log('Location access denied:', error);
            }
        );
    } else {
        console.log('Geolocation not available');
    }
}

// ===== Date/Time Features =====
// TODO 12: ADD SEASONAL REMINDERS
// Use Date API to provide timely farming reminders based on season
// Example: "It's spring in your area - perfect time to plant tomatoes!"

function getSeasonalReminder() {
    const month = new Date().getMonth();
    const seasonData = seasonalInfo[month];
    return `🌱 ${seasonData.season}: ${seasonData.advice}`;
}

// ===== Calculator Tools =====
// TODO 13: IMPLEMENT GARDEN CALCULATORS (OPTIONAL)
// Add useful calculators for gardening:
// - Garden space calculator
// - Seed quantity calculator
// - Harvest date estimator
// - Watering schedule calculator

/*
Example Garden Space Calculator:
function calculateGardenSpace(length, width, plantSpacing) {
    const area = length * width;
    const plantsPerRow = Math.floor(width / plantSpacing);
    const numberOfRows = Math.floor(length / plantSpacing);
    const totalPlants = plantsPerRow * numberOfRows;

    return {
        area,
        totalPlants,
        plantsPerRow,
        numberOfRows
    };
}
*/

// ===== Export for Testing (if needed) =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        generateResponse,
        personalizeResponse,
        getFallbackResponse
    };
}
