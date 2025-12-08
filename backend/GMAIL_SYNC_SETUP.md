# Gmail Sync Setup Guide

This guide will help you configure Gmail OAuth for the email sync functionality to automatically import transactions from your Gmail account.

## Prerequisites

- A Google Cloud Console account
- Gmail account
- Backend and frontend servers running

## Step 1: Configure Google Cloud Console

### 1.1 Create or Select a Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one

### 1.2 Enable Gmail API

1. Navigate to **APIs & Services** > **Library**
2. Search for "Gmail API"
3. Click on it and press **Enable**

### 1.3 Configure OAuth Consent Screen

1. Go to **APIs & Services** > **OAuth consent screen**
2. Choose **External** (for testing) or **Internal** (for organization use)
3. Fill in the required information:
   - **App name**: AI-Based Financial Management System
   - **User support email**: Your email
   - **Developer contact information**: Your email
4. Click **Save and Continue**
5. Add the following scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.modify`
   - `https://www.googleapis.com/auth/userinfo.email`
6. Click **Save and Continue**
7. Add test users (if using External):
   - Add the Gmail accounts you want to test with
8. Click **Save and Continue**

### 1.4 Create OAuth 2.0 Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Choose **Web application**
4. Set the following:
   - **Name**: FMS Email Sync
   - **Authorized JavaScript origins**:
     - `http://localhost:5173`
     - `http://localhost:3000`
   - **Authorized redirect URIs**:
     - `http://localhost:5173/auth/callback/google` (for user authentication)
     - `http://localhost:5173/email/callback` (for email sync - IMPORTANT!)
5. Click **Create**
6. Copy the **Client ID** and **Client Secret**

## Step 2: Configure Backend Environment Variables

1. Open your `backend/.env` file
2. Update the following variables with the credentials from Step 1.4:

```env
# Google OAuth (for user authentication)
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5173/auth/callback/google

# Gmail OAuth (for email sync)
# Note: Uses the same credentials but different redirect URI
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REDIRECT_URI=http://localhost:5173/email/callback
```

3. Restart the backend server:
```bash
cd backend
npm run start:dev
```

## Step 3: Test Email Sync

### 3.1 Connect Gmail Account

1. Log in to your FMS application
2. Go to **Settings** > **Email** or navigate to `/email`
3. Click **Connect Gmail Account**
4. You'll be redirected to Google's OAuth consent page
5. Select your Gmail account
6. Grant the requested permissions:
   - Read your Gmail messages
   - Modify your Gmail (for marking emails as read)
   - View your email address
7. You'll be redirected back to the application

### 3.2 Sync Emails

Once connected:

1. Click the **Sync** button next to your connected Gmail account
2. The system will:
   - Fetch emails from the last 30 days
   - Parse transaction information from:
     - Bank notification emails
     - E-commerce receipts (Amazon, Flipkart, etc.)
     - Food delivery receipts (Zomato, Swiggy, etc.)
     - Ride-sharing receipts (Uber, Ola, etc.)
     - Payment confirmations (Paytm, PhonePe, etc.)
   - Extract transaction details (amount, merchant, date)
   - Auto-categorize transactions
   - Check for duplicates
   - Save to your account

3. View imported transactions:
   - Go to **Transactions** page
   - Filter by source: **Email**
   - Transactions will show merchant info and confidence scores

## Step 4: Configure Sync Preferences (Optional)

You can customize email sync behavior:

1. Go to connected email settings
2. Configure:
   - **Auto Sync**: Enable/disable automatic syncing
   - **Sync Interval**: How often to sync (in minutes)
   - **Parse Transactions**: Enable/disable transaction extraction
   - **Parse Orders**: Enable/disable order extraction
   - **Filter Labels**: Only sync emails with specific labels
   - **Filter Senders**: Only sync emails from specific senders
   - **Notifications**: Get notified of new transactions

## Troubleshooting

### Error: "Invalid OAuth Credentials"

**Cause**: Client ID or Secret is incorrect or not configured.

**Solution**:
1. Verify credentials in `.env` match Google Cloud Console
2. Ensure no extra spaces or quotes in `.env` values
3. Restart backend server after changes

### Error: "Redirect URI Mismatch"

**Cause**: The redirect URI is not registered in Google Cloud Console.

**Solution**:
1. Go to Google Cloud Console > APIs & Services > Credentials
2. Edit your OAuth 2.0 Client ID
3. Add `http://localhost:5173/email/callback` to **Authorized redirect URIs**
4. Click **Save**
5. Wait a few minutes for changes to propagate
6. Try connecting again

### Error: "Access Denied" or "Insufficient Permissions"

**Cause**: Required scopes not granted or app not verified.

**Solution**:
1. Ensure all required scopes are added in OAuth consent screen
2. If using External user type, make sure your Gmail account is added as a test user
3. Clear browser cache and try reconnecting
4. Revoke access in [Google Account Settings](https://myaccount.google.com/permissions) and reconnect

### No Transactions Extracted

**Cause**: Emails don't match known patterns or AI parsing failed.

**Solution**:
1. Check that emails contain transaction information
2. Verify OpenAI/Gemini API key is configured in `.env`
3. Review email parsing logs in backend console
4. Manually edit parsed data if needed:
   - Go to Email Messages page
   - Click on email
   - Click "Edit Parsed Data"

### Token Expired

**Cause**: Access token expired and refresh token is invalid.

**Solution**:
1. Disconnect the email connection
2. Reconnect your Gmail account
3. This will generate new tokens

## Security Best Practices

1. **Never commit `.env` file**: Always use `.env.example` as template
2. **Use App Passwords**: For SMTP/IMAP, use Google App Passwords instead of your main password
3. **Limit Scopes**: Only request necessary Gmail permissions
4. **Refresh Tokens**: Tokens are automatically refreshed before expiration
5. **Secure Storage**: OAuth tokens are encrypted in the database
6. **HTTPS in Production**: Always use HTTPS in production environments

## Production Deployment

For production deployment:

1. Update redirect URIs in Google Cloud Console:
   - `https://yourdomain.com/auth/callback/google`
   - `https://yourdomain.com/email/callback`

2. Update environment variables:
```env
GOOGLE_REDIRECT_URI=https://yourdomain.com/auth/callback/google
GMAIL_REDIRECT_URI=https://yourdomain.com/email/callback
FRONTEND_URL=https://yourdomain.com
```

3. Complete OAuth app verification:
   - Required for more than 100 users
   - Allows public access without "unverified app" warning
   - Process takes 4-6 weeks
   - Submit at: Google Cloud Console > OAuth consent screen > Publish App

## API Rate Limits

Gmail API has the following quotas (free tier):

- **250 units/user/second**
- **1 billion units/day**

Operations:
- List messages: 5 units
- Get message: 5 units
- History list: 2 units

The app automatically handles rate limiting with:
- Batch fetching (50 messages max per sync)
- Incremental sync using history API
- Automatic retry with exponential backoff

## Support

If you encounter issues:

1. Check backend logs for detailed error messages
2. Verify all environment variables are set correctly
3. Ensure Gmail API is enabled in Google Cloud Console
4. Test OAuth credentials with Google's OAuth Playground
5. Open an issue on GitHub with error logs

## Additional Resources

- [Gmail API Documentation](https://developers.google.com/gmail/api)
- [Google OAuth 2.0 Guide](https://developers.google.com/identity/protocols/oauth2)
- [OAuth Consent Screen Setup](https://support.google.com/cloud/answer/6158849)
