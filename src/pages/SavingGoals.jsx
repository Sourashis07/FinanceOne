import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Plus, Target, TrendingUp, X, Lock, Bell, MoreVertical } from 'lucide-react';
import { doc, onSnapshot, setDoc, collection, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import './SavingGoals.css';

const SavingGoals = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [savingGoals, setSavingGoals] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [showDropdown, setShowDropdown] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordAction, setPasswordAction] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');
  

  const [newGoal, setNewGoal] = useState({
    title: '',
    totalAmount: '',
    growthPercentage: '',
    recurringType: 'Fixed',
    recurringAmount: '',
    recurringPeriod: 'monthly',
    recurringDate: '',
    targetDate: '',
    note: '',
    isLocked: false,
    password: ''
  });
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      setThemeLoaded(true);
      return;
    }

    const userPrefsRef = doc(db, 'userPreferences', currentUser.uid);
    const unsubscribe = onSnapshot(userPrefsRef, (doc) => {
      if (doc.exists()) {
        const prefs = doc.data();
        setDarkMode(prefs.darkMode ?? true);
      } else {
        setDarkMode(true);
      }
      setThemeLoaded(true);
    }, (error) => {
      console.error('Theme loading error:', error);
      setDarkMode(true);
      setThemeLoaded(true);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
    const unsubscribe = onSnapshot(savingGoalsRef, (doc) => {
      if (doc.exists()) {
        setSavingGoals(doc.data().goals || []);
      } else {
        setSavingGoals([]);
      }
    }, (error) => {
      console.error('Saving goals loading error:', error);
      setSavingGoals([]);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const calculateTotalProgress = () => {
    if (savingGoals.length === 0) return 0;
    const totalProgress = savingGoals.reduce((sum, goal) => {
      const progress = (goal.currentAmount / goal.totalAmount) * 100;
      return sum + Math.min(progress, 100);
    }, 0);
    return Math.round(totalProgress / savingGoals.length);
  };

  const getActiveGoals = () => {
    return savingGoals.filter(goal => (goal.currentAmount / goal.totalAmount) < 1);
  };

  const getTotalDeposits = () => {
    const totalDeposited = savingGoals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const totalGoalAmount = savingGoals.reduce((sum, goal) => sum + goal.totalAmount, 0);
    return { totalDeposited, totalGoalAmount };
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!currentUser || !newGoal.title || !newGoal.totalAmount) return;

    const goalData = {
      ...newGoal,
      totalAmount: parseFloat(newGoal.totalAmount),
      growthPercentage: ['SIP', 'ELSS', 'PPF'].includes(newGoal.recurringType) ? parseFloat(newGoal.growthPercentage) || 0 : 0,
      recurringAmount: newGoal.recurringType !== 'Fixed' ? parseFloat(newGoal.recurringAmount) : 0,
      currentAmount: editingGoal ? editingGoal.currentAmount : 0,
      createdAt: editingGoal ? editingGoal.createdAt : new Date(),
      id: editingGoal ? editingGoal.id : Date.now().toString()
    };

    let updatedGoals;
    if (editingGoal) {
      updatedGoals = savingGoals.map(goal => goal.id === editingGoal.id ? goalData : goal);
    } else {
      updatedGoals = [...savingGoals, goalData];
    }
    
    try {
      const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
      await setDoc(savingGoalsRef, { goals: updatedGoals });
      setNewGoal({
        title: '',
        totalAmount: '',
        growthPercentage: '',
        recurringType: 'Fixed',
        recurringAmount: '',
        recurringPeriod: 'monthly',
        recurringDate: '',
        targetDate: '',
        note: '',
        isLocked: false,
        password: ''
      });
      setEditingGoal(null);
      setShowCreateModal(false);
    } catch (error) {
      console.error('Error saving goal:', error);
    }
  };

  const handleEditGoal = (goal) => {
    if (goal.isLocked) {
      setPasswordAction({ type: 'edit', goal });
      setShowPasswordModal(true);
      return;
    }
    
    setEditingGoal(goal);
    setNewGoal({
      title: goal.title,
      totalAmount: goal.totalAmount.toString(),
      growthPercentage: goal.growthPercentage?.toString() || '',
      recurringType: goal.recurringType,
      recurringAmount: goal.recurringAmount?.toString() || '',
      recurringPeriod: goal.recurringPeriod || 'monthly',
      recurringDate: goal.recurringDate || '',
      targetDate: goal.targetDate || '',
      note: goal.note || '',
      isLocked: goal.isLocked || false,
      password: goal.password || ''
    });
    setShowDropdown(null);
    setShowCreateModal(true);
  };

  const handleDeleteGoal = async (goalId, isLocked, password) => {
    const confirmDelete = confirm('Are you sure you want to delete this goal? This action cannot be undone.');
    if (!confirmDelete) return;

    if (isLocked) {
      const goal = savingGoals.find(g => g.id === goalId);
      setPasswordAction({ type: 'delete', goal });
      setShowPasswordModal(true);
      return;
    }

    const updatedGoals = savingGoals.filter(goal => goal.id !== goalId);
    
    try {
      const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
      await setDoc(savingGoalsRef, { goals: updatedGoals });
      setShowDropdown(null);
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!passwordAction || !passwordInput) return;

    if (passwordInput !== passwordAction.goal.password) {
      alert('Incorrect password!');
      return;
    }

    if (passwordAction.type === 'edit') {
      setEditingGoal(passwordAction.goal);
      setNewGoal({
        title: passwordAction.goal.title,
        totalAmount: passwordAction.goal.totalAmount.toString(),
        growthPercentage: passwordAction.goal.growthPercentage?.toString() || '',
        recurringType: passwordAction.goal.recurringType,
        recurringAmount: passwordAction.goal.recurringAmount?.toString() || '',
        recurringPeriod: passwordAction.goal.recurringPeriod || 'monthly',
        recurringDate: passwordAction.goal.recurringDate || '',
        targetDate: passwordAction.goal.targetDate || '',
        note: passwordAction.goal.note || '',
        isLocked: passwordAction.goal.isLocked || false,
        password: passwordAction.goal.password || ''
      });
      setShowCreateModal(true);
    } else if (passwordAction.type === 'delete') {
      const updatedGoals = savingGoals.filter(goal => goal.id !== passwordAction.goal.id);
      try {
        const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
        await setDoc(savingGoalsRef, { goals: updatedGoals });
      } catch (error) {
        console.error('Error deleting goal:', error);
      }
    }

    setShowPasswordModal(false);
    setPasswordAction(null);
    setPasswordInput('');
    setShowDropdown(null);
  };

  const handleAddMoney = async (goalId) => {
    const amount = prompt('Enter amount to add:');
    if (!amount || isNaN(amount)) return;

    const updatedGoals = savingGoals.map(goal => {
      if (goal.id === goalId) {
        return {
          ...goal,
          currentAmount: goal.currentAmount + parseFloat(amount)
        };
      }
      return goal;
    });

    try {
      const savingGoalsRef = doc(db, 'savingGoals', currentUser.uid);
      await setDoc(savingGoalsRef, { goals: updatedGoals });
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const handleSetReminder = async (goal) => {
    if (!currentUser) return;

    // Calculate reminder date (1 day before recurring date)
    const reminderDate = new Date();
    if (goal.recurringPeriod === 'monthly' && goal.recurringDate) {
      reminderDate.setDate(parseInt(goal.recurringDate) - 1);
    }

    const reminderData = {
      id: Date.now().toString(),
      title: `${goal.title} - Recurring Payment Due`,
      description: `Your ${goal.recurringType} payment of ₹${goal.recurringAmount} is due tomorrow`,
      date: reminderDate.toISOString().split('T')[0],
      time: '09:00',
      type: 'saving-goal',
      goalId: goal.id,
      createdAt: new Date()
    };

    try {
      const remindersRef = doc(db, 'reminders', currentUser.uid);
      const remindersDoc = await onSnapshot(remindersRef, () => {});
      
      // Get existing reminders or create empty array
      const existingReminders = [];
      const updatedReminders = [...existingReminders, reminderData];
      
      await setDoc(remindersRef, { reminders: updatedReminders });
      alert('Reminder set successfully!');
    } catch (error) {
      console.error('Error setting reminder:', error);
      alert('Failed to set reminder');
    }
  };


  
  if (!themeLoaded) return <div>Loading...</div>;

  return (
    <div className={`saving-goals ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`saving-goals-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="saving-goals-header">
          <div className="header-left">
            <h1 className="saving-goals-title">Saving Goals</h1>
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

        <main className="saving-goals-main">

          <div className="goals-overview">
            <div className="overview-card">
              <div className="card-icon">
                <Target size={20} />
              </div>
              <div className="card-content">
                <h3>Total Progress</h3>
                <div className="progress-value">{calculateTotalProgress()}%</div>
              </div>
            </div>
            
            <div className="overview-card">
              <div className="card-icon">
                <TrendingUp size={20} />
              </div>
              <div className="card-content">
                <h3>Active Goals</h3>
                <div className="active-count">{getActiveGoals().length}</div>
              </div>
            </div>
            
            <div className="overview-card">
              <div className="card-icon">
                <Target size={20} />
              </div>
              <div className="card-content">
                <h3>Total Deposits</h3>
                <div className="deposit-value">₹{getTotalDeposits().totalDeposited.toLocaleString()} / ₹{getTotalDeposits().totalGoalAmount.toLocaleString()}</div>
              </div>
            </div>
            
            <div className="overview-card create-goal-card">
              <button 
                onClick={() => {
                  setEditingGoal(null);
                  setNewGoal({
                    title: '',
                    totalAmount: '',
                    growthPercentage: '',
                    recurringType: 'Fixed',
                    recurringAmount: '',
                    recurringPeriod: 'monthly',
                    recurringDate: '',
                    targetDate: '',
                    note: '',
                    isLocked: false,
                    password: ''
                  });
                  setShowCreateModal(true);
                }}
                className="create-goal-btn"
              >
                <Plus size={20} /> Create New Goal
              </button>
            </div>
          </div>

          <div className="goals-grid">
            {savingGoals.length === 0 ? (
              <div className="no-goals-message">
                <h3>No saving goals yet</h3>
                <p>Click "Create New Goal" to get started!</p>
              </div>
            ) : (
              savingGoals.map((goal) => {
                const progress = Math.min((goal.currentAmount / goal.totalAmount) * 100, 100);
                return (
                  <motion.div
                    key={goal.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="goal-card"
                  >
                    <div className="goal-header">
                      <h4>{goal.title}</h4>
                      <div className="goal-actions">
                        {goal.isLocked && <Lock size={16} className="lock-icon" />}
                        {goal.recurringType !== 'Fixed' && (
                          <button 
                            className="reminder-btn" 
                            title="Set Reminder"
                            onClick={() => handleSetReminder(goal)}
                          >
                            <Bell size={16} />
                          </button>
                        )}
                        <div className="menu-container">
                          <button 
                            className="menu-btn" 
                            title="Options"
                            onClick={() => setShowDropdown(showDropdown === goal.id ? null : goal.id)}
                          >
                            <MoreVertical size={16} />
                          </button>
                          {showDropdown === goal.id && (
                            <div className="dropdown-menu">
                              <button onClick={() => handleEditGoal(goal)}>Edit</button>
                              <button onClick={() => handleDeleteGoal(goal.id, goal.isLocked, goal.password)}>Delete</button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="goal-type-info">
                      <span className="goal-type">{goal.recurringType}</span>
                      {goal.growthPercentage > 0 && (
                        <span className="growth-rate">{goal.growthPercentage}% growth</span>
                      )}
                    </div>
                    
                    <div className="goal-amounts">
                      <div className="amount-info">
                        <span>₹{goal.currentAmount.toLocaleString()}</span>
                        <span className="total">/ ₹{goal.totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                    
                    <div className="progress-bar">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    
                    <div className="goal-footer">
                      <span className="progress-text">{Math.round(progress)}% Complete</span>
                      <button 
                        onClick={() => handleAddMoney(goal.id)}
                        className="add-money-btn"
                      >
                        Add Money
                      </button>
                    </div>
                    
                    {goal.targetDate && (
                      <div className="goal-target-date">
                        Target: {new Date(goal.targetDate).toLocaleDateString()}
                      </div>
                    )}
                    
                    {goal.note && (
                      <div className="goal-note">{goal.note}</div>
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
        </main>
        
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="goal-modal-backdrop"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="goal-modal"
            >
              <div className="goal-modal-header">
                <h2>{editingGoal ? 'Edit Saving Goal' : 'Create New Saving Goal'}</h2>
                <button onClick={() => setShowCreateModal(false)} className="goal-close-btn">
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleCreateGoal} className="goal-form">
                <div className="form-group">
                  <label>Goal Title</label>
                  <input
                    type="text"
                    value={newGoal.title}
                    onChange={(e) => setNewGoal({...newGoal, title: e.target.value})}
                    placeholder="e.g., Emergency Fund, Vacation"
                  />
                </div>
                
                <div className="form-group">
                  <label>Total Saving Amount (₹)</label>
                  <input
                    type="number"
                    value={newGoal.totalAmount}
                    onChange={(e) => setNewGoal({...newGoal, totalAmount: e.target.value})}
                    placeholder="Enter target amount"
                  />
                </div>
                
                <div className="form-group">
                  <label>Saving Type</label>
                  <select
                    value={newGoal.recurringType}
                    onChange={(e) => setNewGoal({...newGoal, recurringType: e.target.value})}
                  >
                    <option value="Fixed">Fixed Amount (One-time)</option>
                    <option value="SIP">Systematic Investment Plan (SIP)</option>
                    <option value="RD">Recurring Deposit (RD)</option>
                    <option value="PPF">Public Provident Fund (PPF)</option>
                    <option value="ELSS">Equity Linked Savings Scheme (ELSS)</option>
                    <option value="FD">Fixed Deposit (FD)</option>
                    <option value="NSC">National Savings Certificate (NSC)</option>
                    <option value="Custom">Custom Recurring</option>
                  </select>
                </div>
                
                {['SIP', 'ELSS', 'PPF'].includes(newGoal.recurringType) && (
                  <div className="form-group">
                    <label>Expected Growth Percentage (%)</label>
                    <input
                      type="number"
                      value={newGoal.growthPercentage}
                      onChange={(e) => setNewGoal({...newGoal, growthPercentage: e.target.value})}
                      placeholder="e.g., 12"
                    />
                  </div>
                )}
                
                {newGoal.recurringType !== 'Fixed' && (
                  <>
                    <div className="form-group">
                      <label>Recurring Amount (₹)</label>
                      <input
                        type="number"
                        value={newGoal.recurringAmount}
                        onChange={(e) => setNewGoal({...newGoal, recurringAmount: e.target.value})}
                        placeholder="Amount to save regularly"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Recurring Period</label>
                      <select
                        value={newGoal.recurringPeriod}
                        onChange={(e) => setNewGoal({...newGoal, recurringPeriod: e.target.value})}
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label>
                        {newGoal.recurringPeriod === 'monthly' ? 'Date of Month (1-31)' :
                         newGoal.recurringPeriod === 'weekly' ? 'Day of Week' :
                         newGoal.recurringPeriod === 'yearly' ? 'Date (MM-DD)' : 'Recurring Date'}
                      </label>
                      {newGoal.recurringPeriod === 'weekly' ? (
                        <select
                          value={newGoal.recurringDate}
                          onChange={(e) => setNewGoal({...newGoal, recurringDate: e.target.value})}
                        >
                          <option value="">Select day</option>
                          <option value="1">Monday</option>
                          <option value="2">Tuesday</option>
                          <option value="3">Wednesday</option>
                          <option value="4">Thursday</option>
                          <option value="5">Friday</option>
                          <option value="6">Saturday</option>
                          <option value="0">Sunday</option>
                        </select>
                      ) : (
                        <input
                          type={newGoal.recurringPeriod === 'yearly' ? 'text' : 'number'}
                          value={newGoal.recurringDate}
                          onChange={(e) => setNewGoal({...newGoal, recurringDate: e.target.value})}
                          placeholder={
                            newGoal.recurringPeriod === 'monthly' ? 'e.g., 15' :
                            newGoal.recurringPeriod === 'yearly' ? 'e.g., 03-15' : 'Enter date'
                          }
                          min={newGoal.recurringPeriod === 'monthly' ? '1' : undefined}
                          max={newGoal.recurringPeriod === 'monthly' ? '31' : undefined}
                        />
                      )}
                    </div>
                  </>
                )}
                
                <div className="form-group">
                  <label>Target Date</label>
                  <input
                    type="date"
                    value={newGoal.targetDate}
                    onChange={(e) => setNewGoal({...newGoal, targetDate: e.target.value})}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                
                <div className="form-group">
                  <label>Note (Optional)</label>
                  <textarea
                    value={newGoal.note}
                    onChange={(e) => setNewGoal({...newGoal, note: e.target.value})}
                    placeholder="Add any notes about this goal"
                    rows={3}
                  />
                </div>
                
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={newGoal.isLocked}
                      onChange={(e) => setNewGoal({...newGoal, isLocked: e.target.checked})}
                    />
                    Lock this goal with password?
                  </label>
                </div>
                
                {newGoal.isLocked && (
                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      value={newGoal.password}
                      onChange={(e) => setNewGoal({...newGoal, password: e.target.value})}
                      placeholder="Enter password to protect this goal"
                    />
                  </div>
                )}
                
                <div className="goal-form-actions">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setEditingGoal(null);
                      setNewGoal({
                        title: '',
                        totalAmount: '',
                        growthPercentage: '',
                        recurringType: 'Fixed',
                        recurringAmount: '',
                        recurringPeriod: 'monthly',
                        recurringDate: '',
                        targetDate: '',
                        note: '',
                        isLocked: false,
                        password: ''
                      });
                    }}
                    className="goal-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="goal-btn-create"
                  >
                    {editingGoal ? 'Update Goal' : 'Create Goal'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
        
        {showPasswordModal && (
          <div className="goal-modal-backdrop">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="password-modal"
            >
              <div className="password-modal-header">
                <h3>Enter Password</h3>
                <button onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordAction(null);
                  setPasswordInput('');
                }} className="goal-close-btn">
                  <X size={20} />
                </button>
              </div>
              
              <div className="password-modal-content">
                <p>Enter password to {passwordAction?.type} this goal:</p>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password"
                  autoFocus
                  onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                />
                
                <div className="password-modal-actions">
                  <button 
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordAction(null);
                      setPasswordInput('');
                    }}
                    className="goal-btn-cancel"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handlePasswordSubmit}
                    className="goal-btn-create"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SavingGoals;