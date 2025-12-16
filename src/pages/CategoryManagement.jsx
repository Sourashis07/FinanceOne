import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Tags, Plus, Plane, Wallet, X, ArrowLeft } from 'lucide-react';
import { collection, doc, setDoc, onSnapshot, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { defaultCategories } from '../utils/categoryData';
import Sidebar from '../components/Sidebar';
import './CategoryManagement.css';

const CategoryManagement = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [newCategory, setNewCategory] = useState({ header: '', subCategory: '', baseCategory: '', color: '#3b82f6' });
  const [currentView, setCurrentView] = useState('main');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [categories, setCategories] = useState({});
  const [showRestoreButton, setShowRestoreButton] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [showSpendingSidebar, setShowSpendingSidebar] = useState(false);
  const [spendingLimits, setSpendingLimits] = useState({});
  const [currentSpendingLimits, setCurrentSpendingLimits] = useState({
    timePeriod: 'monthly',
    categoryLimit: '',
    subcategoryLimits: {},
    selectedMonth: new Date().toISOString().slice(0, 7),
    selectedWeek: '',
    customStartDate: '',
    customEndDate: ''
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteSubcategory, setDeleteSubcategory] = useState(null);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [selectedBaseCategories, setSelectedBaseCategories] = useState([]);
  const [targetCategory, setTargetCategory] = useState(null);
  const [targetSubCategory, setTargetSubCategory] = useState(null);
  const [showDropdown, setShowDropdown] = useState(null);
  const [showManageDropdown, setShowManageDropdown] = useState(false);
  const [showAddSubcategoryModal, setShowAddSubcategoryModal] = useState(false);
  const [newSubcategoryName, setNewSubcategoryName] = useState('');
  const [moveWithoutDelete, setMoveWithoutDelete] = useState(false);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    const categoriesRef = doc(db, 'categories', currentUser.uid);
    
    const unsubscribe = onSnapshot(categoriesRef, async (doc) => {
      if (doc.exists()) {
        const existingCategories = doc.data().categories || {};
        setCategories(existingCategories);
      } else {
        // Only initialize with defaults if no document exists
        try {
          await setDoc(categoriesRef, { categories: defaultCategories });
          setCategories(defaultCategories);
          console.log('Categories initialized with default data');
        } catch (error) {
          console.error('Error initializing categories:', error);
          setCategories(defaultCategories);
        }
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const settingsRef = doc(db, 'settings', currentUser.uid);
    const unsubscribe = onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        const settings = doc.data();
        setShowRestoreButton(settings.categoryRestoreToggle || false);
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const spendingLimitsRef = doc(db, 'spendingLimits', currentUser.uid);
    const unsubscribe = onSnapshot(spendingLimitsRef, (doc) => {
      if (doc.exists()) {
        setSpendingLimits(doc.data().limits || {});
      }
    });

    return () => unsubscribe();
  }, [currentUser]);



  useEffect(() => {
    if (!currentUser) return;

    const userPrefsRef = doc(db, 'userPreferences', currentUser.uid);
    const unsubscribe = onSnapshot(userPrefsRef, (doc) => {
      if (doc.exists()) {
        const prefs = doc.data();
        setDarkMode(prefs.darkMode ?? true);
      } else {
        // Initialize with default theme preference
        setDoc(userPrefsRef, { darkMode: true }, { merge: true });
      }
      setThemeLoaded(true);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (selectedCategory && spendingLimits[selectedCategory]) {
      setCurrentSpendingLimits({
        ...spendingLimits[selectedCategory],
        selectedMonth: spendingLimits[selectedCategory].selectedMonth || new Date().toISOString().slice(0, 7),
        selectedWeek: spendingLimits[selectedCategory].selectedWeek || '',
        customStartDate: spendingLimits[selectedCategory].customStartDate || '',
        customEndDate: spendingLimits[selectedCategory].customEndDate || ''
      });
    } else {
      setCurrentSpendingLimits({
        timePeriod: 'monthly',
        categoryLimit: '',
        subcategoryLimits: {},
        selectedMonth: new Date().toISOString().slice(0, 7),
        selectedWeek: '',
        customStartDate: '',
        customEndDate: ''
      });
    }
  }, [selectedCategory, spendingLimits]);

  const handleAddCategory = async () => {
    if (!currentUser || !newCategory.header || !newCategory.subCategory || !newCategory.baseCategory) return;

    const updatedCategories = {
      ...categories,
      [newCategory.header]: {
        color: newCategory.color,
        subcategories: {
          [newCategory.subCategory]: [newCategory.baseCategory]
        }
      }
    };

    try {
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, { categories: updatedCategories });
      setNewCategory({ header: '', subCategory: '', baseCategory: '', color: '#3b82f6' });
      setShowModal(false);
    } catch (error) {
      console.error('Error adding category:', error);
    }
  };

  const handleManageCategory = (categoryName) => {
    setSelectedCategory(categoryName);
    setCurrentView('subcategories');
  };

  const handleSubCategoryClick = (subCategoryName) => {
    setSelectedSubCategory(subCategoryName);
    setCurrentView('basecategories');
  };

  const addSubCategory = async (newSubCategory) => {
    if (!currentUser || !newSubCategory || !selectedCategory) return;

    const updatedCategories = {
      ...categories,
      [selectedCategory]: {
        ...categories[selectedCategory],
        subcategories: {
          ...categories[selectedCategory].subcategories,
          [newSubCategory]: []
        }
      }
    };

    try {
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, { categories: updatedCategories });
    } catch (error) {
      console.error('Error adding subcategory:', error);
    }
  };

  const addBaseCategory = async (newBaseCategory) => {
    if (!currentUser || !newBaseCategory || !selectedCategory || !selectedSubCategory) return;

    const updatedCategories = {
      ...categories,
      [selectedCategory]: {
        ...categories[selectedCategory],
        subcategories: {
          ...categories[selectedCategory].subcategories,
          [selectedSubCategory]: [...(categories[selectedCategory].subcategories[selectedSubCategory] || []), newBaseCategory]
        }
      }
    };

    try {
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, { categories: updatedCategories });
    } catch (error) {
      console.error('Error adding base category:', error);
    }
  };

  const handleRestoreCategories = async () => {
    if (!currentUser) return;
    
    try {
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, { categories: defaultCategories });
      setShowWarningModal(false);
      console.log('Categories restored to default');
    } catch (error) {
      console.error('Error restoring categories:', error);
    }
  };

  const getWeeksInMonth = (year, month) => {
    const weeks = [];
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    let currentWeek = 1;
    let currentDate = new Date(firstDay);
    
    while (currentDate <= lastDay) {
      const weekStart = new Date(currentDate);
      const weekEnd = new Date(currentDate);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      if (weekEnd > lastDay) {
        weekEnd.setTime(lastDay.getTime());
      }
      
      weeks.push({
        value: `${weekStart.getDate()}-${weekEnd.getDate()}`,
        label: `Week ${currentWeek}: ${weekStart.getDate()}-${weekEnd.getDate()}`
      });
      
      currentDate.setDate(currentDate.getDate() + 7);
      currentWeek++;
    }
    
    return weeks;
  };

  const handleSaveSpendingLimits = async () => {
    if (!currentUser || !selectedCategory) return;

    try {
      const updatedLimits = {
        ...spendingLimits,
        [selectedCategory]: currentSpendingLimits
      };

      const spendingLimitsRef = doc(db, 'spendingLimits', currentUser.uid);
      await setDoc(spendingLimitsRef, { limits: updatedLimits });
      
      console.log('Spending limits saved successfully');
      setShowSpendingSidebar(false);
    } catch (error) {
      console.error('Error saving spending limits:', error);
    }
  };

  const renderMainView = () => (
    <div className="boarding-passes">
      {Object.entries(categories).map(([name, data], index) => (
        <motion.div
          key={name}
          className="boarding-pass"
          whileHover={{ scale: 1.02, y: -5 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          onClick={() => handleManageCategory(name)}
        >
          <div className="pass-border" style={{ backgroundColor: data.color }}></div>
          
          <div className="pass-content">
            <div className="pass-header">
              <div className="airline-info">
                <Wallet size={20} className="airline-icon" />
                <span className="airline-name">FinanceOne</span>
              </div>
              <div className="flight-number">FO{(index + 1).toString().padStart(3, '0')}</div>
            </div>
            
            <div className="flight-route">
              <div className="departure">
                <div className="location-code">YWL</div>
                <div className="location-name">Your Wallet</div>
                <div className="time">Departure</div>
              </div>
              
              <div className="flight-path">
                <Plane size={24} className="plane-icon" style={{ color: data.color }} />
                <div className="flight-line"></div>
              </div>
              
              <div className="arrival">
                <div className="location-code">{name.split(' ').map(word => word[0]).join('').toUpperCase()}</div>
                <div className="location-name">{name}</div>
                <div className="time">Arrival</div>
              </div>
            </div>
            
            <div className="pass-details">
              <div className="services">
                <div className="services-title">Services Included:</div>
                <div className="services-list">
                  {Object.keys(data.subcategories || {}).slice(0, 3).map((service, idx) => (
                    <span key={idx} className="service-item">{service}</span>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="pass-footer">
              <div className="seat-info">
                <span className="label">Category</span>
                <span className="value">{name}</span>
                {spendingLimits[name]?.categoryLimit && (
                  <div className="limit-badge">Limit: ₹{spendingLimits[name].categoryLimit}</div>
                )}
              </div>
              <div className="gate-info">
                <span className="label">Items</span>
                <span className="value">{Object.keys(data.subcategories || {}).length}</span>
              </div>
              <div className="boarding-time">
                <span className="label">Status</span>
                <span className="value active">Active</span>
              </div>
            </div>
          </div>
          
          <div className="pass-stub">
            <div className="stub-content">
              <div className="stub-text">
                <div className="stub-category">{name}</div>
                <div className="stub-code">FO{(index + 1).toString().padStart(3, '0')}</div>
              </div>
              <button className="manage-btn" onClick={(e) => { e.stopPropagation(); handleManageCategory(name); }}>
                <Plus size={16} />
                Manage
              </button>
            </div>
          </div>
        </motion.div>
      ))}
      
      <motion.div
        className="boarding-pass add-category-pass"
        whileHover={{ scale: 1.02, y: -5 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        onClick={() => setShowModal(true)}
      >
        <div className="pass-border" style={{ backgroundColor: '#6b7280' }}></div>
        
        <div className="pass-content add-content">
          <div className="add-icon">
            <Plus size={48} />
          </div>
          <div className="add-text">
            <h3>Add New Category</h3>
            <p>Create a new expense category</p>
          </div>
        </div>
        
        <div className="pass-stub">
          <div className="stub-content">
            <Plus size={24} />
          </div>
        </div>
      </motion.div>
    </div>
  );

  const renderSubCategoriesView = () => (
    <div className={`subcategory-layout ${showSpendingSidebar ? 'sidebar-open' : ''}`}>
      <div className="list-view-with-sidebar">
        <div className="list-header">
          <button className="circular-back-btn" onClick={() => setCurrentView('main')}>
            <ArrowLeft size={20} />
          </button>
          <h2>{selectedCategory} - Subcategories</h2>
          <div className="manage-dropdown-container">
            <button 
              className="manage-btn-new" 
              onClick={() => setShowManageDropdown(!showManageDropdown)}
            >
              <div className="manage-btn-line"></div>
              <div className="manage-btn-line"></div>
              <div className="manage-btn-line"></div>
            </button>
            {showManageDropdown && (
              <div className="manage-dropdown">
                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowSpendingSidebar(true);
                    setShowManageDropdown(false);
                  }}
                >
                  Spending Limits
                </button>
                <button 
                  className="dropdown-item"
                  onClick={() => {
                    setShowAddSubcategoryModal(true);
                    setShowManageDropdown(false);
                  }}
                >
                  Add Subcategory
                </button>
              </div>
            )}
          </div>
        </div>
        
        <div className="list-container">
          {Object.keys(categories[selectedCategory]?.subcategories || {}).map((subCat, index) => (
            <motion.div
              key={subCat}
              className="list-item subcategory-item"
              whileHover={{ x: 5 }}
            >
              <div className="item-main" onClick={() => handleSubCategoryClick(subCat)}>
                <span className="list-item-name">{subCat}</span>
                <div className="list-item-info">
                  <span className="item-count">{categories[selectedCategory].subcategories[subCat].length} items</span>
                  <ArrowLeft size={16} className="arrow-right" />
                </div>
              </div>
              <div className="subcategory-menu">
                <button 
                  className="menu-dots-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDropdown(showDropdown === subCat ? null : subCat);
                  }}
                >
                  ⋮
                </button>
                {showDropdown === subCat && (
                  <div className={`dropdown-menu ${index >= Object.keys(categories[selectedCategory]?.subcategories || {}).length - 2 ? 'bottom' : ''}`}>
                    <button 
                      className="dropdown-item"
                      onClick={() => {
                        setDeleteSubcategory(subCat);
                        setShowDeleteModal(true);
                        setShowDropdown(null);
                      }}
                    >
                      Delete Subcategory
                    </button>
                    <button 
                      className="dropdown-item"
                      onClick={() => {
                        setDeleteSubcategory(subCat);
                        setSelectedBaseCategories([]);
                        setMoveWithoutDelete(true);
                        setShowMoveModal(true);
                        setShowDropdown(null);
                      }}
                    >
                      Move Base Categories
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      
      <div className={`spending-sidebar-overlay ${showSpendingSidebar ? 'open' : ''}`}>
        <div className="spending-sidebar">
            <div className="sidebar-header">
              <h3>Spending Limits - {selectedCategory}</h3>
              <button className="close-sidebar" onClick={() => setShowSpendingSidebar(false)}>×</button>
            </div>
            
            <div className="spending-content">
              <div className="time-period">
                <label>Time Period:</label>
                <select 
                  value={currentSpendingLimits.timePeriod}
                  onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, timePeriod: e.target.value})}
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>
              
              {currentSpendingLimits.timePeriod === 'monthly' && (
                <div className="month-week-selection">
                  <label>Select Month:</label>
                  <input 
                    type="month" 
                    value={currentSpendingLimits.selectedMonth}
                    onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, selectedMonth: e.target.value})}
                  />
                </div>
              )}
              
              {currentSpendingLimits.timePeriod === 'weekly' && (
                <>
                  <div className="month-week-selection">
                    <label>Select Month:</label>
                    <input 
                      type="month" 
                      value={currentSpendingLimits.selectedMonth}
                      onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, selectedMonth: e.target.value})}
                    />
                  </div>
                  <div className="week-selection">
                    <label>Select Week:</label>
                    <select 
                      value={currentSpendingLimits.selectedWeek}
                      onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, selectedWeek: e.target.value})}
                    >
                      <option value="">Select a week</option>
                      {getWeeksInMonth(
                        new Date(currentSpendingLimits.selectedMonth).getFullYear(),
                        new Date(currentSpendingLimits.selectedMonth).getMonth()
                      ).map(week => (
                        <option key={week.value} value={week.value}>{week.label}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              
              {currentSpendingLimits.timePeriod === 'custom' && (
                <div className="date-selection">
                  <label>Custom Date Range:</label>
                  <div className="date-inputs">
                    <input 
                      type="date" 
                      placeholder="Start Date"
                      value={currentSpendingLimits.customStartDate}
                      onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, customStartDate: e.target.value})}
                    />
                    <input 
                      type="date" 
                      placeholder="End Date"
                      value={currentSpendingLimits.customEndDate}
                      onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, customEndDate: e.target.value})}
                    />
                  </div>
                </div>
              )}
              
              <div className="category-limit">
                <label>Category Limit (₹):</label>
                <input 
                  type="number" 
                  placeholder="Enter limit" 
                  value={currentSpendingLimits.categoryLimit}
                  onChange={(e) => setCurrentSpendingLimits({...currentSpendingLimits, categoryLimit: e.target.value})}
                />
              </div>
              
              <div className="subcategory-limits">
                <h4>Subcategory Limits:</h4>
                {Object.keys(categories[selectedCategory]?.subcategories || {}).map(subCat => (
                  <div key={subCat} className="subcategory-limit">
                    <label>{subCat}:</label>
                    <input 
                      type="number" 
                      placeholder="₹ 0" 
                      value={currentSpendingLimits.subcategoryLimits[subCat] || ''}
                      onChange={(e) => setCurrentSpendingLimits({
                        ...currentSpendingLimits,
                        subcategoryLimits: {
                          ...currentSpendingLimits.subcategoryLimits,
                          [subCat]: e.target.value
                        }
                      })}
                    />
                  </div>
                ))}
              </div>
              
              <button className="save-limits-btn" onClick={handleSaveSpendingLimits}>Save Limits</button>
            </div>
        </div>
      </div>
    </div>
  );

  const renderBaseCategoriesView = () => (
    <div className="list-view">
      <div className="list-header">
        <button className="circular-back-btn" onClick={() => setCurrentView('subcategories')}>
          <ArrowLeft size={20} />
        </button>
        <h2>{selectedSubCategory} - Base Categories</h2>
        <button className="add-btn" onClick={() => {
          const newBase = prompt('Enter new base category name:');
          if (newBase) addBaseCategory(newBase);
        }}>
          <Plus size={20} />
        </button>
      </div>
      
      <div className="list-container">
        {(categories[selectedCategory]?.subcategories[selectedSubCategory] || []).map((baseCat, index) => (
          <motion.div
            key={index}
            className="list-item base-item"
            whileHover={{ x: 5 }}
          >
            <span className="list-item-name">{baseCat}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`category-management ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`category-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="category-header">
          <div className="header-left">
            <h1 className="category-title">Category Management</h1>
          </div>
          
          <div className="header-actions">
            {showRestoreButton && (
              <button
                onClick={() => setShowWarningModal(true)}
                className="restore-btn"
                title="Restore Default Categories"
              >
                Restore Default Categories
              </button>
            )}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={async () => {
                const newDarkMode = !darkMode;
                setDarkMode(newDarkMode);
                
                if (currentUser) {
                  try {
                    const userPrefsRef = doc(db, 'userPreferences', currentUser.uid);
                    await setDoc(userPrefsRef, { darkMode: newDarkMode }, { merge: true });
                  } catch (error) {
                    console.error('Error saving theme preference:', error);
                  }
                }
              }}
              className="theme-btn"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </motion.button>
          </div>
        </header>

        <main className="category-main">
          {currentView === 'main' && renderMainView()}
          {currentView === 'subcategories' && renderSubCategoriesView()}
          {currentView === 'basecategories' && renderBaseCategoriesView()}
        </main>
        
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Add New Category</h2>
                <button className="close-btn" onClick={() => setShowModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="modal-body">
                <div className="form-group">
                  <label>Category Header</label>
                  <input
                    type="text"
                    value={newCategory.header}
                    onChange={(e) => setNewCategory({...newCategory, header: e.target.value})}
                    placeholder="e.g., Food & Drinks"
                  />
                </div>
                
                <div className="form-group">
                  <label>Sub Category</label>
                  <input
                    type="text"
                    value={newCategory.subCategory}
                    onChange={(e) => setNewCategory({...newCategory, subCategory: e.target.value})}
                    placeholder="e.g., Fast Food"
                  />
                </div>
                
                <div className="form-group">
                  <label>Base Category</label>
                  <input
                    type="text"
                    value={newCategory.baseCategory}
                    onChange={(e) => setNewCategory({...newCategory, baseCategory: e.target.value})}
                    placeholder="e.g., KFC"
                  />
                </div>
                
                <div className="form-group">
                  <label>Color</label>
                  <div className="color-options">
                    {['#ef4444', '#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899'].map(color => (
                      <button
                        key={color}
                        className={`color-btn ${newCategory.color === color ? 'active' : ''}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setNewCategory({...newCategory, color})}
                      />
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button className="cancel-btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="create-btn" onClick={handleAddCategory}>Create Category</button>
              </div>
            </motion.div>
          </div>
        )}
        
        {showWarningModal && (
          <div className="modal-overlay" onClick={() => setShowWarningModal(false)}>
            <motion.div
              className="modal-content warning-modal"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>⚠️ Warning: Restore Default Categories</h2>
                <button className="close-btn" onClick={() => setShowWarningModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="modal-body">
                <div className="warning-content">
                  <p><strong>This action will permanently delete all your custom categories and restore the default category structure.</strong></p>
                  
                  <div className="warning-details">
                    <h4>What will happen:</h4>
                    <ul>
                      <li>All custom categories you created will be deleted</li>
                      <li>All custom subcategories will be removed</li>
                      <li>All custom base categories will be erased</li>
                      <li>The system will restore 6 main categories with 200+ default items</li>
                    </ul>
                  </div>
                  
                  <div className="warning-note">
                    <p><strong>Note:</strong> This action cannot be undone. Make sure you want to proceed.</p>
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button className="cancel-btn" onClick={() => setShowWarningModal(false)}>Cancel</button>
                <button className="danger-btn" onClick={handleRestoreCategories}>Yes, Restore Defaults</button>
              </div>
            </motion.div>
          </div>
        )}
        
        {showDeleteModal && (
          <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Delete Subcategory: {deleteSubcategory}</h2>
                <button className="close-btn" onClick={() => setShowDeleteModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="modal-body">
                <p>This subcategory contains {categories[selectedCategory]?.subcategories[deleteSubcategory]?.length || 0} base categories.</p>
                <p>What would you like to do with them?</p>
              </div>
              
              <div className="modal-footer">
                <button className="cancel-btn" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button className="danger-btn" onClick={() => {
                  // Delete all base categories
                  const updatedCategories = {
                    ...categories,
                    [selectedCategory]: {
                      ...categories[selectedCategory],
                      subcategories: {
                        ...categories[selectedCategory].subcategories
                      }
                    }
                  };
                  delete updatedCategories[selectedCategory].subcategories[deleteSubcategory];
                  
                  const categoriesRef = doc(db, 'categories', currentUser.uid);
                  setDoc(categoriesRef, { categories: updatedCategories });
                  setShowDeleteModal(false);
                }}>Delete All</button>
                <button className="create-btn" onClick={() => {
                  setSelectedBaseCategories([]);
                  setMoveWithoutDelete(false);
                  setShowDeleteModal(false);
                  setShowMoveModal(true);
                }}>Move Categories</button>
              </div>
            </motion.div>
          </div>
        )}
        
        {showAddSubcategoryModal && (
          <div className="modal-overlay" onClick={() => setShowAddSubcategoryModal(false)}>
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Add New Subcategory</h2>
                <button className="close-btn" onClick={() => setShowAddSubcategoryModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="modal-body">
                <div className="form-group">
                  <label>Subcategory Name</label>
                  <input
                    type="text"
                    value={newSubcategoryName}
                    onChange={(e) => setNewSubcategoryName(e.target.value)}
                    placeholder="Enter subcategory name"
                    autoFocus
                  />
                </div>
              </div>
              
              <div className="modal-footer">
                <button className="cancel-btn" onClick={() => {
                  setShowAddSubcategoryModal(false);
                  setNewSubcategoryName('');
                }}>Cancel</button>
                <button 
                  className="create-btn" 
                  onClick={() => {
                    if (newSubcategoryName.trim()) {
                      addSubCategory(newSubcategoryName.trim());
                      setShowAddSubcategoryModal(false);
                      setNewSubcategoryName('');
                    }
                  }}
                  disabled={!newSubcategoryName.trim()}
                >
                  Add Subcategory
                </button>
              </div>
            </motion.div>
          </div>
        )}
        
        {showMoveModal && (
          <div className="move-modal-overlay">
            <div className="move-modal-content">
              <div className="move-header">
                <h2>Move Base Categories from {deleteSubcategory}</h2>
                <button className="close-btn" onClick={() => setShowMoveModal(false)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="move-body">
                <div className="move-left">
                  <div className="move-controls">
                    <h3>Categories to Move:</h3>
                    <div className="selection-controls">
                      <button 
                        className="select-all-btn"
                        onClick={() => {
                          const availableCategories = categories[selectedCategory]?.subcategories[deleteSubcategory] || [];
                          const allSelected = availableCategories.length > 0 && selectedBaseCategories.length === availableCategories.length;
                          if (allSelected) {
                            setSelectedBaseCategories([]);
                          } else {
                            setSelectedBaseCategories([...availableCategories]);
                          }
                        }}
                      >
                        {selectedBaseCategories.length === (categories[selectedCategory]?.subcategories[deleteSubcategory]?.length || 0) && selectedBaseCategories.length > 0 ? 'Deselect All' : 'Select All'}
                      </button>
                    </div>
                  </div>
                  <div className="base-categories-list">
                    {categories[selectedCategory]?.subcategories[deleteSubcategory]?.map((baseCat, index) => (
                      <div 
                        key={index} 
                        className={`base-category-item ${selectedBaseCategories.includes(baseCat) ? 'selected' : ''}`}
                        onClick={() => {
                          if (selectedBaseCategories.includes(baseCat)) {
                            setSelectedBaseCategories(selectedBaseCategories.filter(cat => cat !== baseCat));
                          } else {
                            setSelectedBaseCategories([...selectedBaseCategories, baseCat]);
                          }
                        }}
                      >
                        <input 
                          type="checkbox" 
                          checked={selectedBaseCategories.includes(baseCat)}
                          onChange={() => {}}
                        />
                        {baseCat}
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="move-right">
                  <h3>Select Destination:</h3>
                  <div className="destination-categories">
                    {Object.entries(categories).map(([catName, catData]) => (
                      <div key={catName} className="destination-category">
                        <h4 onClick={() => setTargetCategory(catName)}>
                          {catName} {targetCategory === catName ? '▼' : '▶'}
                        </h4>
                        {targetCategory === catName && (
                          <div className="destination-subcategories">
                            {Object.keys(catData.subcategories || {}).map(subCat => (
                              <div 
                                key={subCat} 
                                className={`destination-subcategory ${targetSubCategory === subCat ? 'selected' : ''}`}
                                onClick={() => setTargetSubCategory(subCat)}
                              >
                                {subCat}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="move-footer">
                <button className="cancel-btn" onClick={() => setShowMoveModal(false)}>Cancel</button>
                <button 
                  className="create-btn" 
                  disabled={!targetCategory || !targetSubCategory || selectedBaseCategories.length === 0}
                  onClick={async () => {
                    if (!targetCategory || !targetSubCategory || selectedBaseCategories.length === 0) {
                      alert('Please select categories to move and a destination.');
                      return;
                    }
                    
                    if (confirm(`Move ${selectedBaseCategories.length} selected categories to ${targetCategory} > ${targetSubCategory}?`)) {
                      try {
                        console.log('Moving categories:', {
                          from: `${selectedCategory} > ${deleteSubcategory}`,
                          to: `${targetCategory} > ${targetSubCategory}`,
                          categories: selectedBaseCategories
                        });
                        
                        const sourceCategories = categories[selectedCategory]?.subcategories[deleteSubcategory] || [];
                        const remainingCategories = sourceCategories.filter(
                          cat => !selectedBaseCategories.includes(cat)
                        );
                        
                        const targetCategories = categories[targetCategory]?.subcategories[targetSubCategory] || [];
                        const newTargetCategories = [...targetCategories, ...selectedBaseCategories];
                        
                        const updatedCategories = JSON.parse(JSON.stringify(categories));
                        
                        // Update target subcategory
                        if (!updatedCategories[targetCategory]) {
                          updatedCategories[targetCategory] = { subcategories: {} };
                        }
                        if (!updatedCategories[targetCategory].subcategories) {
                          updatedCategories[targetCategory].subcategories = {};
                        }
                        updatedCategories[targetCategory].subcategories[targetSubCategory] = newTargetCategories;
                        
                        // Update source subcategory
                        if (remainingCategories.length === 0 && !moveWithoutDelete) {
                          delete updatedCategories[selectedCategory].subcategories[deleteSubcategory];
                        } else {
                          updatedCategories[selectedCategory].subcategories[deleteSubcategory] = remainingCategories;
                        }
                        
                        console.log('Updated categories structure:', updatedCategories);
                        
                        const categoriesRef = doc(db, 'categories', currentUser.uid);
                        await setDoc(categoriesRef, { categories: updatedCategories }, { merge: false });
                        
                        console.log('Categories updated in Firestore');
                        
                        setShowMoveModal(false);
                        setSelectedBaseCategories([]);
                        setMoveWithoutDelete(false);
                        setTargetCategory(null);
                        setTargetSubCategory(null);
                        setDeleteSubcategory(null);
                      } catch (error) {
                        console.error('Error moving categories:', error);
                        alert('Failed to move categories. Please try again.');
                      }
                    }
                  }}
                >
                  Move Selected ({selectedBaseCategories.length})
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryManagement;