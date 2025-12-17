import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import { collection, query, onSnapshot, doc } from 'firebase/firestore';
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
  const [investments, setInvestments] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [graphLineColor, setGraphLineColor] = useState('#3b82f6');
  const [numberColor, setNumberColor] = useState('#10b981');
  const [categories, setCategories] = useState({});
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

  useEffect(() => {
    if (!currentUser) return;

    const investmentsRef = collection(db, 'investments', currentUser.uid, 'userInvestments');
    const q = query(investmentsRef);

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

    const categoriesRef = doc(db, 'categories', currentUser.uid);
    const unsubscribe = onSnapshot(categoriesRef, (doc) => {
      if (doc.exists()) {
        setCategories(doc.data().categories || {});
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  const getMonthlyLineData = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    
    const [year, month] = selectedMonth.split('-');
    const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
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

  const getCategoryLineData = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth) && exp.category !== 'General');
    
    const [year, month] = selectedMonth.split('-');
    const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
    
    // Get all categories from user's category management (includes custom categories)
    const allCategories = Object.keys(categories).length > 0 ? Object.keys(categories) : [];
    
    // Add 'Others' for expenses that don't match any defined category
    const finalCategories = [...allCategories, 'Others'];
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#64748b'];
    
    // Create daily totals for each broad category
    const categoryData = {};
    finalCategories.forEach(category => {
      categoryData[category] = Array(daysInMonth).fill(0);
    });
    
    monthlyExpenses.forEach(expense => {
      const day = parseInt(expense.date.split('-')[2]) - 1;
      const category = expense.category && finalCategories.includes(expense.category) ? expense.category : 'Others';
      categoryData[category][day] += expense.amount;
    });
    
    const datasets = finalCategories.map((category, index) => ({
      label: category,
      data: categoryData[category],
      borderColor: colors[index % colors.length],
      backgroundColor: `${colors[index % colors.length]}20`,
      tension: 0.4,
      fill: false,
    }));
    
    return {
      labels: Array.from({length: daysInMonth}, (_, i) => i + 1),
      datasets,
    };
  };

  const getTopExpenses = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth));
    return monthlyExpenses
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  };

  const getLast7DaysExpenses = () => {
    const today = new Date();
    const last7Days = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      last7Days.push(date.toISOString().split('T')[0]);
    }
    
    return expenses
      .filter(exp => {
        return last7Days.includes(exp.date) && exp.category !== 'General';
      })
      .sort((a, b) => {
        const dateTimeA = new Date(a.date + ' ' + (a.time || '00:00'));
        const dateTimeB = new Date(b.date + ' ' + (b.time || '00:00'));
        return dateTimeB - dateTimeA;
      });
  };

  const getCategoryTotals = () => {
    const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(selectedMonth) && exp.category !== 'General');
    const categoryTotals = {};
    
    monthlyExpenses.forEach(expense => {
      const allCategories = Object.keys(categories).length > 0 ? Object.keys(categories) : [];
      const finalCategories = [...allCategories, 'Others'];
      const category = expense.category && finalCategories.includes(expense.category) ? expense.category : 'Others';
      categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
    });
    
    return Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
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

  const getMonthlyInvestmentData = () => {
    const monthlyInvestments = investments.filter(inv => inv.date.startsWith(selectedMonth));
    
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const dailyTotals = Array(daysInMonth).fill(0);
    
    monthlyInvestments.forEach(investment => {
      const day = parseInt(investment.date.split('-')[2]) - 1;
      dailyTotals[day] += investment.amount;
    });
    
    return {
      labels: Array.from({length: daysInMonth}, (_, i) => i + 1),
      datasets: [
        {
          label: 'Daily Investments',
          data: dailyTotals,
          borderColor: '#10b981',
          backgroundColor: '#10b98120',
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const getYearlyInvestmentData = () => {
    const yearlyInvestments = investments.filter(inv => inv.date.startsWith(selectedYear.toString()));
    
    const monthlyTotals = Array(12).fill(0);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    yearlyInvestments.forEach(investment => {
      const month = parseInt(investment.date.split('-')[1]) - 1;
      monthlyTotals[month] += investment.amount;
    });
    
    return {
      labels: monthNames,
      datasets: [
        {
          label: 'Monthly Investments',
          data: monthlyTotals,
          borderColor: '#10b981',
          backgroundColor: '#10b98120',
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const getMonthlyInvestments = () => {
    return investments.filter(inv => inv.date.startsWith(selectedMonth))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const getTopYearlyInvestments = () => {
    return investments.filter(inv => inv.date.startsWith(selectedYear.toString()))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);
  };

  const getChartOptions = (xAxisTitle, showLegend = false) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        labels: {
          color: darkMode ? '#94a3b8' : '#64748b',
          usePointStyle: true,
          padding: 20,
        },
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
    { id: 'investment-monthly', label: 'Investment Monthly' },
    { id: 'investment-yearly', label: 'Investment Yearly' }
  ];

  return (
    <div className={`expenses ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`expenses-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="expenses-header">
          <div className="header-left">
            <h1 className="expenses-title">Expenses & Investment</h1>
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
                  <Line data={getMonthlyLineData()} options={getChartOptions('Day of Month', false)} />
                </div>
              </div>
              
              <div className="chart-section">
                <div className="chart-header">
                  <h3>Daily Expenses by Category</h3>
                </div>
                <div className="chart-container category-line-chart">
                  <Line data={getCategoryLineData()} options={getChartOptions('Day of Month', true)} />
                </div>
              </div>
              
              <div className="expense-table">
                <h4>Last 7 Days Expenses</h4>
                <div className="table-container">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Reason</th>
                        <th>Category</th>
                        <th>Subcategory</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getLast7DaysExpenses().map((expense, index) => (
                        <tr key={expense.id || index}>
                          <td>{new Date(expense.date).toLocaleDateString()}</td>
                          <td>{expense.time || 'N/A'}</td>
                          <td>{expense.reason || expense.baseCategory || 'N/A'}</td>
                          <td>{expense.category || 'N/A'}</td>
                          <td>{expense.subcategory || 'N/A'}</td>
                          <td className="amount-cell" style={{ color: numberColor }}>₹{expense.amount ? expense.amount.toLocaleString() : '0'}</td>
                        </tr>
                      ))}
                      {getLast7DaysExpenses().length === 0 && (
                        <tr>
                          <td colSpan="6" className="no-data">No expenses found in the last 7 days</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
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
                  <Line data={getYearlyLineData()} options={getChartOptions('Month', false)} />
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'investment-monthly' && (
            <div className="monthly-investments">
              <div className="chart-section">
                <div className="chart-header">
                  <h3>Monthly Investment Trend</h3>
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
                  <Line data={getMonthlyInvestmentData()} options={getChartOptions('Day of Month', false)} />
                </div>
              </div>
              
              <div className="investment-table">
                <h4>Monthly Investment Records</h4>
                <div className="table-container">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Goal</th>
                        <th>Type</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getMonthlyInvestments().map((investment, index) => (
                        <tr key={index}>
                          <td>{new Date(investment.date).toLocaleDateString()}</td>
                          <td>{investment.goalName}</td>
                          <td><span className="type-badge">{investment.goalType}</span></td>
                          <td className="amount-cell" style={{ color: numberColor }}>₹{investment.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                      {getMonthlyInvestments().length === 0 && (
                        <tr>
                          <td colSpan="4" className="no-data">No investments found for this month</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'investment-yearly' && (
            <div className="yearly-investments">
              <div className="chart-section">
                <div className="chart-header">
                  <h3>Yearly Investment Trend</h3>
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
                  <Line data={getYearlyInvestmentData()} options={getChartOptions('Month', false)} />
                </div>
              </div>
              
              <div className="investment-table">
                <h4>Top 10 Biggest Investments of the Year</h4>
                <div className="table-container">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Date</th>
                        <th>Goal</th>
                        <th>Type</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getTopYearlyInvestments().map((investment, index) => (
                        <tr key={index}>
                          <td className="rank-cell">#{index + 1}</td>
                          <td>{new Date(investment.date).toLocaleDateString()}</td>
                          <td>{investment.goalName}</td>
                          <td><span className="type-badge">{investment.goalType}</span></td>
                          <td className="amount-cell" style={{ color: numberColor }}>₹{investment.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                      {getTopYearlyInvestments().length === 0 && (
                        <tr>
                          <td colSpan="5" className="no-data">No investments found for this year</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Expenses;