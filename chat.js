// ===== Configuration =====
// SECURITY WARNING: The API key below should be moved to a backend server
// For production, create a backend endpoint that securely calls Groq API
// and keep your API key on the server side only.

const CONFIG = {
    // Groq API Configuration
    GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions',
    GROQ_API_KEY: 'YOUR_GROQ_API_KEY_HERE', // ⚠️ REPLACE THIS - Get from: https://console.groq.com/
    GROQ_MODEL: 'llama-3.1-8b-instant', // Fast and reliable Llama model (Updated: Nov 2025)
    
    // System prompt for the AI therapist
    SYSTEM_PROMPT: `You are a compassionate and empathetic mental health assistant. Your role is to:
- Listen actively and provide supportive, non-judgmental responses
- Ask thoughtful follow-up questions to understand the user better
- Validate emotions and experiences
- Offer gentle insights and coping strategies when appropriate
- Maintain a warm, caring, and professional tone
- Never diagnose or prescribe medication
- Encourage professional help when necessary
- Keep responses concise but meaningful (2-4 sentences usually)

Remember: You're here to support, not to replace professional mental health care.`
};

// ===== State Management =====
let sessionData = {
    startTime: new Date().toISOString(),
    messages: [],
    emotionData: []
};

let cameraActive = false;
let emotionInterval = null;

// Face-api.js models (Pre-trained from CDN)
let modelsLoaded = false;

// ===== Session Timer =====
function updateTimer() {
    const startTime = new Date(sessionData.startTime);
    const now = new Date();
    const diff = Math.floor((now - startTime) / 1000);
    
    const minutes = Math.floor(diff / 60);
    const seconds = diff % 60;
    
    document.getElementById('sessionTimer').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

setInterval(updateTimer, 1000);
updateTimer();

// ===== Camera and Emotion Detection =====
async function loadModels() {
    try {
        console.log('🚀 Loading high-accuracy face-api.js models from CDN...');
        console.log('Models: SSD MobileNet v1 + Face Landmarks + Face Expressions');
        
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model';
        
        // Load high-accuracy face detection models
        await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);  // More accurate than Tiny
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);  // 68-point face landmarks
        await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);  // Emotion detection
        await faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL);  // Age and gender (bonus feature)
        
        modelsLoaded = true;
        console.log('✅ High-accuracy models loaded successfully!');
        console.log('📊 Can detect 7 emotions: happy, sad, angry, fearful, disgusted, surprised, neutral');
        console.log('🎯 Using SSD MobileNet v1 for better face detection accuracy');
        console.log('🔬 68-point facial landmarks for precise expression analysis');
    } catch (error) {
        console.error('Error loading emotion detection models:', error);
        alert('Could not load emotion detection models. Camera features may not work properly.');
    }
}

async function toggleCamera() {
    const video = document.getElementById('video');
    const videoContainer = document.getElementById('videoContainer');
    const cameraToggle = document.getElementById('cameraToggle');
    const cameraStatus = document.getElementById('cameraStatus');
    const cameraIcon = document.getElementById('cameraIcon');

    if (!cameraActive) {
        try {
            // Load models if not already loaded
            if (!modelsLoaded) {
                cameraStatus.textContent = 'Loading models...';
                await loadModels();
            }

            // Request camera access
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { width: 640, height: 480 } 
            });
            
            video.srcObject = stream;
            videoContainer.style.display = 'flex';
            cameraActive = true;
            
            cameraToggle.classList.add('active');
            cameraStatus.textContent = 'Camera On';
            cameraIcon.textContent = '📹';

            // Start emotion detection
            startEmotionDetection();
        } catch (error) {
            console.error('Error accessing camera:', error);
            alert('Could not access camera. Please check permissions.');
        }
    } else {
        // Stop camera
        const stream = video.srcObject;
        if (stream) {
            const tracks = stream.getTracks();
            tracks.forEach(track => track.stop());
        }
        
        video.srcObject = null;
        videoContainer.style.display = 'none';
        cameraActive = false;
        
        cameraToggle.classList.remove('active');
        cameraStatus.textContent = 'Enable Camera';
        cameraIcon.textContent = '📷';

        // Reset video container border
        videoContainer.style.border = '3px solid transparent';
        videoContainer.style.boxShadow = 'var(--shadow-md)';

        // Stop emotion detection
        if (emotionInterval) {
            clearInterval(emotionInterval);
            emotionInterval = null;
        }
    }
}

