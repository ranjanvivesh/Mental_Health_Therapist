# 🔒 Security Setup Guide

## ⚠️ IMPORTANT: Before Pushing to GitHub

This guide will help you secure your application before pushing to GitHub.

---

## 🚨 Security Issues Fixed

1. ✅ Removed hardcoded MongoDB credentials
2. ✅ Removed hardcoded Groq API key
3. ✅ Added .gitignore to prevent sensitive files from being committed
4. ✅ Created environment variable configuration

---

## 📋 Setup Instructions

### Step 1: Create `.env` File

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your actual credentials:
   ```env
   MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/?appName=Cluster0
   GROQ_API_KEY=gsk_your_actual_api_key_here
   FLASK_SECRET_KEY=your_generated_secret_key_here
   ```

### Step 2: Update Groq API Key in chat.js

**OPTION A (Quick Fix for Testing):**
1. Open `chat.js`
2. Find line 8: `GROQ_API_KEY: 'YOUR_GROQ_API_KEY_HERE'`
3. Replace with your actual API key
4. **DO NOT commit this file to GitHub**

**OPTION B (Production Ready - Recommended):**
1. Create a backend endpoint that calls Groq API
2. Store API key only on server side
3. Frontend calls your backend, not Groq directly
4. This keeps your API key completely secure

### Step 3: Generate Flask Secret Key

Run this command:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Copy the output and add it to your `.env` file.

---

## 🔐 Required Actions Before GitHub Push

### 1. **Revoke Compromised Credentials** (If Exposed)

**MongoDB Atlas:**
1. Go to https://cloud.mongodb.com/
2. Navigate to Database Access
3. Delete user or change password
4. Create new user with strong password
5. Update `.env` with new credentials

**Groq API:**
1. Go to https://console.groq.com/
2. Navigate to API Keys
3. Delete any exposed keys
4. Generate a new API key
5. Update `.env` with new key

### 2. **Install Required Package**

Install python-dotenv for environment variable support:
```bash
pip install python-dotenv
```

Update `requirements.txt`:
```bash
pip freeze > requirements.txt
```

### 3. **Verify .gitignore**

Make sure these files are in `.gitignore`:
```
.env
config.js
*.db
__pycache__/
```

### 4. **Test Before Pushing**

1. Delete any `.env` file temporarily
2. Run the application - it should show an error
3. Restore `.env` file
4. Run again - should work
5. Check `git status` - `.env` should NOT appear

---

## ✅ Pre-Push Checklist

- [ ] Created `.env` file with actual credentials
- [ ] Added `.env` to `.gitignore`
- [ ] Removed hardcoded credentials from all files
- [ ] Changed MongoDB password (if exposed)
- [ ] Generated new Groq API key (if exposed)
- [ ] Installed `python-dotenv`
- [ ] Tested application with environment variables
- [ ] Verified `.env` is not tracked by Git

---

## 📝 GitHub Push Commands

Once everything is secure:

```bash
# Initialize git (if not already done)
git init

# Add all files (sensitive files are already excluded by .gitignore)
git add .

# Commit
git commit -m "Initial commit - AI Therapy Chatbot with secure configuration"

# Add your GitHub repository
git remote add origin https://github.com/yourusername/your-repo-name.git

# Push to GitHub
git push -u origin main
```

---

## 🔒 Best Practices

1. **Never commit `.env` files**
2. **Always use environment variables for secrets**
3. **Keep `.gitignore` updated**
4. **Rotate credentials regularly**
5. **Use different credentials for dev/production**
6. **Review code before pushing**
7. **Use GitHub's secret scanning**

---

## 🆘 Emergency: Credentials Already Exposed?

If you already pushed credentials to GitHub:

1. **Immediately revoke/change all credentials**
2. **Contact GitHub support to remove sensitive data**
3. **Rewrite Git history (advanced)**
4. **Consider making the repository private temporarily**

---

## 📞 Support

If you need help:
- MongoDB Atlas: https://www.mongodb.com/docs/atlas/
- Groq API: https://console.groq.com/docs
- Git Security: https://docs.github.com/en/code-security

---

**✅ Your application is now secure and ready for GitHub!**
