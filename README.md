# FinanceOne - Personal Finance Manager 💰

A comprehensive personal finance management application built with React, Firebase, and modern web technologies.

## Features ✨

### 📊 Dashboard
- Real-time expense tracking
- Today's expenses with quick add functionality
- Monthly, weekly, and yearly expense summaries
- Today's investment tracking with percentage change
- Expense categories visualization
- Recurring payments management
- Top 5 saving goals with progress tracking

### 💸 Expenses & Investment
- **Monthly Expenses Tab**
  - Total expense trend graph
  - Daily expenses by category (multi-line graph)
  - Last 7 days detailed expense table
- **Yearly Expenses Tab**
  - Annual expense trends
- **Investment Tracking**
  - Monthly and yearly investment charts
  - Detailed investment records tables

### 🎯 Saving Goals
- Create fixed or recurring investment goals
- Track progress with visual indicators
- Add money to goals with investment tracking
- Growth percentage calculations for recurring goals
- Goal notes and target dates

### 🏷️ Category Management
- Hierarchical category system (Broad → Sub → Base)
- Default categories: Food & Drinks, Transportation, Entertainment, Shopping, Bills & Utilities, Health & Fitness
- Custom category creation
- Category color customization
- Spending limits per category

### 💳 Split Bills
- Split expenses among friends
- Track who owes what
- Settlement tracking

### ⚙️ Settings
- Theme customization (Dark/Light mode)
- Number color preferences
- Graph line color preferences
- Category restore options

## Tech Stack 🛠️

- **Frontend**: React 19.2.0
- **Routing**: React Router DOM 7.10.1
- **UI/UX**: Framer Motion 12.23.26
- **Charts**: Chart.js 4.5.1 + React-Chartjs-2 5.3.1
- **Icons**: Lucide React 0.561.0
- **Backend**: Firebase 12.6.0 (Firestore, Authentication)
- **Build Tool**: Vite 7.2.4

## Project Structure 📁

```
FinanceOne/
├── src/
│   ├── components/          # Reusable components
│   │   ├── Sidebar.jsx
│   │   ├── AddExpenseModal.jsx
│   │   ├── AddRecurringModal.jsx
│   │   └── ExpenseCategoryChart.jsx
│   ├── pages/              # Main pages
│   │   ├── Dashboard.jsx
│   │   ├── Expenses.jsx
│   │   ├── SavingGoals.jsx
│   │   ├── CategoryManagement.jsx
│   │   ├── SplitBills.jsx
│   │   └── Settings.jsx
│   ├── contexts/           # React contexts
│   │   └── AuthContext.jsx
│   ├── firebase/           # Firebase configuration
│   │   └── config.js
│   ├── utils/              # Utility functions
│   │   └── categoryData.js
│   ├── App.jsx             # Main app component
│   └── main.jsx            # Entry point
├── public/                 # Static assets
├── vercel.json            # Vercel configuration
├── .vercelignore          # Vercel ignore file
└── package.json           # Dependencies

```

## Installation & Setup 🚀

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Firebase account

### Local Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd FinanceOne
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Create a Firebase project at https://console.firebase.google.com
   - Enable Firestore Database
   - Enable Authentication (Email/Password)
   - Copy your Firebase config to `src/firebase/config.js`

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

6. **Preview production build**
   ```bash
   npm run preview
   ```

## Deployment 🌐

### Deploy to Vercel

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

**Quick Deploy:**
```bash
npm install -g vercel
vercel login
vercel
```

Or connect your Git repository to Vercel for automatic deployments.

## Firebase Collections Structure 🗄️

```
users/
  {userId}/
    - email
    - createdAt

expenses/
  {userId}/
    userExpenses/
      {expenseId}/
        - amount
        - reason
        - category
        - subcategory
        - baseCategory
        - date
        - time
        - createdAt

investments/
  {userId}/
    userInvestments/
      {investmentId}/
        - goalName
        - goalType
        - amount
        - date
        - time
        - createdAt

savingGoals/
  {userId}/
    - goals: []

categories/
  {userId}/
    - categories: {}

recurringPayments/
  {userId}/
    userRecurring/
      {paymentId}/
        - amount
        - reason
        - category
        - recurringType
        - recurringDate
        - isActive
        - lastPaid

settings/
  {userId}/
    - numberColor
    - graphLineColor
    - categoryRestoreToggle

userPreferences/
  {userId}/
    - darkMode
```

## Key Features Implementation 🔑

### Category Hierarchy
- **Broad Categories**: Top-level (e.g., Food & Drinks)
- **Subcategories**: Mid-level (e.g., Fast Food)
- **Base Categories**: Specific merchants (e.g., KFC, McDonald's)

### Investment Tracking
- Fixed goals: One-time or flexible investments
- Recurring goals: Monthly investments with growth percentage
- Real-time value calculation based on growth rate

### Recurring Payments
- Daily, weekly, and monthly schedules
- Automatic due date detection
- One-click payment confirmation
- Converts to expense when confirmed

### Expense Analytics
- Multi-line category graphs showing all broad categories
- Daily expense trends
- Last 7 days detailed view
- Filters out legacy "General" category

## Contributing 🤝

Contributions are welcome! Please feel free to submit a Pull Request.

## License 📄

This project is licensed under the MIT License.

## Support 💬

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using React and Firebase
