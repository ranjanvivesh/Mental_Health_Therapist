// ===== Load Session Data =====
let sessionData = null;
let emotionData = null;
let emotionChart = null;

// ===== Initialize Report =====
window.addEventListener('load', () => {
    loadSessionData();
    generateReport();
});

function loadSessionData() {
    const savedSessionData = localStorage.getItem('sessionData');
    const savedEmotionData = localStorage.getItem('emotionData');
    const startTime = localStorage.getItem('sessionStartTime');
    const endTime = localStorage.getItem('sessionEndTime');

    if (savedSessionData) {
        const parsed = JSON.parse(savedSessionData);
        sessionData = {
            ...parsed,
            startTime: startTime || parsed.startTime,
            endTime: endTime || new Date().toISOString()
        };
    }

    if (savedEmotionData) {
        emotionData = JSON.parse(savedEmotionData);
    }

    // If no session data, redirect to home
    if (!sessionData || !sessionData.messages || sessionData.messages.length === 0) {
        alert('No session data found. Please complete a session first.');
        window.location.href = 'index.html';
    }
}

function generateReport() {
    displaySessionOverview();
    displayEmotionAnalysis();
    displayConversationHighlights();
    displayInsights();
    displayRecommendations();
}

// ===== Session Overview =====
function displaySessionOverview() {
    const startTime = new Date(sessionData.startTime);
    const endTime = new Date(sessionData.endTime);
    
    // Report date
    document.getElementById('reportDate').textContent = 
        startTime.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });

    // Duration
    const durationMs = endTime - startTime;
    const durationMinutes = Math.floor(durationMs / 60000);
    const durationSeconds = Math.floor((durationMs % 60000) / 1000);
    document.getElementById('sessionDuration').textContent = 
        `${durationMinutes}m ${durationSeconds}s`;

    // Message count
    const userMessages = sessionData.messages.filter(m => m.role === 'user').length;
    document.getElementById('messageCount').textContent = userMessages;

    // Primary emotion
    if (emotionData && emotionData.length > 0) {
        const emotionCounts = {};
        emotionData.forEach(e => {
            emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
        });
        const primaryEmotion = Object.keys(emotionCounts).reduce((a, b) => 
            emotionCounts[a] > emotionCounts[b] ? a : b
        );
        document.getElementById('primaryEmotion').textContent = 
            capitalizeFirst(primaryEmotion);
        
        // Emotion changes
        const uniqueEmotions = new Set(emotionData.map(e => e.emotion)).size;
        document.getElementById('emotionChanges').textContent = uniqueEmotions;
    } else {
        document.getElementById('primaryEmotion').textContent = 'N/A';
        document.getElementById('emotionChanges').textContent = '0';
    }
}

// ===== Emotion Analysis with Chart =====
function displayEmotionAnalysis() {
    if (!emotionData || emotionData.length === 0) {
        document.getElementById('emotionChart').parentElement.innerHTML = 
            '<p>No emotion data was collected during this session.</p>';
        return;
    }

    // Aggregate emotion data over time
    const emotionTimeline = {};
    const emotions = ['happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'neutral'];
    
    emotions.forEach(emotion => {
        emotionTimeline[emotion] = [];
    });

    // Group by time intervals (every 30 seconds)
    const startTime = new Date(sessionData.startTime).getTime();
    const intervals = [];
    
    emotionData.forEach(data => {
        const timestamp = new Date(data.timestamp).getTime();
        const intervalIndex = Math.floor((timestamp - startTime) / 30000); // 30 second intervals
        
        if (!intervals[intervalIndex]) {
            intervals[intervalIndex] = {};
            emotions.forEach(e => intervals[intervalIndex][e] = []);
        }
        
        emotions.forEach(emotion => {
            if (data.allEmotions && data.allEmotions[emotion] !== undefined) {
                intervals[intervalIndex][emotion].push(data.allEmotions[emotion]);
            }
        });
    });

    // Average emotions for each interval
    const labels = [];
    const datasets = {};
    
    emotions.forEach(emotion => {
        datasets[emotion] = [];
    });

    intervals.forEach((interval, index) => {
        labels.push(`${index * 0.5}m`);
        
        emotions.forEach(emotion => {
            const values = interval[emotion];
            const avg = values.length > 0 
                ? values.reduce((a, b) => a + b, 0) / values.length 
                : 0;
            datasets[emotion].push(avg);
        });
    });

    // Create chart
    const ctx = document.getElementById('emotionChart').getContext('2d');
    
    const chartDatasets = [
        {
            label: 'Happy',
            data: datasets.happy,
            borderColor: '#68B984',
            backgroundColor: 'rgba(104, 185, 132, 0.1)',
            tension: 0.4
        },
        {
            label: 'Sad',
            data: datasets.sad,
            borderColor: '#6B9BD1',
            backgroundColor: 'rgba(107, 155, 209, 0.1)',
            tension: 0.4
        },
        {
            label: 'Angry',
            data: datasets.angry,
            borderColor: '#E07A5F',
            backgroundColor: 'rgba(224, 122, 95, 0.1)',
            tension: 0.4
        },
        {
            label: 'Neutral',
            data: datasets.neutral,
            borderColor: '#95A5A6',
            backgroundColor: 'rgba(149, 165, 166, 0.1)',
            tension: 0.4
        }
    ];

    emotionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: chartDatasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                title: {
                    display: true,
                    text: 'Emotional State Throughout Session'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 1,
                    title: {
                        display: true,
                        text: 'Confidence Level'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Time (minutes)'
                    }
                }
            }
        }
    });
}

