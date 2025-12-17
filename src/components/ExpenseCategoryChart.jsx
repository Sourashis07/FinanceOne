import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { ChevronDown } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import './ExpenseCategoryChart.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const ExpenseCategoryChart = ({ expenses, darkMode, graphLineColor = '#3b82f6' }) => {
  const [timeFilter, setTimeFilter] = useState('today');
  const [showDropdown, setShowDropdown] = useState(false);

  const getFilteredExpenses = () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    switch (timeFilter) {
      case 'today':
        return expenses.filter(exp => exp.date === today);
      case 'week':
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
        return expenses.filter(exp => {
          const expDate = new Date(exp.date);
          return expDate >= weekStart && expDate <= weekEnd;
        });
      case 'month':
        const thisMonth = new Date().toISOString().slice(0, 7);
        return expenses.filter(exp => exp.date.startsWith(thisMonth));
      default:
        return expenses;
    }
  };

  const getCategoryData = () => {
    const filteredExpenses = getFilteredExpenses();
    const categoryTotals = {};

    filteredExpenses.forEach(expense => {
      // Use the main category (Food & Drinks, Entertainment, etc.)
      const category = expense.category || 'Others';
      categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
    });

    // Sort categories by amount (highest first)
    const sortedEntries = Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 6); // Show top 6 categories

    const categories = sortedEntries.map(([category]) => category);
    const amounts = sortedEntries.map(([, amount]) => amount);

    return {
      labels: categories,
      datasets: [
        {
          label: 'Amount Spent (₹)',
          data: amounts,
          backgroundColor: `${graphLineColor}${darkMode ? 'CC' : '99'}`,
          borderColor: graphLineColor,
          borderWidth: 1,
        },
      ],
    };
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
    },
    scales: {
      x: {
        ticks: {
          color: darkMode ? '#94a3b8' : '#64748b',
        },
        grid: {
          display: false,
        }
      },
      y: {
        beginAtZero: true,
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
    elements: {
      bar: {
        borderWidth: 1,
        borderRadius: 4,
        maxBarThickness: 30,
      }
    }
  };

  const timeOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' }
  ];

  return (
    <div className="category-chart-container">
      <div className="chart-header">
        <h3>Expense Categories</h3>
        <div className="dropdown-container">
          <button 
            className="dropdown-trigger"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            {timeOptions.find(opt => opt.value === timeFilter)?.label}
            <ChevronDown size={16} />
          </button>
          {showDropdown && (
            <div className="dropdown-menu">
              {timeOptions.map(option => (
                <button
                  key={option.value}
                  className={`dropdown-item ${timeFilter === option.value ? 'active' : ''}`}
                  onClick={() => {
                    setTimeFilter(option.value);
                    setShowDropdown(false);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="chart-wrapper">
        <Bar data={getCategoryData()} options={options} />
      </div>
    </div>
  );
};

export default ExpenseCategoryChart;