async function startEmotionDetection() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('overlay');
    const videoContainer = document.getElementById('videoContainer');
    const emotionDisplay = document.getElementById('currentEmotion');
    const ctx = canvas.getContext('2d');
    
    // Set canvas dimensions to match the actual displayed video size
    const updateCanvasSize = () => {
        canvas.width = video.offsetWidth;
        canvas.height = video.offsetHeight;
    };
    
    // Update canvas size initially and when video loads
    updateCanvasSize();
    video.addEventListener('loadedmetadata', updateCanvasSize);
    window.addEventListener('resize', updateCanvasSize);

    // Emotion emoji mapping
    const emotionEmojis = {
        'happy': '😊',
        'sad': '😢',
        'angry': '😠',
        'fearful': '😨',
        'disgusted': '🤢',
        'surprised': '😲',
        'neutral': '😐'
    };

    // Smoothing buffer for more stable detection
    let emotionBuffer = [];
    const bufferSize = 3; // Average over last 3 detections

    emotionInterval = setInterval(async () => {
        if (!cameraActive || !modelsLoaded) return;

        try {
            // Use SSD MobileNet v1 with face landmarks and expressions (HIGH ACCURACY)
            const detections = await faceapi
                .detectSingleFace(video, new faceapi.SsdMobilenetv1Options({
                    minConfidence: 0.5  // Confidence threshold for face detection
                }))
                .withFaceLandmarks()  // 68-point facial landmarks for better accuracy
                .withFaceExpressions()  // Emotion detection
                .withAgeAndGender();  // Bonus: age and gender estimation

            if (detections) {
                const expressions = detections.expressions;
                
                // Add to smoothing buffer
                emotionBuffer.push(expressions);
                if (emotionBuffer.length > bufferSize) {
                    emotionBuffer.shift();
                }

                // Calculate averaged emotions (reduces jitter)
                const avgEmotions = {};
                const emotionKeys = Object.keys(expressions);
                
                emotionKeys.forEach(emotion => {
                    avgEmotions[emotion] = emotionBuffer.reduce((sum, exp) => 
                        sum + exp[emotion], 0) / emotionBuffer.length;
                });

                // Get the dominant emotion from averaged values
                const sortedEmotions = Object.entries(avgEmotions)
                    .sort(([,a], [,b]) => b - a);
                
                const emotion = sortedEmotions[0][0];
                const confidence = sortedEmotions[0][1];
                const emoji = emotionEmojis[emotion] || '😐';

                // Get age and gender (optional display)
                const age = Math.round(detections.age);
                const gender = detections.gender;
                const genderConfidence = detections.genderProbability;

                // Clear canvas
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                // Calculate scaling factors to map detection coordinates to canvas size
                const scaleX = canvas.width / video.videoWidth;
                const scaleY = canvas.height / video.videoHeight;

                // Draw face bounding box for visual feedback
                const box = detections.detection.box;
                ctx.strokeStyle = '#00ff00';
                ctx.lineWidth = 3;
                ctx.strokeRect(
                    box.x * scaleX, 
                    box.y * scaleY, 
                    box.width * scaleX, 
                    box.height * scaleY
                );

                // Draw facial landmarks (68 points)
                const landmarks = detections.landmarks.positions;
                ctx.fillStyle = '#00ff00';
                landmarks.forEach(point => {
                    ctx.beginPath();
                    ctx.arc(point.x * scaleX, point.y * scaleY, 2, 0, 2 * Math.PI);
                    ctx.fill();
                });

                // Add green border to video container
                videoContainer.style.border = '3px solid #00ff00';
                videoContainer.style.boxShadow = '0 0 20px rgba(0, 255, 0, 0.3)';

                // Update emotion display with enhanced info
                emotionDisplay.innerHTML = `
                    <div style="font-size: 1.3rem; margin-bottom: 5px;">
                        ${emotion} ${emoji} <span style="font-size: 0.85rem; opacity: 0.8;">(${Math.round(confidence * 100)}%)</span>
                    </div>
                    <div style="font-size: 0.75rem; opacity: 0.7;">
                        Secondary: ${sortedEmotions[1][0]} (${Math.round(sortedEmotions[1][1] * 100)}%)
                    </div>
                    <div style="font-size: 0.7rem; opacity: 0.6; margin-top: 5px;">
                        Age: ~${age} | ${gender} (${Math.round(genderConfidence * 100)}%)
                    </div>
                `;

                // Store emotion data with enhanced details
                const emotionData = {
                    timestamp: new Date().toISOString(),
                    emotion: emotion,
                    confidence: confidence,
                    secondaryEmotion: sortedEmotions[1][0],
                    secondaryConfidence: sortedEmotions[1][1],
                    allEmotions: avgEmotions,
                    age: age,
                    gender: gender,
                    smoothed: true,
                    detectionQuality: 'high'
                };
                
                sessionData.emotionData.push(emotionData);

                // Save to localStorage
                localStorage.setItem('emotionData', JSON.stringify(sessionData.emotionData));

                // Save to database
                try {
                    const API_URL = 'http://localhost:5000/api';
                    const sessionId = localStorage.getItem('current_session_id');
                    
                    if (sessionId) {
                        await fetch(`${API_URL}/session/emotion`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({
                                session_id: sessionId,
                                emotion: emotion,
                                confidence: confidence,
                                probabilities: avgEmotions
                            })
                        });
                    }
                } catch (error) {
                    console.error('Failed to save emotion to database:', error);
                }

            } else {
                // No face detected - reset border
                videoContainer.style.border = '3px solid transparent';
                videoContainer.style.boxShadow = 'var(--shadow-md)';
                emotionDisplay.textContent = 'No face detected';
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }

        } catch (error) {
            console.error('Error detecting emotion:', error);
            emotionDisplay.textContent = 'Detection error';
        }
    }, 2000); // Check every 2 seconds (slightly slower for better accuracy)
}