// ===== Conversation Highlights =====
function displayConversationHighlights() {
    const container = document.getElementById('conversationHighlights');
    const userMessages = sessionData.messages.filter(m => m.role === 'user');

    if (userMessages.length === 0) {
        container.innerHTML = '<p>No conversation data available.</p>';
        return;
    }

    // Get first, middle, and last user messages as highlights
    const highlights = [];
    
    if (userMessages.length >= 1) {
        highlights.push({
            title: 'Session Opening',
            content: truncateText(userMessages[0].content, 150)
        });
    }
    
    if (userMessages.length >= 3) {
        const midIndex = Math.floor(userMessages.length / 2);
        highlights.push({
            title: 'Mid-Session',
            content: truncateText(userMessages[midIndex].content, 150)
        });
    }
    
    if (userMessages.length >= 2) {
        highlights.push({
            title: 'Session Closing',
            content: truncateText(userMessages[userMessages.length - 1].content, 150)
        });
    }

    container.innerHTML = highlights.map(h => `
        <div class="highlight-item">
            <strong>${h.title}:</strong>
            <p>${h.content}</p>
        </div>
    `).join('');
}

// ===== Session Insights =====
function displayInsights() {
    const container = document.getElementById('sessionInsights');
    
    // Analyze conversation
    const userMessages = sessionData.messages.filter(m => m.role === 'user');
    const totalWords = userMessages.reduce((sum, msg) => 
        sum + msg.content.split(/\s+/).length, 0
    );
    const avgWordsPerMessage = Math.round(totalWords / userMessages.length);

    // Emotion insights
    let emotionInsight = '';
    if (emotionData && emotionData.length > 0) {
        const emotionCounts = {};
        emotionData.forEach(e => {
            emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
        });
        
        const sortedEmotions = Object.entries(emotionCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3);
        
        emotionInsight = `Throughout the session, your emotional state was primarily ${sortedEmotions[0][0]} (${Math.round(sortedEmotions[0][1] / emotionData.length * 100)}% of the time)`;
        
        if (sortedEmotions.length > 1) {
            emotionInsight += `, followed by ${sortedEmotions[1][0]} (${Math.round(sortedEmotions[1][1] / emotionData.length * 100)}%)`;
        }
        emotionInsight += '.';
    }

    const insights = `
        <p><strong>Engagement Level:</strong> You shared ${userMessages.length} messages during this session, averaging ${avgWordsPerMessage} words per message. This level of engagement shows active participation in the therapeutic process.</p>
        
        ${emotionInsight ? `<p><strong>Emotional Pattern:</strong> ${emotionInsight}</p>` : ''}
        
        <p><strong>Session Flow:</strong> The session lasted ${document.getElementById('sessionDuration').textContent}, providing adequate time for meaningful exploration of your thoughts and feelings.</p>
        
        <p><strong>Communication Style:</strong> Your messages showed ${avgWordsPerMessage > 20 ? 'detailed and expressive' : 'concise and focused'} communication, which helps in understanding your perspective.</p>
    `;

    container.innerHTML = insights;
}

// ===== Recommendations =====
function displayRecommendations() {
    const container = document.getElementById('recommendations');
    
    let recommendations = [];
    
    // Analyze session data for personalized recommendations
    const durationMs = new Date(sessionData.endTime) - new Date(sessionData.startTime);
    const durationMinutes = Math.floor(durationMs / 60000);
    const userMessages = sessionData.messages.filter(m => m.role === 'user');
    const messageCount = userMessages.length;
    
    // Analyze emotions
    let primaryEmotion = 'neutral';
    let emotionVariety = 0;
    let emotionCounts = {};
    let negativeEmotionRatio = 0;
    
    if (emotionData && emotionData.length > 0) {
        emotionData.forEach(e => {
            emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
        });
        
        primaryEmotion = Object.keys(emotionCounts).reduce((a, b) => 
            emotionCounts[a] > emotionCounts[b] ? a : b
        );
        
        emotionVariety = Object.keys(emotionCounts).length;
        
        const negativeEmotions = ['sad', 'angry', 'fear', 'disgust'];
        const negativeCount = emotionData.filter(e => negativeEmotions.includes(e.emotion)).length;
        negativeEmotionRatio = negativeCount / emotionData.length;
    }
    
    // === EMOTION-SPECIFIC RECOMMENDATIONS ===
    const emotionRecommendations = {
        'sad': [
            'Schedule activities you used to enjoy, even if you don\'t feel like it at first',
            'Create a "joy list" of small things that bring you comfort (music, photos, favorite foods)',
            'Reach out to one person today - connection can help lift your mood',
            'Practice self-compassion: treat yourself as you would a good friend',
            'Consider light therapy or spending 15 minutes in natural sunlight daily'
        ],
        'angry': [
            'Identify your anger triggers - keep a log of what situations cause frustration',
            'Use the "STOP" technique: Stop, Take a breath, Observe your feelings, Proceed mindfully',
            'Channel energy into physical activity: a brisk walk, workout, or cleaning',
            'Practice the 4-7-8 breathing technique when you feel tension building',
            'Write an unfiltered letter expressing your anger (don\'t send it - this is for release)'
        ],
        'fear': [
            'Break down worries into "what I can control" vs "what I cannot control"',
            'Practice grounding: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste',
            'Challenge anxious thoughts: ask "Is this thought based on facts or feelings?"',
            'Create a worry window: dedicate 15 minutes daily to process concerns, then move on',
            'Try progressive muscle relaxation before bed to reduce physical tension'
        ],
        'happy': [
            'Document what\'s working well - these insights are valuable for challenging times',
            'Share your positive energy: reach out to someone who might need support',
            'Build on this momentum: set a small goal you\'ve been putting off',
            'Practice gratitude journaling - note 3 specific things you appreciated today',
            'Remember this feeling - create a "happiness anchor" you can recall later'
        ],
        'neutral': [
            'Explore new activities to discover what brings you fulfillment',
            'Set one meaningful goal for the week - something aligned with your values',
            'Practice active reflection: what would make this week feel successful?',
            'Connect with your purpose: spend time on activities that feel meaningful',
            'Consider volunteering or helping others - it can provide perspective and satisfaction'
        ],
        'surprise': [
            'Reflect on what surprised you today - unexpected moments offer insights',
            'Stay open to spontaneity while maintaining your core routines',
            'Journal about the unexpected to process rapid changes',
            'Practice adaptability exercises: try new routes, foods, or approaches to tasks'
        ],
        'disgust': [
            'Identify what specifically bothers you - awareness helps establish boundaries',
            'Practice assertive communication to express your needs clearly',
            'Engage in a cleansing ritual (tidy space, shower, fresh air) to reset',
            'Reflect on your values - disgust often signals value violations'
        ]
    };
    
    // Add primary emotion recommendations (pick 2 random ones)
    if (emotionRecommendations[primaryEmotion]) {
        const emotionRecs = emotionRecommendations[primaryEmotion];
        const selected = getRandomItems(emotionRecs, 2);
        recommendations.push(...selected);
    }
    
    // === SESSION LENGTH-BASED RECOMMENDATIONS ===
    if (durationMinutes < 10) {
        recommendations.push('Consider longer sessions (15-20 minutes) to explore topics more deeply');
    } else if (durationMinutes > 30) {
        recommendations.push('Great engagement! Regular shorter sessions can be equally effective');
    }
    
    // === ENGAGEMENT-BASED RECOMMENDATIONS ===
    if (messageCount < 5) {
        recommendations.push('Opening up can be challenging - try writing down thoughts before your next session');
    } else if (messageCount > 15) {
        recommendations.push('Your active participation is excellent - this reflection is valuable work');
    }
    
    // === EMOTIONAL VARIABILITY RECOMMENDATIONS ===
    if (emotionVariety >= 5) {
        recommendations.push('You experienced a wide range of emotions - this emotional awareness is a strength');
    } else if (emotionVariety <= 2 && emotionData.length > 10) {
        recommendations.push('Notice if certain emotions are being suppressed - all feelings are valid');
    }
    
    // === NEGATIVE EMOTION RATIO RECOMMENDATIONS ===
    if (negativeEmotionRatio > 0.7) {
        recommendations.push('Consider professional support if difficult emotions persist - you deserve expert care');
        recommendations.push('Build a support network: identify 2-3 people you can talk to when struggling');
    }
    
    // === GENERAL WELLNESS RECOMMENDATIONS (pick 2-3) ===
    const generalWellness = [
        'Establish a consistent sleep schedule - aim for 7-9 hours nightly',
        'Move your body daily: even a 10-minute walk can improve mood and clarity',
        'Limit screen time 1 hour before bed to improve sleep quality',
        'Stay hydrated - dehydration can affect mood and cognitive function',
        'Practice the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds',
        'Create a morning routine that sets a positive tone for your day',
        'Limit caffeine after 2 PM to avoid sleep disruption',
        'Schedule social time, even if brief - human connection is essential',
        'Try a new hobby or revisit an old one - creative outlets reduce stress',
        'Set boundaries with work/responsibilities - protect your personal time'
    ];
    
    const selectedWellness = getRandomItems(generalWellness, 2);
    recommendations.push(...selectedWellness);
    
    // === MINDFULNESS & COPING STRATEGIES (pick 1-2) ===
    const mindfulnessStrategies = [
        'Try the 5-4-3-2-1 grounding technique when feeling overwhelmed',
        'Practice body scan meditation for 10 minutes to release physical tension',
        'Use a mindfulness app (Headspace, Calm, Insight Timer) for guided practice',
        'Create a "calm down kit" with items that soothe your senses',
        'Start your day with 3 deep breaths before checking your phone',
        'End each day by noting one thing that went well, however small',
        'Practice "urge surfing" - observe difficult feelings without acting on them',
        'Use visualization: imagine a safe, peaceful place when stressed'
    ];
    
    const selectedMindfulness = getRandomItems(mindfulnessStrategies, 2);
    recommendations.push(...selectedMindfulness);
    
    // === ALWAYS INCLUDE PROFESSIONAL HELP REMINDER ===
    recommendations.push('💙 Remember: This AI assistant complements but doesn\'t replace professional therapy');
    
    if (negativeEmotionRatio > 0.6) {
        recommendations.push('⚠️ If you\'re in crisis or having thoughts of self-harm, please contact a crisis helpline or emergency services immediately');
    }
    
    // Shuffle to avoid same order every time
    recommendations = shuffleArray(recommendations);
    
    // Limit to 8-10 recommendations
    recommendations = recommendations.slice(0, Math.min(10, recommendations.length));

    container.innerHTML = `
        <ul>
            ${recommendations.map(r => `<li>${r}</li>`).join('')}
        </ul>
    `;
}

