# AI Mental Health Assistant 🧠💙

A compassionate web application that provides AI-powered mental health support with real-time emotion detection and comprehensive session reporting.

**Now powered by Groq API with Llama 3.1!** ⚡

## Features ✨

- **Cloud AI Therapist**: Lightning-fast conversations using Groq API + Llama 3.1
- **Ultra-Fast Responses**: Groq's LPU technology delivers responses in 1-2 seconds
- **Emotion Detection**: Real-time facial emotion recognition using custom-trained model
- **Session Tracking**: Automatic storage of chat history and emotion data
- **Comprehensive Reports**: Detailed analysis and insights after each session
- **Easy Setup**: Just add your free API key and start chatting!

## Demo Screenshots

### Home Page
Beautiful landing page with session information and start button

### Chat Interface
- Real-time AI responses with empathetic, supportive messaging
- Optional camera-based emotion detection
- Session timer and message history

### Session Report
- Duration and message statistics
- Emotional journey visualization (charts)
- AI-generated insights and recommendations
- Downloadable report

## Technology Stack 🛠️

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **AI Model**: Llama 3.1 (70B) via Groq API (Cloud-based, Fast)
- **Emotion Detection**: Pre-trained models from face-api.js (TensorFlow.js)
- **Backend**: Flask (Python)
- **Database**: MongoDB Atlas (Cloud)
- **Charts**: Chart.js

## Why Groq API? ⚡

### ✅ **Advantages:**
- **⚡ Lightning Fast**: 1-2 second responses (Groq's LPU technology)
- **🚀 Easy Setup**: No local installation, just add API key
- **🆓 Free Tier**: Generous free tier for development
- **💪 Powerful**: Llama 3.1 70B model (state-of-the-art)
- **🌐 Cloud-based**: Access from anywhere
- **🔧 Reliable**: Enterprise-grade infrastructure

### 📊 **Groq Specs:**
- Powered by Groq LPU (Language Processing Unit)
- Llama 3.1 70B model (Meta AI)
- ~14,400 free requests per day
- 1-2 second response times
- OpenAI-compatible API

## Setup Instructions 🚀

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- Python 3.x installed
- Free Groq API account
- Internet connection

### Step 1: Get Your Free Groq API Key

1. Visit **https://console.groq.com/**
2. Sign up for a free account (GitHub/Google login available)
3. Go to "API Keys" section
4. Click "Create API Key"
5. **Copy your API key** (starts with `gsk_...`)
6. Keep it safe!

### Step 2: Configure the Application

1. Open `chat.js` in your project folder
2. Find **Line 4** (approximately):
   ```javascript
   GROQ_API_KEY: 'YOUR_GROQ_API_KEY_HERE',
   ```
3. Replace `YOUR_GROQ_API_KEY_HERE` with your actual API key
4. Save the file

### Step 3: Install Python Dependencies

```powershell
cd "d:\MP\Claude Sonnet4.5"
pip install -r requirements_mongodb.txt
```

### Step 4: Configure MongoDB Atlas

See `MONGODB-SETUP.md` for detailed instructions, or use the quick setup:
1. Create free MongoDB Atlas account
2. Create a cluster
3. Get connection string
4. Update `auth_server.py` line 16 with your connection string

### Step 5: Test Your Setup (Optional but Recommended)

Open `test-groq.html` in your browser:
1. Navigate to project folder
2. Open `test-groq.html` in browser
3. Update the API key in the test file (Line 124)
4. Click "Run Tests"
5. All tests should pass ✅

### Step 6: Run the Application

**Easy Way - Double Click:**
```
📁 d:\MP\Claude Sonnet4.5\
   └── START_MONGODB.bat  ← Double-click this!
```

**Manual Way - Two Terminals:**

**Terminal 1 - Auth Server:**
```powershell
cd "d:\MP\Claude Sonnet4.5"
python auth_server.py
```

**Terminal 2 - Web Server:**
```powershell
# Navigate to project folder
cd "d:\MP\Claude Sonnet4.5"

# Start Python server
python -m http.server 8000
```

**Open in browser:**
http://localhost:8000

#### Option C: Using VS Code Live Server
1. Install "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

#### Option D: Direct File Access (Limited)
- Simply open `index.html` in your browser
- **Note**: Camera features may not work due to security restrictions
- Use a local server for full functionality

## Usage Guide 📖

### Starting a Session
1. Open the application in your browser
2. Click "Start Your Session" on the home page
3. Grant camera permission if you want emotion detection (optional)

### During the Session
- Type your thoughts and feelings in the chat input
- Press Enter or click "Send" to submit
- Click "Enable Camera" to start emotion tracking
- Watch your emotional state displayed in real-time
- The session timer shows elapsed time

### Ending the Session
1. Click "End Session" button
2. Confirm the action
3. You'll be redirected to your session report

### Viewing Your Report
- See session statistics (duration, messages, emotions)
- View emotional journey chart
- Read AI-generated insights
- Get personalized recommendations
- Download report as text file

## 📁 File Structure

```
mental-health-assistant/
├── index.html              # Home page
├── login.html              # Login/signup page
├── chat.html               # Therapy session interface
├── report.html             # Individual session report
├── reports.html            # All past reports
├── test-groq.html          # Groq API connection tester (NEW!)
├── styles.css              # All styles (responsive)
├── chat.js                 # Chat logic, Groq API integration, emotion detection
├── emotion-model.js        # Custom-trained emotion model
├── report.js               # Report generation and visualization
├── auth_server.py          # Flask backend (authentication, database)
├── mongodb_database.py     # Database management layer
├── GROQ-SETUP.md           # Groq API setup guide (NEW!)
└── README.md               # This file
```

## Privacy & Data Storage 🔒

- **Emotion Detection**: Runs locally in browser, never uploaded
- **Chat Messages**: Saved to secure MongoDB Atlas database
- **AI Processing**: Handled by Groq API (encrypted in transit)
- **User Data**: Protected with password hashing (SHA-256 + salt)
- **Camera Feed**: Processed locally, never recorded or transmitted
- **API Keys**: Keep your Groq API key secure!

## Emotion Detection Details 🎭

The application uses **pre-trained models from face-api.js**:
- **7 Emotions**: Happy, Sad, Angry, Fearful, Disgusted, Surprised, Neutral
- **Model Source**: face-api.js (TinyFaceDetector + FaceExpressionNet)
- **Real-time Detection**: Updates every 1.5 seconds
- **Privacy**: All processing happens in your browser (no data sent to server)
- **Lightweight**: Models load from CDN (~5MB total)
- **Optimized**: TinyFaceDetector is fast and accurate for real-time use

### How It Works
- Captures video frame from webcam
- Detects face using TinyFaceDetector
- Analyzes facial expressions with pre-trained neural network
- Returns emotion probabilities for all 7 emotions
- Shows the dominant emotion with confidence score

### Configuration
The application uses Groq's OpenAI-compatible API:
- **Endpoint**: `https://api.groq.com/openai/v1/chat/completions`
- **Model**: llama-3.1-70b-versatile
- **Temperature**: 0.7 (balanced creativity/consistency)
- **Max Tokens**: 500 (concise but complete responses)
- **Response Time**: 1-2 seconds average

### Available Models
You can change the model in `chat.js`:
- `llama-3.1-70b-versatile` - Best quality (current)
- `llama-3.1-8b-instant` - Fastest responses
- `mixtral-8x7b-32768` - Longest context

### Testing Groq
Use `test-groq.html` to verify your setup:
1. Open the file in a browser
2. Update API key in the test file
3. Click "Run Tests"
4. It will check:
   - ✅ API key is configured
   - ✅ Can connect to Groq API
   - ✅ Llama model responds correctly

### Getting Started with Groq
```bash
# 1. Get API key from console.groq.com
# 2. Add to chat.js (line 4)
# 3. Test with test-groq.html
# 4. Start using the app!

# No installation or model downloads required!
```

# List installed models
ollama list

# Pull a model
ollama pull llama3.2

# Test a model
ollama run llama3.2 "Hello!"

# Remove a model
ollama rm llama3.2

# Show model info
ollama show llama3.2
```

### System Prompt
The AI is configured to:
- Listen actively and provide supportive responses
- Ask thoughtful follow-up questions
- Validate emotions and experiences
- Offer gentle insights and coping strategies
- Maintain warm, caring, professional tone
- Never diagnose or prescribe medication

### Customizing the AI
Edit the `SYSTEM_PROMPT` in `chat.js` to modify AI behavior.

## Browser Compatibility 🌐

Tested and working on:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Edge 90+
- ✅ Safari 14+
- ✅ Opera 76+

**Note**: Camera features require HTTPS or localhost

## Troubleshooting 🔧

### Camera Not Working
- **Check Permissions**: Ensure browser has camera access
- **Use HTTPS or localhost**: Required for camera API
- **Check Device**: Ensure camera is not used by another app

### AI Not Responding
- **Ollama Not Running**: Check if Ollama is running with `ollama list`
- **Start Ollama**: Run `ollama serve` in a terminal
- **Model Not Installed**: Run `ollama pull llama3.2`
- **Test First**: Use test-ollama.html to verify setup
- **Console**: Check browser console (F12) for detailed error messages
- **Port Conflict**: Ensure port 11434 is not blocked

### Emotion Detection Issues
- **Lighting**: Ensure good lighting for face detection
- **Face Position**: Keep your face clearly visible to camera
- **Model Loading**: Wait for models to load (first time may take longer)

### Data Not Persisting
- **Private Mode**: localStorage doesn't persist in private/incognito mode
- **Browser Settings**: Check if cookies/storage are enabled
- **Storage Full**: Clear old browser data if storage is full

## Customization 🎨

### Changing Colors
Edit CSS variables in `styles.css`:
```css
:root {
    --primary-color: #6B9BD1;
    --secondary-color: #8BB8E8;
    --accent-color: #4A7BA7;
    /* ... modify as needed */
}
```

### Modifying AI Behavior
Edit `SYSTEM_PROMPT` in `chat.js` to change how the AI responds.

### Adding More Emotions
The face-api.js model supports 7 emotions by default. To add custom emotion recognition, you'd need to train a custom model.

## Limitations & Disclaimers ⚠️

### Important Notice
**This application is NOT a replacement for professional mental health care.**

- This is an AI assistant for support, not a licensed therapist
- Not suitable for crisis situations or emergencies
- If you're in crisis, contact emergency services or crisis hotlines
- Consider professional help for serious mental health concerns

### Technical Limitations
- Emotion detection accuracy varies with lighting and camera quality
- AI responses are generated, not from a real therapist
- Free API tiers have rate limits
- Data only stored locally (can be lost if browser data cleared)

## Future Enhancements 🚀

Potential features to add:
- [ ] User authentication for multi-device access
- [ ] Voice input/output capabilities
- [ ] Multi-language support
- [ ] Progress tracking over multiple sessions
- [ ] Integration with wearable devices
- [ ] Mood journal with calendar view
- [ ] Export reports to PDF
- [ ] Dark mode toggle

## Support & Resources 📞

### Crisis Resources
- **National Suicide Prevention Lifeline**: 988 (US)
- **Crisis Text Line**: Text HOME to 741741 (US)
- **International Association for Suicide Prevention**: https://www.iasp.info/resources/Crisis_Centres/

### Mental Health Resources
- **NAMI** (National Alliance on Mental Illness): https://www.nami.org/
- **Mental Health America**: https://www.mhanational.org/
- **Psychology Today Therapist Finder**: https://www.psychologytoday.com/

## Contributing 🤝

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License 📄

This project is open source and available under the MIT License.

## Acknowledgments 🙏

- **Google Gemini**: AI conversation capabilities
- **face-api.js**: Emotion detection models
- **Chart.js**: Data visualization
- **TensorFlow.js**: Machine learning infrastructure

## Contact 📧

For questions, suggestions, or issues:
- Open an issue on GitHub
- Email: [your-email@example.com]

---

**Remember**: Your mental health matters. This tool is here to support you, but please seek professional help when needed. You're not alone. 💙

## Quick Start Checklist ✅

- [ ] Install Ollama from https://ollama.ai/download
- [ ] Run `ollama pull llama3.2` to download the model
- [ ] Start Ollama with `ollama serve` (if not auto-started)
- [ ] Test with `test-ollama.html` - ensure all checks pass ✅
- [ ] Start local server: `python -m http.server 8000`
- [ ] Open http://localhost:8000 in browser
- [ ] Grant camera permissions (optional)
- [ ] Start your first session!

**Enjoy your journey to better mental health with complete privacy! 🌟🦙**