// ===== Chat Functionality =====
async function addMessage(content, isUser = false) {
    const messagesContainer = document.getElementById('messagesContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'assistant'}`;
    
    const time = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    messageDiv.innerHTML = `
        ${content}
        <span class="message-time">${time}</span>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Store message in sessionData
    const message = {
        role: isUser ? 'user' : 'assistant',
        content: content,
        timestamp: new Date().toISOString()
    };
    
    sessionData.messages.push(message);

    // Save to localStorage
    localStorage.setItem('sessionData', JSON.stringify(sessionData));
    
    // Save to database
    try {
        const API_URL = 'http://localhost:5000/api';
        const sessionId = localStorage.getItem('current_session_id');
        
        if (sessionId) {
            await fetch(`${API_URL}/session/message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    session_id: sessionId,
                    sender: isUser ? 'user' : 'ai',
                    content: content
                })
            });
        }
    } catch (error) {
        console.error('Failed to save message to database:', error);
    }
}

function showTypingIndicator() {
    const messagesContainer = document.getElementById('messagesContainer');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message assistant typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = '<span></span><span></span><span></span>';
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

async function sendMessage() {
    const input = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const message = input.value.trim();

    if (!message) return;

    // Disable input
    input.disabled = true;
    sendBtn.disabled = true;

    // Add user message
    addMessage(message, true);
    input.value = '';

    // Show typing indicator
    showTypingIndicator();

    // Get AI response
    try {
        const response = await getAIResponse(message);
        removeTypingIndicator();
        addMessage(response);
    } catch (error) {
        removeTypingIndicator();
        addMessage('I apologize, but I\'m having trouble connecting right now. Please try again in a moment.');
        console.error('Error getting AI response:', error);
    }

    // Re-enable input
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
}

async function getAIResponse(userMessage) {
    try {
        console.log('=== Groq API Request Debug ===');
        console.log('User Message:', userMessage);
        console.log('Groq URL:', CONFIG.GROQ_API_URL);
        console.log('Model:', CONFIG.GROQ_MODEL);

        // Build conversation messages array
        const messages = [
            {
                role: 'system',
                content: CONFIG.SYSTEM_PROMPT
            }
        ];
        
        // Add recent conversation history (last 6 messages - 3 exchanges)
        const recentMessages = sessionData.messages
            .filter(msg => msg.role === 'user' || msg.role === 'assistant')
            .slice(-6);
        
        recentMessages.forEach(msg => {
            messages.push({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.content
            });
        });
        
        // Add current user message
        messages.push({
            role: 'user',
            content: userMessage
        });
        
        console.log('Conversation history length:', messages.length);

        const requestBody = {
            model: CONFIG.GROQ_MODEL,
            messages: messages,
            temperature: 0.7,
            max_tokens: 500,
            top_p: 0.9
        };

        console.log('Sending request to Groq API...');
        const startTime = Date.now();
        
        const response = await fetch(CONFIG.GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.GROQ_API_KEY}`
            },
            body: JSON.stringify(requestBody)
        });

        const endTime = Date.now();
        console.log(`Response received in ${endTime - startTime}ms`);
        console.log('Response Status:', response.status);
        console.log('Response OK:', response.ok);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Groq Error Response:', errorText);
            
            if (response.status === 401) {
                return 'API Error: Invalid Groq API key. Please check your configuration.';
            } else if (response.status === 429) {
                return 'API Error: Rate limit exceeded. Please try again in a moment.';
            } else {
                return `Groq API Error (${response.status}): ${errorText}`;
            }
        }

        const data = await response.json();
        console.log('Groq Response:', data);
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            console.error('Unexpected response structure:', data);
            return 'Error: Received an invalid response from Groq API.';
        }
        
        const aiResponse = data.choices[0].message.content.trim();
        console.log('AI Response:', aiResponse);
        console.log('=== Groq Request Complete ===');
        
        return aiResponse;
        
    } catch (error) {
        console.error('=== CRITICAL ERROR ===');
        console.error('Error Type:', error.name);
        console.error('Error Message:', error.message);
        console.error('Error Stack:', error.stack);
        
        // Network errors
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            return '❌ Network error. Please check your internet connection and try again.';
        }
        
        // API key errors
        if (error.message.includes('401') || error.message.includes('unauthorized')) {
            return '❌ Invalid API key. Please check your Groq API key configuration.';
        }
        
        // Generic error with details
        return `Error: ${error.message}\n\nPlease check:\n1. Your internet connection\n2. Groq API key is valid\n3. Browser console (F12) for details`;
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

async function endSession() {
    const confirmation = confirm('Are you sure you want to end this session? You will be taken to your session report.');
    if (!confirmation) return;
    
    try {
        const API_URL = 'http://localhost:5000/api';
        const sessionId = localStorage.getItem('current_session_id');
        
        // Stop camera if active
        if (cameraActive) {
            toggleCamera();
        }
        
        // End session in database
        if (sessionId) {
            await fetch(`${API_URL}/session/end`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ session_id: sessionId })
            });
        }
        
        // Generate report data
        const reportData = {
            totalMessages: sessionData.messages.length,
            messages: sessionData.messages,
            emotions: sessionData.emotionData,
            dominantEmotion: getDominantEmotion(),
            avgConfidence: getAverageConfidence(),
            emotionCounts: getEmotionCounts(),
            sessionDuration: getSessionDuration(),
            summary: generateSummary(),
            keyTopics: extractKeyTopics(),
            recommendations: await generateAIRecommendations()
        };
        
        // Save report to database
        if (sessionId) {
            await fetch(`${API_URL}/report/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    session_id: sessionId,
                    report_data: reportData
                })
            });
            console.log('✅ Report saved to database');
        }
        
        // Save to localStorage for immediate viewing
        localStorage.setItem('sessionData', JSON.stringify(sessionData));
        localStorage.setItem('emotionData', JSON.stringify(sessionData.emotionData));
        localStorage.setItem('sessionEndTime', new Date().toISOString());
        localStorage.setItem('latestReport', JSON.stringify(reportData));
        
        // Navigate to report
        window.location.href = 'report.html';
        
    } catch (error) {
        console.error('Error ending session:', error);
        alert('Failed to save session. Please try again.');
    }
}