// Helper function to get random items from array
function getRandomItems(array, count) {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

// Helper function to shuffle array
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// ===== Utility Functions =====
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// ===== Download Report =====
function downloadReport() {
    const reportContent = generateTextReport();
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mental-health-session-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function generateTextReport() {
    const startTime = new Date(sessionData.startTime);
    const userMessages = sessionData.messages.filter(m => m.role === 'user');
    
    let report = `MENTAL HEALTH SESSION REPORT\n`;
    report += `${'='.repeat(50)}\n\n`;
    report += `Date: ${startTime.toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    })}\n`;
    report += `Duration: ${document.getElementById('sessionDuration').textContent}\n`;
    report += `Messages: ${userMessages.length}\n\n`;
    
    if (emotionData && emotionData.length > 0) {
        report += `Primary Emotion: ${document.getElementById('primaryEmotion').textContent}\n`;
        report += `Emotional Variations: ${document.getElementById('emotionChanges').textContent}\n\n`;
    }
    
    report += `INSIGHTS:\n`;
    report += `${'-'.repeat(50)}\n`;
    report += document.getElementById('sessionInsights').textContent.replace(/<[^>]*>/g, '') + '\n\n';
    
    report += `RECOMMENDATIONS:\n`;
    report += `${'-'.repeat(50)}\n`;
    const recommendations = Array.from(document.querySelectorAll('#recommendations li'))
        .map((li, i) => `${i + 1}. ${li.textContent}`).join('\n');
    report += recommendations + '\n\n';
    
    report += `${'='.repeat(50)}\n`;
    report += `This report is for personal reference only and does not constitute professional medical advice.\n`;
    
    return report;
}
