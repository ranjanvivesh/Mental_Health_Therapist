"""
MongoDB Atlas Database Management for Mental Health Assistant
Handles user authentication, sessions, messages, emotions, and reports
"""

from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError, ConnectionFailure
from datetime import datetime
import hashlib
import secrets
from bson import ObjectId

class Database:
    def __init__(self, connection_string):
        """
        Initialize MongoDB connection
        
        Args:
            connection_string: MongoDB Atlas connection string
        """
        try:
            # Connect to MongoDB Atlas
            self.client = MongoClient(
                connection_string,
                serverSelectionTimeoutMS=10000,
                connectTimeoutMS=10000,
                socketTimeoutMS=10000
            )
            
            # Test the connection immediately
            self.client.admin.command('ping')
            print("✅ Successfully pinged MongoDB Atlas")
            
            self.db = self.client['mental_health_db']
            
            # Collections
            self.users = self.db['users']
            self.sessions = self.db['sessions']
            self.messages = self.db['messages']
            self.emotions = self.db['emotions']
            self.reports = self.db['reports']
            
            # Create indexes
            self._create_indexes()
            
            print("✅ Connected to MongoDB Atlas successfully")
            
        except ConnectionFailure as e:
            print(f"❌ Failed to connect to MongoDB Atlas: {e}")
            raise
        except Exception as e:
            print(f"❌ Unexpected error connecting to MongoDB: {e}")
            raise
    
    def _create_indexes(self):
        """Create indexes for better query performance"""
        # Users collection
        self.users.create_index('email', unique=True)
        self.users.create_index('username', unique=True)
        
        # Sessions collection
        self.sessions.create_index('user_id')
        self.sessions.create_index('created_at')
        
        # Messages collection
        self.messages.create_index('session_id')
        self.messages.create_index('created_at')
        
        # Emotions collection
        self.emotions.create_index('session_id')
        self.emotions.create_index('created_at')
        
        # Reports collection
        self.reports.create_index('session_id', unique=True)
        self.reports.create_index('user_id')
        self.reports.create_index('created_at')
    
    def hash_password(self, password, salt=None):
        """Hash password with salt using SHA-256"""
        if salt is None:
            salt = secrets.token_hex(16)
        
        pwd_hash = hashlib.sha256((password + salt).encode()).hexdigest()
        return pwd_hash, salt
    
    # ===== USER MANAGEMENT =====
    
    def register_user(self, email, username, password):
        """
        Register a new user
        
        Returns:
            dict: {'success': bool, 'message': str, 'user_id': str}
        """
        try:
            # Check if user exists
            if self.users.find_one({'$or': [{'email': email}, {'username': username}]}):
                return {
                    'success': False,
                    'message': 'Email or username already exists'
                }
            
            # Hash password
            pwd_hash, salt = self.hash_password(password)
            
            # Create user document
            user_doc = {
                'email': email,
                'username': username,
                'password_hash': pwd_hash,
                'salt': salt,
                'created_at': datetime.utcnow(),
                'last_login': None
            }
            
            result = self.users.insert_one(user_doc)
            
            return {
                'success': True,
                'message': 'User registered successfully',
                'user_id': str(result.inserted_id)
            }
            
        except DuplicateKeyError:
            return {
                'success': False,
                'message': 'Email or username already exists'
            }
        except Exception as e:
            return {
                'success': False,
                'message': f'Registration failed: {str(e)}'
            }
    
    def login_user(self, email_or_username, password):
        """
        Authenticate user login (accepts email or username)
        
        Returns:
            dict: {'success': bool, 'message': str, 'user': dict}
        """
        try:
            # Try to find user by email or username
            user = self.users.find_one({
                '$or': [
                    {'email': email_or_username},
                    {'username': email_or_username}
                ]
            })
            
            if not user:
                return {
                    'success': False,
                    'message': 'Invalid email or password'
                }
            
            # Verify password
            pwd_hash, _ = self.hash_password(password, user['salt'])
            
            if pwd_hash != user['password_hash']:
                return {
                    'success': False,
                    'message': 'Invalid email or password'
                }
            
            # Update last login
            self.users.update_one(
                {'_id': user['_id']},
                {'$set': {'last_login': datetime.utcnow()}}
            )
            
            return {
                'success': True,
                'message': 'Login successful',
                'user': {
                    'id': str(user['_id']),
                    'email': user['email'],
                    'username': user['username']
                }
            }
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Login failed: {str(e)}'
            }
    
    def get_user_by_id(self, user_id):
        """Get user by ID"""
        try:
            user = self.users.find_one({'_id': ObjectId(user_id)})
            if user:
                return {
                    'id': str(user['_id']),
                    'email': user['email'],
                    'username': user['username']
                }
            return None
        except Exception as e:
            print(f"Error getting user: {e}")
            return None
    
    # ===== SESSION MANAGEMENT =====
    
    def create_session(self, user_id):
        """
        Create a new therapy session
        
        Returns:
            dict: {'success': bool, 'session_id': str}
        """
        try:
            session_doc = {
                'user_id': user_id,
                'created_at': datetime.utcnow(),
                'ended_at': None,
                'duration_seconds': None
            }
            
            result = self.sessions.insert_one(session_doc)
            
            return {
                'success': True,
                'session_id': str(result.inserted_id)
            }
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Failed to create session: {str(e)}'
            }
    
    def end_session(self, session_id):
        """
        End a therapy session
        
        Returns:
            dict: {'success': bool}
        """
        try:
            session = self.sessions.find_one({'_id': ObjectId(session_id)})
            
            if not session:
                return {'success': False, 'message': 'Session not found'}
            
            # Calculate duration
            ended_at = datetime.utcnow()
            duration = int((ended_at - session['created_at']).total_seconds())
            
            self.sessions.update_one(
                {'_id': ObjectId(session_id)},
                {'$set': {
                    'ended_at': ended_at,
                    'duration_seconds': duration
                }}
            )
            
            return {'success': True}
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Failed to end session: {str(e)}'
            }
    
    def get_user_sessions(self, user_id):
        """Get all sessions for a user"""
        try:
            sessions = list(self.sessions.find({'user_id': user_id}).sort('created_at', -1))
            
            return [{
                'id': str(s['_id']),
                'created_at': s['created_at'].isoformat(),
                'ended_at': s['ended_at'].isoformat() if s['ended_at'] else None,
                'duration_seconds': s.get('duration_seconds')
            } for s in sessions]
            
        except Exception as e:
            print(f"Error getting sessions: {e}")
            return []
    
    # ===== MESSAGE MANAGEMENT =====
    
    def save_message(self, session_id, sender, content):
        """
        Save a chat message
        
        Args:
            sender: 'user' or 'ai'
        """
        try:
            message_doc = {
                'session_id': session_id,
                'sender': sender,
                'content': content,
                'created_at': datetime.utcnow()
            }
            
            self.messages.insert_one(message_doc)
            return {'success': True}
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Failed to save message: {str(e)}'
            }
    
    def get_session_messages(self, session_id):
        """Get all messages for a session"""
        try:
            messages = list(self.messages.find({'session_id': session_id}).sort('created_at', 1))
            
            return [{
                'id': str(m['_id']),
                'sender': m['sender'],
                'content': m['content'],
                'created_at': m['created_at'].isoformat()
            } for m in messages]
            
        except Exception as e:
            print(f"Error getting messages: {e}")
            return []
    
    # ===== EMOTION MANAGEMENT =====
    
    def save_emotion(self, session_id, emotion, confidence, probabilities=None):
        """Save emotion detection data"""
        try:
            emotion_doc = {
                'session_id': session_id,
                'emotion': emotion,
                'confidence': confidence,
                'probabilities': probabilities or {},
                'created_at': datetime.utcnow()
            }
            
            self.emotions.insert_one(emotion_doc)
            return {'success': True}
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Failed to save emotion: {str(e)}'
            }
    
    def get_session_emotions(self, session_id):
        """Get all emotions for a session"""
        try:
            emotions = list(self.emotions.find({'session_id': session_id}).sort('created_at', 1))
            
            return [{
                'id': str(e['_id']),
                'emotion': e['emotion'],
                'confidence': e['confidence'],
                'probabilities': e.get('probabilities', {}),
                'created_at': e['created_at'].isoformat()
            } for e in emotions]
            
        except Exception as e:
            print(f"Error getting emotions: {e}")
            return []
    
    # ===== REPORT MANAGEMENT =====
    
    def save_report(self, session_id, user_id, report_data):
        """
        Save session report
        
        Args:
            report_data: dict containing report information
        """
        try:
            print(f"💾 Saving report for session_id: {session_id}, user_id: {user_id}")
            
            report_doc = {
                'session_id': session_id,
                'user_id': user_id,
                'report_data': report_data,
                'created_at': datetime.utcnow()
            }
            
            # Use upsert to avoid duplicates
            result = self.reports.update_one(
                {'session_id': session_id},
                {'$set': report_doc},
                upsert=True
            )
            
            if result.upserted_id:
                print(f"✅ Report created with ID: {result.upserted_id}")
            else:
                print(f"✅ Report updated for session: {session_id}")
            
            return {'success': True}
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Failed to save report: {str(e)}'
            }
    
    def get_user_reports(self, user_id, limit=None):
        """Get all reports for a user"""
        try:
            print(f"🔍 Fetching reports for user_id: {user_id}")
            
            query = self.reports.find({'user_id': user_id}).sort('created_at', -1)
            
            # Apply limit if specified
            if limit:
                query = query.limit(limit)
            
            reports = list(query)
            print(f"📊 Found {len(reports)} reports in database")
            
            result = []
            for r in reports:
                try:
                    # Get session info - handle both string and ObjectId
                    session_id = r['session_id']
                    if isinstance(session_id, str):
                        session = self.sessions.find_one({'_id': ObjectId(session_id)})
                    else:
                        session = self.sessions.find_one({'_id': session_id})
                    
                    report = {
                        'id': str(r['_id']),
                        'session_id': str(r['session_id']),
                        'created_at': r['created_at'].isoformat(),
                        'session_date': session['created_at'].isoformat() if session else None,
                        'duration_seconds': session.get('duration_seconds') if session else None,
                        'report_data': r.get('report_data', {})
                    }
                    result.append(report)
                    print(f"✅ Processed report: {report['id']}")
                except Exception as e:
                    print(f"⚠️ Error processing report {r.get('_id')}: {e}")
                    continue
            
            print(f"✅ Returning {len(result)} reports")
            return result
            
        except Exception as e:
            print(f"❌ Error getting reports: {e}")
            import traceback
            traceback.print_exc()
            return []
    
    def get_reports_by_date_range(self, user_id, start_date, end_date):
        """Get reports within a date range"""
        try:
            start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            
            reports = list(self.reports.find({
                'user_id': user_id,
                'created_at': {'$gte': start, '$lte': end}
            }).sort('created_at', -1))
            
            result = []
            for r in reports:
                session = self.sessions.find_one({'_id': ObjectId(r['session_id'])})
                
                report = {
                    'id': str(r['_id']),
                    'session_id': r['session_id'],
                    'created_at': r['created_at'].isoformat(),
                    'session_date': session['created_at'].isoformat() if session else None,
                    'duration_seconds': session.get('duration_seconds') if session else None,
                    'report_data': r.get('report_data', {})
                }
                result.append(report)
            
            return result
            
        except Exception as e:
            print(f"Error getting reports by date: {e}")
            return []
    
    # ===== USER STATISTICS =====
    
    def get_user_stats(self, user_id):
        """Get user statistics"""
        try:
            # Total sessions
            total_sessions = self.sessions.count_documents({'user_id': user_id})
            
            # Total duration
            pipeline = [
                {'$match': {'user_id': user_id, 'duration_seconds': {'$ne': None}}},
                {'$group': {'_id': None, 'total': {'$sum': '$duration_seconds'}}}
            ]
            duration_result = list(self.sessions.aggregate(pipeline))
            total_duration = duration_result[0]['total'] if duration_result else 0
            
            # Most common emotion
            pipeline = [
                {'$match': {'session_id': {'$in': [str(s['_id']) for s in self.sessions.find({'user_id': user_id})]}}},
                {'$group': {'_id': '$emotion', 'count': {'$sum': 1}}},
                {'$sort': {'count': -1}},
                {'$limit': 1}
            ]
            emotion_result = list(self.emotions.aggregate(pipeline))
            most_common_emotion = emotion_result[0]['_id'] if emotion_result else None
            
            return {
                'success': True,
                'stats': {
                    'total_sessions': total_sessions,
                    'total_duration_minutes': round(total_duration / 60, 1),
                    'most_common_emotion': {
                        'emotion_name': most_common_emotion
                    } if most_common_emotion else None
                }
            }
            
        except Exception as e:
            print(f"Error getting stats: {e}")
            return {
                'success': False,
                'stats': {
                    'total_sessions': 0,
                    'total_duration_minutes': 0,
                    'most_common_emotion': None
                }
            }
    
    def close(self):
        """Close database connection"""
        self.client.close()


# Test the connection
if __name__ == "__main__":
    print("🧪 Testing MongoDB Atlas Connection...")
    print("\nNOTE: Make sure to set your MongoDB Atlas connection string in auth_server.py")
    print("\nExample connection string:")
    print("mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority")
    print("\n" + "="*60)