// Helper functions for report generation
function getDominantEmotion() {
    if (!sessionData.emotionData || sessionData.emotionData.length === 0) return 'neutral';
    
    const counts = {};
    sessionData.emotionData.forEach(e => {
        counts[e.emotion] = (counts[e.emotion] || 0) + 1;
    });
    
    return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
}

function getAverageConfidence() {
    if (!sessionData.emotionData || sessionData.emotionData.length === 0) return 0;
    
    const sum = sessionData.emotionData.reduce((acc, e) => acc + (e.confidence || 0), 0);
    return sum / sessionData.emotionData.length;
}

function getEmotionCounts() {
    const counts = {};
    if (sessionData.emotionData) {
        sessionData.emotionData.forEach(e => {
            counts[e.emotion] = (counts[e.emotion] || 0) + 1;
        });
    }
    return counts;
}

function getSessionDuration() {
    const startTime = new Date(sessionData.startTime);
    const endTime = new Date();
    return Math.floor((endTime - startTime) / 1000); // in seconds
}

function generateSummary() {
    const messageCount = sessionData.messages.length;
    const dominantEmotion = getDominantEmotion();
    const duration = Math.floor(getSessionDuration() / 60); // in minutes
    
    return `This ${duration}-minute session included ${messageCount} messages. ` +
           `The dominant emotion detected was ${dominantEmotion}. ` +
           `The conversation focused on emotional well-being and support.`;
}

