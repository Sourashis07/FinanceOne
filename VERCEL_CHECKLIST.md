# Vercel Deployment Checklist ✅

## Pre-Deployment
- [ ] All code changes committed to Git
- [ ] Firebase configuration is correct in `src/firebase/config.js`
- [ ] All dependencies are in `package.json`
- [ ] Build works locally (`npm run build`)
- [ ] Preview works locally (`npm run preview`)

## Vercel Setup
- [ ] Vercel account created
- [ ] Repository connected to Vercel
- [ ] Root directory set to `FinanceOne` (if in monorepo)
- [ ] Build settings configured:
  - Framework: Vite
  - Build Command: `npm run build`
  - Output Directory: `dist`

## Firebase Configuration
- [ ] Firebase project created
- [ ] Firestore database enabled
- [ ] Authentication enabled
- [ ] Vercel domain added to Firebase authorized domains

## Files Created for Deployment
- [x] `vercel.json` - Routing configuration
- [x] `.vercelignore` - Files to exclude
- [x] `DEPLOYMENT.md` - Deployment guide
- [x] `VERCEL_CHECKLIST.md` - This checklist

## Post-Deployment Testing
- [ ] Homepage loads correctly
- [ ] All routes work (Dashboard, Expenses, Goals, etc.)
- [ ] Authentication works (Login/Signup)
- [ ] Database operations work (Add expense, Create goal, etc.)
- [ ] Charts render correctly
- [ ] Dark/Light mode toggle works
- [ ] Mobile responsive design works

## Optional Enhancements
- [ ] Custom domain configured
- [ ] Environment variables set (if using)
- [ ] Analytics added
- [ ] Error monitoring setup

## Quick Deploy Commands

### First Time Deployment
```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel
```

### Subsequent Deployments
```bash
# Just push to Git - Vercel auto-deploys
git add .
git commit -m "Your commit message"
git push
```

## Troubleshooting

### If build fails:
1. Check Vercel build logs
2. Run `npm run build` locally to see errors
3. Ensure all imports are correct
4. Check for TypeScript/ESLint errors

### If routes don't work:
1. Verify `vercel.json` exists
2. Check that all routes redirect to `/index.html`

### If Firebase doesn't work:
1. Check Firebase config in code
2. Add Vercel domain to Firebase authorized domains
3. Check Firebase console for errors

## Support Resources
- Vercel Docs: https://vercel.com/docs
- Vite Docs: https://vitejs.dev/guide/
- Firebase Docs: https://firebase.google.com/docs
