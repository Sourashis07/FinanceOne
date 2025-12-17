# FinanceOne - Vercel Deployment Guide

## Prerequisites
- A Vercel account (sign up at https://vercel.com)
- Git repository with your code
- Firebase project configured

## Deployment Steps

### 1. Prepare Your Firebase Configuration
Make sure your Firebase configuration is set up in `src/firebase/config.js`

### 2. Deploy to Vercel

#### Option A: Deploy via Vercel CLI
```bash
# Install Vercel CLI globally
npm install -g vercel

# Navigate to your project directory
cd FinanceOne

# Login to Vercel
vercel login

# Deploy
vercel
```

#### Option B: Deploy via Vercel Dashboard
1. Go to https://vercel.com/new
2. Import your Git repository
3. Select the `FinanceOne` folder as the root directory
4. Vercel will auto-detect it's a Vite project
5. Click "Deploy"

### 3. Environment Variables (if needed)
If you're using environment variables for Firebase:
1. Go to your Vercel project settings
2. Navigate to "Environment Variables"
3. Add your Firebase configuration variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

### 4. Build Settings
Vercel should automatically detect these settings:
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### 5. Custom Domain (Optional)
1. Go to your project settings in Vercel
2. Navigate to "Domains"
3. Add your custom domain
4. Follow the DNS configuration instructions

## Project Structure
```
FinanceOne/
├── src/
│   ├── components/
│   ├── pages/
│   ├── firebase/
│   └── ...
├── public/
├── dist/ (generated after build)
├── package.json
├── vite.config.js
├── vercel.json
└── .vercelignore
```

## Important Files for Deployment

### vercel.json
Configures routing and build settings for Vercel deployment.

### .vercelignore
Specifies files to exclude from deployment.

### package.json
Contains build scripts and dependencies.

## Troubleshooting

### Build Fails
- Check that all dependencies are listed in `package.json`
- Ensure there are no TypeScript errors
- Verify Firebase configuration is correct

### Routes Not Working
- The `vercel.json` file handles SPA routing
- All routes redirect to `index.html` for client-side routing

### Environment Variables Not Working
- Make sure variables are prefixed with `VITE_`
- Redeploy after adding environment variables

## Post-Deployment

### Update Firebase Configuration
If using Firebase Authentication, add your Vercel domain to:
1. Firebase Console → Authentication → Settings
2. Add your Vercel domain to "Authorized domains"

### Test Your Deployment
- Test all routes
- Verify authentication works
- Check database connections
- Test all features

## Continuous Deployment
Once connected to Git:
- Push to your main branch
- Vercel automatically builds and deploys
- Preview deployments for pull requests

## Support
For issues, check:
- Vercel deployment logs
- Browser console for errors
- Firebase console for backend issues
