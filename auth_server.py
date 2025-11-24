"""
Authentication Server for Mental Health Assistant
Flask API for user authentication and data management
MongoDB Atlas Version - SECURE CONFIGURATION
"""

from flask import Flask, request, jsonify, session
from flask_cors import CORS
from mongodb_database import Database
import secrets
import os
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# ===== CONFIGURATION =====
# SECURITY: All sensitive credentials should be in .env file (NOT committed to Git)
MONGODB_CONNECTION_STRING = os.environ.get('MONGODB_URI')

if not MONGODB_CONNECTION_STRING:
    print("❌ ERROR: MONGODB_URI not found in environment variables!")
    print("📝 Please create a .env file with your MongoDB connection string")
    print("📝 See .env.example for template")
    exit(1)

# Instructions for setup:
# 1. Copy .env.example to .env
# 2. Add your MongoDB Atlas connection string to .env
# 3. Never commit .env file to Git
# 4. See MONGODB-SETUP.md for detailed instructions

app = Flask(__name__)

# Get secret key from environment or generate one
app.secret_key = os.environ.get('FLASK_SECRET_KEY', secrets.token_hex(32))
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_HTTPONLY'] = True

# Enable CORS for local development
CORS(app, supports_credentials=True)

# Initialize MongoDB database
db = Database(MONGODB_CONNECTION_STRING)

# ===== AUTHENTICATION ENDPOINTS =====

@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        
        # Validation
        if not username or not email or not password:
            return jsonify({
                'success': False,
                'message': 'Username, email, and password are required'
            }), 400
        
        if len(password) < 6:
            return jsonify({
                'success': False,
                'message': 'Password must be at least 6 characters'
            }), 400
        
        # Register user
        result = db.register_user(email, username, password)
        
        if result['success']:
            # Auto-login after registration
            session['user_id'] = result['user_id']
            session['username'] = username
            
            return jsonify({
                'success': True,
                'message': result['message'],
                'user': {
                    'user_id': result['user_id'],
                    'username': username,
                    'email': email
                }
            }), 201
        else:
            return jsonify({
                'success': False,
                'message': result['message']
            }), 400
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Registration error: {str(e)}'
        }), 500


@app.route('/api/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        username_or_email = data.get('username')
        password = data.get('password')
        
        if not username_or_email or not password:
            return jsonify({
                'success': False,
                'message': 'Username/email and password are required'
            }), 400
        
        # Authenticate user
        result = db.login_user(username_or_email, password)
        
        if result['success']:
            # Store user in session
            session['user_id'] = result['user']['id']
            session['username'] = result['user']['username']
            
            return jsonify({
                'success': True,
                'message': result['message'],
                'user': result['user']
            }), 200
        else:
            return jsonify({
                'success': False,
                'message': result['message']
            }), 401
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Login error: {str(e)}'
        }), 500


@app.route('/api/logout', methods=['POST'])
def logout():
    """Logout user"""
    session.clear()
    return jsonify({
        'success': True,
        'message': 'Logged out successfully'
    }), 200


@app.route('/api/check-auth', methods=['GET'])
def check_auth():
    """Check if user is authenticated"""
    if 'user_id' in session:
        return jsonify({
            'authenticated': True,
            'user': {
                'user_id': session['user_id'],
                'username': session['username']
            }
        }), 200
    else:
        return jsonify({
            'authenticated': False
        }), 200


# ===== SESSION MANAGEMENT ENDPOINTS =====

@app.route('/api/session/start', methods=['POST'])
def start_session():
    """Start a new therapy session"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        result = db.create_session(session['user_id'])
        
        if result.get('success'):
            session_id = result['session_id']
            
            # Store session ID in user session
            session['current_session_id'] = session_id
            
            return jsonify({
                'success': True,
                'session_id': session_id
            }), 201
        else:
            return jsonify({
                'success': False,
                'message': result.get('message', 'Failed to create session')
            }), 500
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error starting session: {str(e)}'
        }), 500


@app.route('/api/session/end', methods=['POST'])
def end_session():
    """End current therapy session"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        data = request.get_json()
        session_id = data.get('session_id') or session.get('current_session_id')
        
        if not session_id:
            return jsonify({'success': False, 'message': 'No active session'}), 400
        
        db.end_session(session_id)
        
        # Clear current session
        if 'current_session_id' in session:
            del session['current_session_id']
        
        return jsonify({
            'success': True,
            'message': 'Session ended successfully'
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error ending session: {str(e)}'
        }), 500


@app.route('/api/session/message', methods=['POST'])
def save_message():
    """Save a chat message"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        data = request.get_json()
        session_id = data.get('session_id') or session.get('current_session_id')
        sender = data.get('sender')
        content = data.get('content')
        
        if not session_id or not sender or not content:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        db.save_message(session_id, sender, content)
        
        return jsonify({
            'success': True,
            'message': 'Message saved'
        }), 201
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error saving message: {str(e)}'
        }), 500


@app.route('/api/session/emotion', methods=['POST'])
def save_emotion():
    """Save emotion detection data"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        data = request.get_json()
        session_id = data.get('session_id') or session.get('current_session_id')
        emotion_name = data.get('emotion')
        confidence = data.get('confidence')
        all_probabilities = data.get('probabilities')
        
        if not session_id or not emotion_name or confidence is None:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        db.save_emotion(session_id, emotion_name, confidence, all_probabilities)
        
        return jsonify({
            'success': True,
            'message': 'Emotion saved'
        }), 201
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error saving emotion: {str(e)}'
        }), 500


# ===== REPORT ENDPOINTS =====

@app.route('/api/report/save', methods=['POST'])
def save_report():
    """Save a generated report"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        data = request.get_json()
        session_id = data.get('session_id')
        report_data = data.get('report_data')
        
        if not session_id or not report_data:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        result = db.save_report(session_id, session['user_id'], report_data)
        
        if result.get('success'):
            return jsonify({
                'success': True,
                'message': 'Report saved successfully'
            }), 201
        else:
            return jsonify({
                'success': False,
                'message': result.get('message', 'Failed to save report')
            }), 500
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error saving report: {str(e)}'
        }), 500


@app.route('/api/reports', methods=['GET'])
def get_reports():
    """Get all reports for logged-in user"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        limit = request.args.get('limit', type=int)
        reports = db.get_user_reports(session['user_id'], limit)
        
        return jsonify({
            'success': True,
            'reports': reports
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching reports: {str(e)}'
        }), 500


@app.route('/api/reports/date-range', methods=['GET'])
def get_reports_by_date():
    """Get reports within a date range"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        if not start_date or not end_date:
            return jsonify({'success': False, 'message': 'Start and end dates required'}), 400
        
        reports = db.get_reports_by_date(session['user_id'], start_date, end_date)
        
        return jsonify({
            'success': True,
            'reports': reports
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching reports: {str(e)}'
        }), 500


# ===== USER STATS ENDPOINT =====

@app.route('/api/user/stats', methods=['GET'])
def get_user_stats():
    """Get statistics for logged-in user"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        stats = db.get_user_stats(session['user_id'])
        
        return jsonify({
            'success': True,
            'stats': stats
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching stats: {str(e)}'
        }), 500


@app.route('/api/user/sessions', methods=['GET'])
def get_user_sessions():
    """Get all sessions for logged-in user"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'}), 401
    
    try:
        limit = request.args.get('limit', type=int)
        sessions = db.get_user_sessions(session['user_id'], limit)
        
        return jsonify({
            'success': True,
            'sessions': sessions
        }), 200
    
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching sessions: {str(e)}'
        }), 500


# ===== HEALTH CHECK =====

@app.route('/api/health', methods=['GET'])
def health_check():
    """API health check"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    }), 200


if __name__ == '__main__':
    print("🚀 Starting Mental Health Assistant Auth Server...")
    print("📊 Database: SQLite (mental_health.db)")
    print("🌐 Server: http://localhost:5000")
    print("📝 API Endpoints:")
    print("   - POST /api/register")
    print("   - POST /api/login")
    print("   - POST /api/logout")
    print("   - GET  /api/check-auth")
    print("   - POST /api/session/start")
    print("   - POST /api/session/end")
    print("   - POST /api/session/message")
    print("   - POST /api/session/emotion")
    print("   - POST /api/report/save")
    print("   - GET  /api/reports")
    print("   - GET  /api/reports/date-range")
    print("   - GET  /api/user/stats")
    print("   - GET  /api/user/sessions")
    print("\n✅ Server ready!")
    
    app.run(debug=True, port=5000, host='0.0.0.0')
