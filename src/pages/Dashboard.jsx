import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Plus, Info, X } from 'lucide-react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import AddExpenseModal from '../components/AddExpenseModal';
import ExpenseCategoryChart from '../components/ExpenseCategoryChart';
import './Dashboard.css';

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [todayExpenses, setTodayExpenses] = useState([]);
  const [numberColor, setNumberColor] = useState('#10b981');
  const [graphLineColor, setGraphLineColor] = useState('#3b82f6');
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
    const q = query(expensesRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const expenseData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
        };
      });
      
      setExpenses(expenseData);
      
      // Filter today's expenses
      const today = new Date().toISOString().split('T')[0];
      const todayExp = expenseData.filter(exp => exp.date === today);
      setTodayExpenses(todayExp);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const settingsRef = doc(db, 'settings', currentUser.uid);
    const unsubscribe = onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        const settings = doc.data();
        setNumberColor(settings.numberColor || '#10b981');
        setGraphLineColor(settings.graphLineColor || '#3b82f6');
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleExpenseAdded = () => {
    // Expenses will be updated automatically via onSnapshot
    setShowAddModal(false);
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await deleteDoc(doc(db, 'expenses', currentUser.uid, 'userExpenses', expenseId));
    } catch (error) {
      console.error('Error deleting expense:', error);
    }
  };

  const calculateStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().slice(0, 7);
    const thisWeek = getWeekRange();
    
    const todayTotal = todayExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const monthlyTotal = expenses.filter(exp => exp.date.startsWith(thisMonth)).reduce((sum, exp) => sum + exp.amount, 0);
    const weeklyTotal = expenses.filter(exp => exp.date >= thisWeek.start && exp.date <= thisWeek.end).reduce((sum, exp) => sum + exp.amount, 0);
    
    return { todayTotal, monthlyTotal, weeklyTotal };
  };

  const getWeekRange = () => {
    const today = new Date();
    const firstDay = new Date(today.setDate(today.getDate() - today.getDay()));
    const lastDay = new Date(today.setDate(today.getDate() - today.getDay() + 6));
    return {
      start: firstDay.toISOString().split('T')[0],
      end: lastDay.toISOString().split('T')[0]
    };
  };

  const { todayTotal, monthlyTotal, weeklyTotal } = calculateStats();

  const calculateYearlyTotal = () => {
    const thisYear = new Date().getFullYear().toString();
    return expenses.filter(exp => exp.date.startsWith(thisYear)).reduce((sum, exp) => sum + exp.amount, 0);
  };

  const yearlyTotal = calculateYearlyTotal();

  const dashboardItems = [
    { title: 'Monthly Expenses', value: `₹${monthlyTotal}`, type: 'monthly', small: true },
    { title: 'This Week Expenses', value: `₹${weeklyTotal}`, type: 'weekly', small: true },
    { title: 'Yearly Expenses', value: `₹${yearlyTotal}`, type: 'yearly', small: true },
    { title: 'Savings Goal', value: '68%', type: 'savings', small: true },
    { title: 'Today Expenses', value: `₹${todayTotal}`, type: 'today', primary: true },
    { title: 'Expense Categories', value: 'View All', type: 'categories', wide: true }
  ];

  return (
    <div className={`dashboard ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`dashboard-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="dashboard-header">
          <div className="header-left">
            <h1 className="dashboard-title">Dashboard</h1>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setDarkMode(!darkMode)}
            className="theme-btn"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </motion.button>
        </header>

        <main className="dashboard-main">
          <div className="dashboard-grid">
            {dashboardItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`dashboard-card ${item.primary ? 'primary' : ''} ${item.wide ? 'wide' : ''} ${item.small ? 'small' : ''}`}
                onClick={() => item.type === 'today' ? null : console.log(`Navigate to ${item.type}`)}
              >
                <div className="card-header">
                  <h3 className="card-title">{item.title}</h3>
                  {item.type === 'categories' && (
                    <button className="info-btn">
                      <Info size={16} />
                    </button>
                  )}
                </div>
                <div className="card-value" style={{ color: item.value.includes('₹') ? numberColor : undefined }}>{item.value}</div>
                {item.type === 'today' && (
                  <>
                    <button 
                      onClick={() => setShowAddModal(true)}
                      className="add-expense-btn"
                    >
                      <Plus size={16} /> Add Expense
                    </button>
                    <div className="today-expenses">
                      {todayExpenses.map((expense, idx) => (
                        <div key={expense.id} className="expense-item">
                          <div className="expense-info">
                            <span className="expense-reason">{expense.baseCategory} - {expense.subcategory}</span>
                            <span className="expense-time">{expense.time}</span>
                          </div>
                          <div className="expense-actions">
                            <span className="expense-amount" style={{ color: numberColor }}>₹{expense.amount}</span>
                            <button 
                              onClick={() => handleDeleteExpense(expense.id)}
                              className="delete-btn"
                              title="Delete expense"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {todayExpenses.length === 0 && (
                        <div className="no-expenses">No expenses today</div>
                      )}
                    </div>
                  </>
                )}
                {item.type === 'categories' && (
                  <ExpenseCategoryChart expenses={expenses} darkMode={darkMode} graphLineColor={graphLineColor} />
                )}
              </motion.div>
            ))}
          </div>
        </main>
        
        <AddExpenseModal 
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onExpenseAdded={handleExpenseAdded}
        />
      </div>
    </div>
  );
};

export default Dashboard;