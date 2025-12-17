import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Plus, Info, X, Target, TrendingUp, MoreVertical } from 'lucide-react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc, setDoc, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import AddExpenseModal from '../components/AddExpenseModal';
import AddRecurringModal from '../components/AddRecurringModal';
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
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [addAmount, setAddAmount] = useState('');
  const [investments, setInvestments] = useState([]);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [recurringPayments, setRecurringPayments] = useState([]);
  const [duePayments, setDuePayments] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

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

  const [savingGoals, setSavingGoals] = useState([]);

  useEffect(() => {
    if (!currentUser) return;

    const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
    const unsubscribe = onSnapshot(savingGoalsRef, (doc) => {
      if (doc.exists()) {
        setSavingGoals(doc.data().goals || []);
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  const getTop5Goals = () => {
    return savingGoals
      .filter(goal => (goal.currentAmount / goal.totalAmount) < 1)
      .sort((a, b) => {
        const progressA = (a.currentAmount / a.totalAmount) * 100;
        const progressB = (b.currentAmount / b.totalAmount) * 100;
        return progressB - progressA;
      })
      .slice(0, 5);
  };

  const calculateCurrentValue = (goal) => {
    if (goal.recurringType === 'Fixed' || !goal.growthPercentage) {
      return goal.currentAmount;
    }

    const monthsSinceStart = goal.lastInvestment ? 
      Math.floor((new Date() - new Date(goal.lastInvestment)) / (1000 * 60 * 60 * 24 * 30)) : 0;
    
    const monthlyGrowthRate = goal.growthPercentage / 100 / 12;
    const currentValue = goal.currentAmount * Math.pow(1 + monthlyGrowthRate, monthsSinceStart);
    
    return currentValue;
  };

  const canAddMoney = (goal) => {
    if (goal.recurringType === 'Fixed') return true;
    
    const today = new Date();
    const lastInvestment = goal.lastInvestment ? new Date(goal.lastInvestment) : null;
    
    if (!lastInvestment) return true;
    
    if (goal.recurringPeriod === 'monthly') {
      const dayOfMonth = parseInt(goal.recurringDate);
      return today.getDate() === dayOfMonth && 
             (today.getMonth() !== lastInvestment.getMonth() || today.getFullYear() !== lastInvestment.getFullYear());
    }
    
    return false;
  };

  const handleAddMoney = async () => {
    if (!selectedGoal || !addAmount || isNaN(addAmount)) return;
    
    const amount = parseFloat(addAmount);
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    
    // Update goal
    const updatedGoals = savingGoals.map(goal => {
      if (goal.id === selectedGoal.id) {
        return {
          ...goal,
          currentAmount: goal.currentAmount + amount,
          lastInvestment: now.toISOString()
        };
      }
      return goal;
    });

    // Create investment record
    const investmentRecord = {
      goalName: selectedGoal.title,
      goalType: selectedGoal.recurringType,
      amount: amount,
      investmentType: selectedGoal.recurringType,
      date: today,
      time: now.toTimeString().split(' ')[0],
      createdAt: now
    };

    try {
      // Update goal
      const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
      await setDoc(savingGoalsRef, { goals: updatedGoals });
      
      // Save investment record
      const investmentsRef = collection(db, 'investments', currentUser.uid, 'userInvestments');
      await addDoc(investmentsRef, investmentRecord);
      
      setShowAddMoneyModal(false);
      setSelectedGoal(null);
      setAddAmount('');
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const openAddMoneyModal = (goal) => {
    setSelectedGoal(goal);
    setShowAddMoneyModal(true);
  };

  useEffect(() => {
    if (!currentUser) return;

    const investmentsRef = collection(db, 'investments', currentUser.uid, 'userInvestments');
    const q = query(investmentsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const investmentData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(doc.data().createdAt)
      }));
      setInvestments(investmentData);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const recurringRef = collection(db, 'recurringPayments', currentUser.uid, 'userRecurring');
    const q = query(recurringRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const recurringData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(doc.data().createdAt)
      }));
      setRecurringPayments(recurringData);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const getTodaysInvestment = () => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const todayInvestments = investments
      .filter(inv => inv.date === today)
      .reduce((sum, inv) => sum + inv.amount, 0);
    
    const yesterdayInvestments = investments
      .filter(inv => inv.date === yesterday)
      .reduce((sum, inv) => sum + inv.amount, 0);
    
    let percentChange = 0;
    if (yesterdayInvestments > 0) {
      percentChange = ((todayInvestments - yesterdayInvestments) / yesterdayInvestments) * 100;
    } else if (todayInvestments > 0) {
      percentChange = 100; // 100% increase if no yesterday investments but have today
    }
    
    return { amount: todayInvestments, change: isNaN(percentChange) ? 0 : percentChange };
  };

  const todaysInvestment = getTodaysInvestment();

  const checkDuePayments = () => {
    const today = new Date();
    const due = recurringPayments.filter(payment => {
      if (!payment.isActive) return false;
      
      const lastPaid = payment.lastPaid ? new Date(payment.lastPaid) : null;
      
      if (payment.recurringType === 'daily') {
        return !lastPaid || lastPaid.toDateString() !== today.toDateString();
      }
      
      if (payment.recurringType === 'weekly') {
        const dayOfWeek = parseInt(payment.recurringDate);
        const isCorrectDay = today.getDay() === dayOfWeek;
        return isCorrectDay && (!lastPaid || 
          Math.floor((today - lastPaid) / (1000 * 60 * 60 * 24)) >= 7);
      }
      
      if (payment.recurringType === 'monthly') {
        const dayOfMonth = parseInt(payment.recurringDate);
        const isCorrectDay = today.getDate() === dayOfMonth;
        return isCorrectDay && (!lastPaid || 
          (today.getMonth() !== lastPaid.getMonth() || today.getFullYear() !== lastPaid.getFullYear()));
      }
      
      return false;
    });
    
    setDuePayments(due);
  };

  useEffect(() => {
    checkDuePayments();
  }, [recurringPayments]);

  const confirmPayment = async (payment) => {
    const today = new Date();
    const expenseData = {
      amount: payment.amount,
      baseCategory: payment.category,
      subcategory: payment.reason,
      date: today.toISOString().split('T')[0],
      time: today.toTimeString().split(' ')[0],
      createdAt: today
    };

    try {
      // Add expense
      const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
      await addDoc(expensesRef, expenseData);
      
      // Update payment's lastPaid date
      const paymentRef = doc(db, 'recurringPayments', currentUser.uid, 'userRecurring', payment.id);
      await setDoc(paymentRef, {
        ...payment,
        lastPaid: today.toISOString()
      });
      
      setShowConfirmModal(false);
      setSelectedPayment(null);
    } catch (error) {
      console.error('Error confirming payment:', error);
    }
  };

  const deletePayment = async () => {
    try {
      await deleteDoc(doc(db, 'recurringPayments', currentUser.uid, 'userRecurring', paymentToDelete.id));
      setShowDeleteModal(false);
      setPaymentToDelete(null);
    } catch (error) {
      console.error('Error deleting payment:', error);
    }
  };

  const dashboardItems = [
    { title: 'Monthly Expenses', value: `₹${monthlyTotal}`, type: 'monthly', small: true },
    { title: 'This Week Expenses', value: `₹${weeklyTotal}`, type: 'weekly', small: true },
    { title: 'Yearly Expenses', value: `₹${yearlyTotal}`, type: 'yearly', small: true },
    { title: "Today's Investment", value: `₹${todaysInvestment.amount}`, type: 'investment', small: true, change: todaysInvestment.change },
    { title: 'Today Expenses', value: `₹${todayTotal}`, type: 'today', primary: true },
    { title: 'Expense Categories', value: '', type: 'categories', wide: true },
    { title: 'Recurring Payments', value: 'Subscriptions & Bills', type: 'recurring' },
    { title: 'Add Goal Investments', value: 'Start Investing', type: 'investments', action: true }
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
                data-type={item.type}

              >
                {item.type !== 'categories' && (
                  <div className="card-header">
                    <h3 className="card-title">{item.title}</h3>
                  </div>
                )}
                {item.type !== 'investments' && (
                  <div className="card-value" style={{ color: item.value.includes('₹') ? numberColor : undefined }}>
                    {item.isButton ? (
                      <button className="create-goals-btn">{item.value}</button>
                    ) : item.action ? (
                      <button className="action-btn">{item.value}</button>
                    ) : item.type === 'recurring' ? (
                      <>
                        <span>{item.value}</span>
                        <button 
                          onClick={() => setShowRecurringModal(true)}
                          className="add-recurring-btn"
                        >
                          Add Payment
                        </button>
                      </>
                    ) : (
                      <div>
                        <div>{item.value}</div>
                        {item.change !== undefined && (
                          <div 
                            className={`change-indicator ${item.change >= 0 ? 'positive' : 'negative'}`}
                            title={`${item.change >= 0 ? 'Increase' : 'Decrease'} of ${Math.abs(item.change).toFixed(1)}% compared to yesterday's investments`}
                          >
                            {item.change >= 0 ? '+' : ''}{item.change.toFixed(1)}%
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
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
                {item.type === 'recurring' && (
                  <div className="recurring-content">
                    <div className="recurring-header">
                      <button 
                        onClick={() => setShowRecurringModal(true)}
                        className="add-recurring-btn"
                      >
                        Add Payment
                      </button>
                    </div>
                    <div className="recurring-list">
                      {duePayments.length > 0 && (
                        <div className="due-payments-section">
                          <div className="due-header">Due Today ({duePayments.length})</div>
                          {duePayments.slice(0, 3).map((payment) => (
                            <div key={payment.id} className="recurring-item due">
                              <div className="recurring-info">
                                <div className="recurring-name">{payment.reason}</div>
                                <div className="recurring-schedule">Due now</div>
                              </div>
                              <div className="recurring-actions">
                                <span className="recurring-amount" style={{ color: '#f59e0b' }}>
                                  ₹{payment.amount.toLocaleString()}
                                </span>
                                <button 
                                  className="confirm-btn"
                                  onClick={() => {
                                    setSelectedPayment(payment);
                                    setShowConfirmModal(true);
                                  }}
                                >
                                  Pay
                                </button>
                                <div className="payment-menu">
                                  <button className="menu-btn">⋯</button>
                                  <div className="menu-dropdown">
                                    <button onClick={() => {
                                      setPaymentToDelete(payment);
                                      setShowDeleteModal(true);
                                    }}>Delete</button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {recurringPayments.filter(payment => payment.isActive).length === 0 ? (
                        <div className="no-recurring-message">No recurring payments set up</div>
                      ) : (
                        recurringPayments.filter(payment => payment.isActive && !duePayments.includes(payment)).slice(0, 5).map((payment) => (
                          <div key={payment.id} className="recurring-item">
                            <div className="recurring-info">
                              <div className="recurring-name">{payment.reason}</div>
                              <div className="recurring-schedule">
                                {payment.recurringType} - {payment.recurringDate}
                                {payment.recurringType === 'monthly' ? 'th' : 
                                 payment.recurringType === 'weekly' ? ' (day)' : ''}
                              </div>
                            </div>
                            <div className="recurring-actions">
                              <span className="recurring-amount" style={{ color: numberColor }}>
                                ₹{payment.amount.toLocaleString()}
                              </span>
                              <div className="payment-menu">
                                <button className="menu-btn">⋯</button>
                                <div className="menu-dropdown">
                                  <button onClick={() => {
                                    setPaymentToDelete(payment);
                                    setShowDeleteModal(true);
                                  }}>Delete</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
                {item.type === 'investments' && (
                  <div className="investments-content">
                    <div className="investments-header">
                      <h4>Top 5 Goals</h4>
                    </div>
                    <div className="goal-cards-container">
                      {getTop5Goals().length === 0 ? (
                        <div className="no-goals-message">No active goals found</div>
                      ) : (
                        getTop5Goals().map((goal) => {
                          const progress = Math.min((goal.currentAmount / goal.totalAmount) * 100, 100);
                          return (
                            <div key={goal.id} className="goal-list-item">
                              <div className="goal-info">
                                <div className="goal-name">{goal.title}</div>
                                <div className="goal-progress-container">
                                  <div className="goal-progress-bar">
                                    <div className="goal-progress-fill" style={{ width: `${progress}%` }}></div>
                                  </div>
                                  <span className="goal-progress-percent">{Math.round(progress)}%</span>
                                </div>
                              </div>
                              <button 
                                className="goal-add-btn"
                                onClick={() => openAddMoneyModal(goal)}
                              >
                                Add Money
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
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
        
        <AddRecurringModal 
          isOpen={showRecurringModal}
          onClose={() => setShowRecurringModal(false)}
          onRecurringAdded={() => setShowRecurringModal(false)}
        />
        
        {showDeleteModal && paymentToDelete && (
          <div className="goal-modal-backdrop" onClick={() => setShowDeleteModal(false)}>
            <div className="add-money-modal" onClick={(e) => e.stopPropagation()}>
              <div className="add-money-header">
                <h3>Delete Recurring Payment</h3>
                <button onClick={() => setShowDeleteModal(false)} className="close-btn">
                  <X size={20} />
                </button>
              </div>
              
              <div className="add-money-content">
                <div className="delete-warning">
                  <p>Are you sure you want to delete this recurring payment?</p>
                  <div className="payment-info">
                    <strong>{paymentToDelete.reason}</strong> - ₹{paymentToDelete.amount.toLocaleString()}
                  </div>
                  <p className="warning-text">This action cannot be undone.</p>
                </div>
                
                <div className="modal-actions">
                  <button 
                    onClick={() => setShowDeleteModal(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={deletePayment}
                    className="delete-confirm-btn"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {showConfirmModal && selectedPayment && (
          <div className="goal-modal-backdrop" onClick={() => setShowConfirmModal(false)}>
            <div className="add-money-modal" onClick={(e) => e.stopPropagation()}>
              <div className="add-money-header">
                <h3>Confirm Payment</h3>
                <button onClick={() => setShowConfirmModal(false)} className="close-btn">
                  <X size={20} />
                </button>
              </div>
              
              <div className="add-money-content">
                <div className="payment-confirmation">
                  <div className="payment-details">
                    <div className="detail-item">
                      <span className="label">Payment:</span>
                      <span className="value">{selectedPayment.reason}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Amount:</span>
                      <span className="value amount">₹{selectedPayment.amount.toLocaleString()}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Category:</span>
                      <span className="value">{selectedPayment.category}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Schedule:</span>
                      <span className="value">{selectedPayment.recurringType}</span>
                    </div>
                  </div>
                  <p className="confirmation-text">
                    This will add the payment as an expense and mark it as paid for this period.
                  </p>
                </div>
                
                <div className="modal-actions">
                  <button 
                    onClick={() => setShowConfirmModal(false)}
                    className="cancel-btn"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => confirmPayment(selectedPayment)}
                    className="confirm-payment-btn"
                  >
                    Confirm Payment
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {showAddMoneyModal && selectedGoal && (
          <div className="goal-modal-backdrop" onClick={() => setShowAddMoneyModal(false)}>
            <div className="add-money-modal" onClick={(e) => e.stopPropagation()}>
              <div className="add-money-header">
                <h3>Add Money to {selectedGoal.title}</h3>
                <button onClick={() => setShowAddMoneyModal(false)} className="close-btn">
                  <X size={20} />
                </button>
              </div>
              
              <div className="add-money-content">
                {selectedGoal.recurringType === 'Fixed' ? (
                  <>
                    <div className="goal-progress-info">
                      <div className="progress-bar-container">
                        <div className="progress-bar">
                          <div 
                            className="progress-fill" 
                            style={{ width: `${Math.min((selectedGoal.currentAmount / selectedGoal.totalAmount) * 100, 100)}%` }}
                          ></div>
                        </div>
                        <span className="progress-percentage">
                          {Math.round((selectedGoal.currentAmount / selectedGoal.totalAmount) * 100)}%
                        </span>
                      </div>
                      <div className="amount-display">
                        <span className="invested-amount">Invested: ₹{selectedGoal.currentAmount.toLocaleString()}</span>
                        <span className="target-amount">Target: ₹{selectedGoal.totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                    
                    <div className="add-amount-section">
                      <label>Add Amount (₹)</label>
                      <input
                        type="number"
                        value={addAmount}
                        onChange={(e) => setAddAmount(e.target.value)}
                        placeholder="Enter amount to add"
                        autoFocus
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {canAddMoney(selectedGoal) ? (
                      <>
                        <div className="recurring-goal-info">
                          <div className="investment-summary">
                            <div className="summary-item">
                              <span className="label">Actually Invested:</span>
                              <span className="value">₹{selectedGoal.currentAmount.toLocaleString()}</span>
                            </div>
                            <div className="summary-item">
                              <span className="label">Current Value:</span>
                              <span className="value">₹{Math.round(calculateCurrentValue(selectedGoal)).toLocaleString()}</span>
                            </div>
                            <div className="summary-item">
                              <span className="label">Growth:</span>
                              <span className="value growth">{selectedGoal.growthPercentage}%</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="add-amount-section">
                          <label>Recurring Amount (₹{selectedGoal.recurringAmount})</label>
                          <input
                            type="number"
                            value={selectedGoal.recurringAmount}
                            readOnly
                            className="readonly-input"
                          />
                          <small>Amount is fixed for recurring goals. Edit goal to change.</small>
                        </div>
                      </>
                    ) : (
                      <div className="cannot-invest-message">
                        <div className="message-icon">
                          <Target size={48} />
                        </div>
                        <h4>Investment Not Due</h4>
                        <p>You can only add money on your recurring investment date.</p>
                        <div className="investment-info">
                          <div className="info-item">
                            <span className="label">Last Investment:</span>
                            <span className="value">
                              {selectedGoal.lastInvestment ? 
                                new Date(selectedGoal.lastInvestment).toLocaleDateString() : 
                                'Never'
                              }
                            </span>
                          </div>
                          <div className="info-item">
                            <span className="label">Current Value:</span>
                            <span className="value">₹{Math.round(calculateCurrentValue(selectedGoal)).toLocaleString()}</span>
                          </div>
                          <div className="info-item">
                            <span className="label">Next Investment Date:</span>
                            <span className="value">{selectedGoal.recurringDate} of each month</span>
                          </div>
                        </div>
                        <button 
                          className="edit-goal-btn"
                          onClick={() => {
                            setShowAddMoneyModal(false);
                            navigate('/saving-goals');
                          }}
                        >
                          Edit Goal
                        </button>
                      </div>
                    )}
                  </>
                )}
                
                {(selectedGoal.recurringType === 'Fixed' || canAddMoney(selectedGoal)) && (
                  <div className="modal-actions">
                    <button 
                      onClick={() => setShowAddMoneyModal(false)}
                      className="cancel-btn"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleAddMoney}
                      className="add-btn"
                      disabled={!addAmount || isNaN(addAmount) || parseFloat(addAmount) <= 0}
                    >
                      Add Money
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;