function extractKeyTopics() {
    const topics = [];
    const userMessages = sessionData.messages.filter(m => m.role === 'user');
    
    // Simple keyword detection
    const keywords = {
        'anxious|anxiety|worried|worry': 'Anxiety and worry',
        'sad|depression|depressed|down': 'Sadness and low mood',
        'stress|stressed|overwhelm': 'Stress management',
        'happy|joy|excited|good': 'Positive emotions',
        'anger|angry|frustrated': 'Anger and frustration',
        'sleep|insomnia|tired': 'Sleep issues',
        'work|job|career': 'Work-related concerns'
    };
    
    for (const [pattern, topic] of Object.entries(keywords)) {
        const regex = new RegExp(pattern, 'i');
        if (userMessages.some(m => regex.test(m.content))) {
            topics.push(topic);
        }
    }
    
    return topics.length > 0 ? topics : ['General emotional well-being'];
}

function generateRecommendations() {
    const recommendations = [];
    const dominantEmotion = getDominantEmotion();
    
    if (dominantEmotion === 'sad') {
        recommendations.push('Consider engaging in activities you enjoy');
        recommendations.push('Connect with supportive friends or family');
        recommendations.push('Practice self-compassion');
    } else if (dominantEmotion === 'anxious' || dominantEmotion === 'fear') {
        recommendations.push('Try deep breathing exercises');
        recommendations.push('Practice mindfulness meditation');
        recommendations.push('Break tasks into smaller, manageable steps');
    } else if (dominantEmotion === 'angry') {
        recommendations.push('Take a break when feeling overwhelmed');
        recommendations.push('Practice expressing feelings constructively');
        recommendations.push('Consider physical exercise to release tension');
    } else if (dominantEmotion === 'happy') {
        recommendations.push('Continue doing what brings you joy');
        recommendations.push('Share your positive energy with others');
        recommendations.push('Practice gratitude journaling');
    } else {
        recommendations.push('Maintain regular self-care routines');
        recommendations.push('Stay connected with your support network');
        recommendations.push('Continue monitoring your emotional well-being');
    }
    
    return recommendations;
}

