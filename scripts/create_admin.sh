#!/bin/bash

# Global Gut - Admin User Setup Script
# This script creates your secure admin account

API_URL="https://gutstrings.preview.emergentagent.com/api"

echo "================================================"
echo "   Global Gut - Admin Account Setup"
echo "================================================"
echo ""
echo "Creating your secure admin account..."
echo ""

# Admin credentials
ADMIN_EMAIL="admin@globalgut.com"
ADMIN_NAME="Global Admin"
ADMIN_PASSWORD="GutStrings#2026!"

echo "Admin Email: $ADMIN_EMAIL"
echo "Admin Password: $ADMIN_PASSWORD"
echo ""
echo "⚠️  IMPORTANT: Change this password after first login!"
echo ""

# Create admin user
RESPONSE=$(curl -s -X POST "$API_URL/auth/create-admin" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"name\":\"$ADMIN_NAME\",\"password\":\"$ADMIN_PASSWORD\"}")

# Check if successful
if echo "$RESPONSE" | grep -q "token"; then
    echo "✅ Admin account created successfully!"
    echo ""
    echo "================================================"
    echo "   LOGIN CREDENTIALS"
    echo "================================================"
    echo "Email: $ADMIN_EMAIL"
    echo "Password: $ADMIN_PASSWORD"
    echo ""
    echo "🔐 How to Access Admin Dashboard:"
    echo "1. Go to your website"
    echo "2. Click 'Login' in the top navigation"
    echo "3. Enter the credentials above"
    echo "4. After login, you'll see an 'Admin' button"
    echo "5. Click it to access the dashboard"
    echo ""
    echo "⚠️  SECURITY NOTES:"
    echo "- Only YOU can see the Admin button (customers won't)"
    echo "- Change your password immediately after first login"
    echo "- Always logout when finished"
    echo "- Your session stays active for 7 days"
    echo ""
else
    if echo "$RESPONSE" | grep -q "already registered"; then
        echo "⚠️  Admin account already exists!"
        echo ""
        echo "Login with:"
        echo "Email: $ADMIN_EMAIL"
        echo "Password: $ADMIN_PASSWORD"
        echo ""
        echo "If you forgot your password, run this command:"
        echo "mongosh mongodb://localhost:27017/test_database"
        echo "Then delete the user: db.users.deleteOne({email: '$ADMIN_EMAIL'})"
        echo "Then run this script again."
    else
        echo "❌ Failed to create admin account"
        echo "Response: $RESPONSE"
    fi
fi

echo ""
echo "================================================"
