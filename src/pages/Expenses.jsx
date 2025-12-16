import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import { collection, query, where, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import './Expenses.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const Expenses = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('monthly');
  const [expenses, setExpenses] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [graphLineColor, setGraphLineColor] = useState('#3b82f6');
  const [numberColor, setNumberColor] = useState('#10b981');
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
    const q = query(expensesRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const expenseData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(doc.data().createdAt)
      }));
      setExpenses(expenseData);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const settingsRef = doc(db, 'settings', currentUser.uid);
    const unsubscribe = onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        const settings = doc.data();
        setGraphLineColor(settings.graphLineColor || '#3b82f6');
        setNumberColor(settings.numberColor || '#10b981');
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  const getMonthlyLineData = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const dailyTotals = Array(daysInMonth).fill(0);
    
    monthlyExpenses.forEach(expense => {
      const day = parseInt(expense.date.split('-')[2]) - 1;
      dailyTotals[day] += expense.amount;
    });
    
    return {
      labels: Array.from({length: daysInMonth}, (_, i) => i + 1),
      datasets: [
        {
          label: 'Daily Expenses',
          data: dailyTotals,
          borderColor: graphLineColor,
          backgroundColor: `${graphLineColor}20`,
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const getTopExpenses = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    return monthlyExpenses
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  };

  const getCategoryTotals = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    const categoryTotals = {};
    
    monthlyExpenses.forEach(expense => {
      const category = expense.baseCategory || 'Others';
      categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
    });
    
    return Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
  };

  const getRecurringExpenses = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    return monthlyExpenses.filter(exp => 
      exp.subcategory.toLowerCase().includes('subscription') ||
      exp.subcategory.toLowerCase().includes('streaming') ||
      exp.subcategory.toLowerCase().includes('emi') ||
      exp.category.toLowerCase().includes('netflix') ||
      exp.category.toLowerCase().includes('spotify')
    );
  };

  const getYearlyLineData = () => {
    const yearlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedYear.toString()));
    
    const monthlyTotals = Array(12).fill(0);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    yearlyExpenses.forEach(expense => {
      const month = parseInt(expense.date.split('-')[1]) - 1;
      monthlyTotals[month] += expense.amount;
    });
    
    return {
      labels: monthNames,
      datasets: [
        {
          label: 'Monthly Expenses',
          data: monthlyTotals,
          borderColor: graphLineColor,
          backgroundColor: `${graphLineColor}20`,
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const getYearlyTopExpenses = () => {
    const yearlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedYear.toString()));
    return yearlyExpenses
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  };

  const getYearlyCategoryTotals = () => {
    const yearlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedYear.toString()));
    const categoryTotals = {};
    
    yearlyExpenses.forEach(expense => {
      const category = expense.baseCategory || 'Others';
      categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
    });
    
    return Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
  };

  const getYearlyRecurringExpenses = () => {
    const yearlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedYear.toString()));
    return yearlyExpenses.filter(exp => 
      exp.subcategory.toLowerCase().includes('subscription') ||
      exp.subcategory.toLowerCase().includes('streaming') ||
      exp.subcategory.toLowerCase().includes('emi') ||
      exp.category.toLowerCase().includes('netflix') ||
      exp.category.toLowerCase().includes('spotify')
    );
  };

  const getChartOptions = (xAxisTitle) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: xAxisTitle,
          color: darkMode ? '#94a3b8' : '#64748b',
        },
        ticks: {
          color: darkMode ? '#94a3b8' : '#64748b',
        },
        grid: {
          color: darkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        }
      },
      y: {
        title: {
          display: true,
          text: 'Amount (₹)',
          color: darkMode ? '#94a3b8' : '#64748b',
        },
        ticks: {
          color: darkMode ? '#94a3b8' : '#64748b',
          callback: function(value) {
            return '₹' + value;
          }
        },
        grid: {
          color: darkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        }
      },
    },
  });

  const tabs = [
    { id: 'monthly', label: 'Monthly Expenses' },
    { id: 'yearly', label: 'Yearly Expenses' },
    { id: 'analysis', label: 'Expense Analysis' }
  ];

  return (
    <div className={`expenses ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`expenses-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="expenses-header">
          <div className="header-left">
            <h1 className="expenses-title">Expenses</h1>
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

        <nav className="expenses-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <main className="expenses-main">
          {activeTab === 'monthly' && (
            <div className="monthly-expenses">
              <div className="chart-section">
                <div className="chart-header">
                  <h3>Monthly Expense Trend</h3>
                  <select 
                    value={selectedMonth} 
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="date-selector"
                  >
                    {Array.from({length: 12}, (_, i) => {
                      const date = new Date();
                      date.setMonth(date.getMonth() - i);
                      const monthYear = date.toISOString().slice(0, 7);
                      const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                      return (
                        <option key={monthYear} value={monthYear}>{monthName}</option>
                      );
                    })}
                  </select>
                </div>
                <div className="chart-container">
                  <Line data={getMonthlyLineData()} options={getChartOptions('Day of Month')} />
                </div>
              </div>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <h4>Expense Categories</h4>
                  <div className="category-list">
                    {getCategoryTotals().map(([category, amount], index) => (
                      <div key={index} className="category-item">
                        <span className="category-name">{category}</span>
                        <span className="category-amount" style={{ color: numberColor }}>₹{amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="stat-card">
                  <h4>Top 5 Expenses</h4>
                  <div className="expense-list">
                    {getTopExpenses().map((expense, index) => (
                      <div key={index} className="expense-item">
                        <span className="expense-reason">{expense.baseCategory} - {expense.subcategory}</span>
                        <span className="expense-amount" style={{ color: numberColor }}>₹{expense.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="stat-card">
                  <h4>Recurring Expenses</h4>
                  <div className="recurring-list">
                    {getRecurringExpenses().map((expense, index) => (
                      <div key={index} className="recurring-item">
                        <span className="recurring-name">{expense.baseCategory} - {expense.subcategory}</span>
                        <span className="recurring-amount" style={{ color: numberColor }}>₹{expense.amount}</span>
                      </div>
                    ))}
                    {getRecurringExpenses().length === 0 && (
                      <p className="no-data">No recurring expenses found</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'yearly' && (
            <div className="yearly-expenses">
              <div className="chart-section">
                <div className="chart-header">
                  <h3>Yearly Expense Trend</h3>
                  <select 
                    value={selectedYear} 
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="date-selector"
                  >
                    {Array.from({length: 5}, (_, i) => {
                      const year = new Date().getFullYear() - i;
                      return (
                        <option key={year} value={year}>{year}</option>
                      );
                    })}
                  </select>
                </div>
                <div className="chart-container">
                  <Line data={getYearlyLineData()} options={getChartOptions('Month')} />
                </div>
              </div>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <h4>Expense Categories</h4>
                  <div className="category-list">
                    {getYearlyCategoryTotals().map(([category, amount], index) => (
                      <div key={index} className="category-item">
                        <span className="category-name">{category}</span>
                        <span className="category-amount" style={{ color: numberColor }}>₹{amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="stat-card">
                  <h4>Top 5 Expenses</h4>
                  <div className="expense-list">
                    {getYearlyTopExpenses().map((expense, index) => (
                      <div key={index} className="expense-item">
                        <span className="expense-reason">{expense.baseCategory} - {expense.subcategory}</span>
                        <span className="expense-amount" style={{ color: numberColor }}>₹{expense.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="stat-card">
                  <h4>Recurring Expenses</h4>
                  <div className="recurring-list">
                    {getYearlyRecurringExpenses().map((expense, index) => (
                      <div key={index} className="recurring-item">
                        <span className="recurring-name">{expense.baseCategory} - {expense.subcategory}</span>
                        <span className="recurring-amount" style={{ color: numberColor }}>₹{expense.amount}</span>
                      </div>
                    ))}
                    {getYearlyRecurringExpenses().length === 0 && (
                      <p className="no-data">No recurring expenses found</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'analysis' && (
            <div className="expense-analysis">
              <h3>Expense Analysis - Coming Soon</h3>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Expenses;