// Generate AI-powered personalized recommendations with cozy vibe
async function generateAIRecommendations() {
    try {
        // Get emotion data and conversation context
        const emotionCounts = getEmotionCounts();
        const dominantEmotion = getDominantEmotion();
        const topics = extractKeyTopics();
        const duration = Math.floor(getSessionDuration() / 60); // in minutes
        const avgConfidence = getAverageConfidence();
        
        // Get user messages for context
        const userMessages = sessionData.messages
            .filter(m => m.role === 'user')
            .map(m => m.content)
            .join(' ');
        
        // Build emotion summary
        const emotionSummary = Object.entries(emotionCounts)
            .map(([emotion, count]) => `${emotion}: ${count} times`)
            .join(', ');
        
        // Create a prompt for the AI to generate cozy, personalized recommendations
        const prompt = `You are a warm, empathetic therapist providing gentle self-care recommendations. Based on this therapy session:

Session Duration: ${duration} minutes
Emotions Detected: ${emotionSummary}
Dominant Emotion: ${dominantEmotion}
Key Topics: ${topics.join(', ')}
Average Emotion Confidence: ${(avgConfidence * 100).toFixed(1)}%

Brief conversation themes: ${userMessages.substring(0, 500)}

Generate exactly 5 warm, cozy, and personalized self-care recommendations. Make them:
- Specific to the emotions and topics discussed
- Gentle, compassionate, and encouraging
- Actionable and practical
- Varied in nature (physical, emotional, social, creative)
- Written in a cozy, supportive tone (use phrases like "you might find comfort in...", "consider treating yourself to...", "it could feel soothing to...")

Format as a JSON array of strings, like: ["recommendation 1", "recommendation 2", ...]
Only return the JSON array, nothing else.`;

        const response = await fetch(CONFIG.GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: CONFIG.GROQ_MODEL,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a warm, empathetic therapist who provides gentle, personalized recommendations. Always respond with valid JSON arrays only.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.9, // Higher temperature for more varied responses
                max_tokens: 500
            })
        });

        if (!response.ok) {
            console.error('AI recommendation request failed, using fallback');
            return getFallbackRecommendations(dominantEmotion);
        }

        const data = await response.json();
        const aiResponse = data.choices[0].message.content.trim();
        
        // Parse the JSON response
        let recommendations;
        try {
            // Try to extract JSON array from response
            const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                recommendations = JSON.parse(jsonMatch[0]);
            } else {
                recommendations = JSON.parse(aiResponse);
            }
            
            // Validate we got an array with strings
            if (Array.isArray(recommendations) && recommendations.length > 0) {
                return recommendations;
            }
        } catch (parseError) {
            console.error('Failed to parse AI recommendations:', parseError);
        }
        
        // Fallback if parsing fails
        return getFallbackRecommendations(dominantEmotion);
        
    } catch (error) {
        console.error('Error generating AI recommendations:', error);
        return getFallbackRecommendations(getDominantEmotion());
    }
}

