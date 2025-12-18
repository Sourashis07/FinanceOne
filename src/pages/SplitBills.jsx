import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Plus, Calculator, Users } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import './SplitBills.css';

const SplitBills = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('bill-split');
  const [splitData, setSplitData] = useState({
    reason: '',
    numPeople: 2,
    splitType: 'total', // 'total' or 'itemwise'
    totalAmount: '',
    tax: '',
    discount: '',
    includesTaxDiscount: false,
    people: ['Person 1', 'Person 2'],
    items: []
  });
  const [calculations, setCalculations] = useState(null);
  const [history, setHistory] = useState([]);

  const tabs = [
    { id: 'bill-split', label: 'Bill Split' },
    { id: 'ai-assisted', label: 'AI-assisted Splitting' }
  ];

  const handleInputChange = (field, value) => {
    setSplitData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'numPeople') {
      const newPeople = Array.from({ length: value }, (_, i) => `Person ${i + 1}`);
      setSplitData(prev => ({ ...prev, people: newPeople }));
    }
  };

  const addItem = () => {
    const newItem = {
      id: Date.now(),
      name: '',
      price: '',
      sharedBy: [],
      splitPercentage: {}
    };
    setSplitData(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
  };

  const updateItem = (itemId, field, value) => {
    setSplitData(prev => ({
      ...prev,
      items: prev.items.map(item => 
        item.id === itemId ? { ...item, [field]: value } : item
      )
    }));
  };

  const togglePersonForItem = (itemId, personIndex) => {
    setSplitData(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === itemId) {
          const sharedBy = item.sharedBy.includes(personIndex)
            ? item.sharedBy.filter(p => p !== personIndex)
            : [...item.sharedBy, personIndex];
          
          // Reset split percentages when people change
          const splitPercentage = {};
          sharedBy.forEach(p => {
            splitPercentage[p] = 100 / sharedBy.length;
          });
          
          return { ...item, sharedBy, splitPercentage };
        }
        return item;
      })
    }));
  };

  const calculateSplit = () => {
    if (splitData.splitType === 'total') {
      calculateTotalSplit();
    } else {
      calculateItemwiseSplit();
    }
  };

  const calculateTotalSplit = () => {
    let amount = parseFloat(splitData.totalAmount) || 0;
    const tax = parseFloat(splitData.tax) || 0;
    const discount = parseFloat(splitData.discount) || 0;
    
    if (!splitData.includesTaxDiscount) {
      amount = amount + tax - discount;
    }
    
    const perPerson = amount / splitData.numPeople;
    
    const result = {
      type: 'total',
      totalAmount: amount,
      perPerson,
      breakdown: splitData.people.map(person => ({
        name: person,
        amount: perPerson
      }))
    };
    
    setCalculations(result);
  };

  const calculateItemwiseSplit = () => {
    const tax = parseFloat(splitData.tax) || 0;
    const discount = parseFloat(splitData.discount) || 0;
    
    let subtotal = splitData.items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);
    
    if (!splitData.includesTaxDiscount) {
      subtotal = subtotal + tax - discount;
    }
    
    const personTotals = {};
    splitData.people.forEach((person, index) => {
      personTotals[index] = 0;
    });
    
    const itemBreakdown = splitData.items.map(item => {
      const itemPrice = parseFloat(item.price) || 0;
      const itemWithTaxDiscount = itemPrice * (subtotal / (subtotal - tax + discount));
      
      const itemSplit = {};
      item.sharedBy.forEach(personIndex => {
        const percentage = item.splitPercentage[personIndex] || 0;
        const amount = (itemWithTaxDiscount * percentage) / 100;
        itemSplit[personIndex] = amount;
        personTotals[personIndex] += amount;
      });
      
      return {
        name: item.name,
        price: itemPrice,
        split: itemSplit
      };
    });
    
    const result = {
      type: 'itemwise',
      totalAmount: subtotal,
      itemBreakdown,
      breakdown: splitData.people.map((person, index) => ({
        name: person,
        amount: personTotals[index] || 0
      }))
    };
    
    setCalculations(result);
  };

  const saveCalculation = () => {
    if (!calculations) return;
    
    const newHistory = {
      id: Date.now(),
      reason: splitData.reason,
      date: new Date().toISOString().split('T')[0],
      calculations,
      people: splitData.people,
      paid: splitData.people.reduce((acc, person, index) => {
        acc[index] = false;
        return acc;
      }, {})
    };
    
    setHistory(prev => [newHistory, ...prev]);
    
    // Reset form
    setSplitData({
      reason: '',
      numPeople: 2,
      splitType: 'total',
      totalAmount: '',
      tax: '',
      discount: '',
      includesTaxDiscount: false,
      people: ['Person 1', 'Person 2'],
      items: []
    });
    setCalculations(null);
  };

  const togglePaymentStatus = (historyId, personIndex) => {
    setHistory(prev => prev.map(item => {
      if (item.id === historyId) {
        return {
          ...item,
          paid: {
            ...item.paid,
            [personIndex]: !item.paid[personIndex]
          }
        };
      }
      return item;
    }));
  };

  return (
    <div className={`split-bills ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`split-bills-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="split-bills-header">
          <div className="header-left">
            <h1 className="split-bills-title">Split Bills</h1>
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

        <nav className="split-bills-nav">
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

        <main className="split-bills-main">
          {activeTab === 'bill-split' && (
            <div className="bill-split-container">
              <div className="split-form">
                <div className="form-section">
                  <h3>Bill Details</h3>
                  
                  <div className="form-group">
                    <label>Reason</label>
                    <input
                      type="text"
                      value={splitData.reason}
                      onChange={(e) => handleInputChange('reason', e.target.value)}
                      placeholder="e.g., Dinner at restaurant"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Number of People</label>
                    <input
                      type="number"
                      min="2"
                      value={splitData.numPeople}
                      onChange={(e) => handleInputChange('numPeople', parseInt(e.target.value) || 2)}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Split Type</label>
                    <select
                      value={splitData.splitType}
                      onChange={(e) => handleInputChange('splitType', e.target.value)}
                    >
                      <option value="total">Total Amount Split</option>
                      <option value="itemwise">Item-wise Split</option>
                    </select>
                  </div>
                </div>

                {splitData.splitType === 'total' ? (
                  <div className="form-section">
                    <h3>Amount Details</h3>
                    
                    <div className="form-group">
                      <label>Total Amount (₹)</label>
                      <input
                        type="number"
                        value={splitData.totalAmount}
                        onChange={(e) => handleInputChange('totalAmount', e.target.value)}
                        placeholder="Enter total amount"
                      />
                    </div>
                    
                    <div className="form-row">
                      <div className="form-group">
                        <label>Tax (₹)</label>
                        <input
                          type="number"
                          value={splitData.tax}
                          onChange={(e) => handleInputChange('tax', e.target.value)}
                          placeholder="0"
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Discount (₹)</label>
                        <input
                          type="number"
                          value={splitData.discount}
                          onChange={(e) => handleInputChange('discount', e.target.value)}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={splitData.includesTaxDiscount}
                          onChange={(e) => handleInputChange('includesTaxDiscount', e.target.checked)}
                        />
                        Amount already includes tax and discount
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="form-section">
                    <h3>Items & Tax/Discount</h3>
                    
                    <div className="form-row">
                      <div className="form-group">
                        <label>Tax (₹)</label>
                        <input
                          type="number"
                          value={splitData.tax}
                          onChange={(e) => handleInputChange('tax', e.target.value)}
                          placeholder="0"
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Discount (₹)</label>
                        <input
                          type="number"
                          value={splitData.discount}
                          onChange={(e) => handleInputChange('discount', e.target.value)}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    
                    <div className="items-section">
                      <div className="items-header">
                        <h4>Items</h4>
                        <button onClick={addItem} className="add-item-btn">
                          <Plus size={16} /> Add Item
                        </button>
                      </div>
                      
                      {splitData.items.map((item, itemIndex) => (
                        <div key={item.id} className="item-card">
                          <div className="item-details">
                            <input
                              type="text"
                              placeholder="Item name"
                              value={item.name}
                              onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                            />
                            <input
                              type="number"
                              placeholder="Price"
                              value={item.price}
                              onChange={(e) => updateItem(item.id, 'price', e.target.value)}
                            />
                          </div>
                          
                          <div className="item-people">
                            <h5>Who shared this item?</h5>
                            <div className="people-checkboxes">
                              {splitData.people.map((person, personIndex) => (
                                <label key={personIndex} className="person-checkbox">
                                  <input
                                    type="checkbox"
                                    checked={item.sharedBy.includes(personIndex)}
                                    onChange={() => togglePersonForItem(item.id, personIndex)}
                                  />
                                  {person}
                                </label>
                              ))}
                            </div>
                          </div>
                          
                          {item.sharedBy.length > 0 && (
                            <div className="split-percentages">
                              <h5>Split Percentage</h5>
                              {item.sharedBy.map(personIndex => (
                                <div key={personIndex} className="percentage-input">
                                  <label>{splitData.people[personIndex]}</label>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={item.splitPercentage[personIndex] || 0}
                                    onChange={(e) => {
                                      const newPercentages = { ...item.splitPercentage };
                                      newPercentages[personIndex] = parseFloat(e.target.value) || 0;
                                      updateItem(item.id, 'splitPercentage', newPercentages);
                                    }}
                                  />
                                  <span>%</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <button onClick={calculateSplit} className="calculate-btn">
                  <Calculator size={16} /> Calculate Split
                </button>
              </div>
              
              {calculations && (
                <div className="calculations-section">
                  <h3>Split Calculation</h3>
                  
                  <div className="calculation-summary">
                    <div className="total-amount">
                      Total Amount: ₹{calculations.totalAmount.toFixed(2)}
                    </div>
                    
                    <div className="person-amounts">
                      {calculations.breakdown.map((person, index) => (
                        <div key={index} className="person-amount">
                          <span className="person-name">{person.name}</span>
                          <span className="amount">₹{person.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    
                    {calculations.type === 'itemwise' && (
                      <div className="item-breakdown">
                        <h4>Item Breakdown</h4>
                        {calculations.itemBreakdown.map((item, index) => (
                          <div key={index} className="item-breakdown-card">
                            <div className="item-name">{item.name} - ₹{item.price}</div>
                            <div className="item-splits">
                              {Object.entries(item.split).map(([personIndex, amount]) => (
                                <span key={personIndex} className="item-split">
                                  {splitData.people[personIndex]}: ₹{amount.toFixed(2)}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <button onClick={saveCalculation} className="save-btn">
                    Save Calculation
                  </button>
                </div>
              )}
              
              {history.length > 0 && (
                <div className="history-section">
                  <h3>Past Calculations</h3>
                  
                  {history.map(item => (
                    <div key={item.id} className="history-item">
                      <div className="history-header">
                        <div className="history-info">
                          <h4>{item.reason}</h4>
                          <span className="history-date">{new Date(item.date).toLocaleDateString()}</span>
                        </div>
                        <div className="history-total">₹{item.calculations.totalAmount.toFixed(2)}</div>
                      </div>
                      
                      <div className="payment-status">
                        {item.people.map((person, personIndex) => (
                          <label key={personIndex} className="payment-checkbox">
                            <input
                              type="checkbox"
                              checked={item.paid[personIndex]}
                              onChange={() => togglePaymentStatus(item.id, personIndex)}
                            />
                            <span className={item.paid[personIndex] ? 'paid' : 'unpaid'}>
                              {person}: ₹{item.calculations.breakdown[personIndex].amount.toFixed(2)}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {activeTab === 'ai-assisted' && (
            <div className="ai-assisted-container">
              <div className="coming-soon">
                <h3>AI-assisted Splitting</h3>
                <p>Coming Soon! This feature will use AI to automatically detect and split bills from images.</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default SplitBills;