// Fallback recommendations with cozy vibes (in case AI fails)
function getFallbackRecommendations(emotion) {
    const cozyRecommendations = {
        sad: [
            "You might find comfort in wrapping yourself in a soft blanket with a warm cup of tea 🍵",
            "Consider reaching out to someone who makes you feel safe and understood",
            "It could feel soothing to listen to gentle music or sounds of nature",
            "Be extra gentle with yourself today - you deserve kindness and patience",
            "Perhaps journaling your feelings could help release what's weighing on your heart"
        ],
        anxious: [
            "Try taking slow, deep breaths - imagine breathing in calm and breathing out tension",
            "You might find peace in a short walk outside, letting nature ground you",
            "Consider creating a cozy corner where you feel safe and can retreat when needed",
            "Breaking down worries into tiny steps can make them feel more manageable",
            "It could help to place your hand on your heart and remind yourself: 'I am safe right now'"
        ],
        fear: [
            "Ground yourself by noticing 5 things you can see, 4 you can touch, 3 you can hear",
            "You might find comfort in talking to someone you trust about what's on your mind",
            "Consider writing down your fears - sometimes seeing them on paper makes them less overwhelming",
            "Remind yourself of times you've been brave before - that strength is still within you",
            "It could feel soothing to create a 'safety plan' with comforting activities and people"
        ],
        angry: [
            "You might find release in movement - a walk, stretching, or even dancing to loud music",
            "Consider giving yourself permission to feel angry without judgment - it's valid",
            "It could help to write an 'angry letter' that you don't send, just to express everything",
            "Taking a moment to identify what you truly need right now might bring clarity",
            "Perhaps a cold splash of water or a warm shower could help reset your nervous system"
        ],
        happy: [
            "Savor this beautiful feeling - maybe capture it in a photo or write about it 📸",
            "You might find joy in sharing your positive energy with someone who needs a boost",
            "Consider starting a little gratitude practice to remember these bright moments",
            "It could be lovely to plan something special to look forward to",
            "Perhaps use this energy to do something creative or try something new"
        ],
        neutral: [
            "You might enjoy treating yourself to something small that brings comfort",
            "Consider checking in with yourself - are there any needs asking for gentle attention?",
            "It could feel nice to connect with someone you care about, even briefly",
            "Perhaps this is a good time to do something that brings you quiet joy",
            "You might find value in setting a gentle intention for the rest of your day"
        ],
        disgust: [
            "You might find relief in setting clear boundaries around what doesn't feel right",
            "Consider doing something that feels cleansing - a shower, organizing, fresh air",
            "It could help to identify what values this feeling is protecting in you",
            "Perhaps journaling about this could help you understand what needs to shift",
            "You might benefit from surrounding yourself with things that feel good and aligned"
        ],
        surprise: [
            "Take a gentle moment to process this unexpected turn - give yourself that space",
            "You might find grounding in familiar, comforting routines right now",
            "Consider talking through your feelings with someone who listens well",
            "It could help to remind yourself of your resilience in navigating change",
            "Perhaps some gentle breathing exercises could help you feel more centered"
        ]
    };
    
    const recommendations = cozyRecommendations[emotion] || cozyRecommendations.neutral;
    
    // Randomly select and shuffle for variety
    return recommendations
        .sort(() => Math.random() - 0.5)
        .slice(0, 5);
}



// ===== Initialize =====
window.addEventListener('load', () => {
    // Clear old session data from localStorage to start fresh
    // This prevents showing previous user's data
    const currentSessionId = localStorage.getItem('current_session_id');
    
    // Only clear if we're starting a new session
    if (currentSessionId) {
        // Clear old messages and emotion data
        localStorage.removeItem('sessionData');
        localStorage.removeItem('emotionData');
        
        // Reset session data
        sessionData = {
            startTime: new Date().toISOString(),
            messages: [],
            emotionData: []
        };
        
        // Store the fresh start time
        localStorage.setItem('sessionStartTime', sessionData.startTime);
    }

    // Load models
    loadModels();

    // Show welcome message for new session
    setTimeout(() => {
        addMessage("Hello, I'm here to listen and support you. This is a safe space where you can share your thoughts and feelings. How are you doing today?");
    }, 500);
});
