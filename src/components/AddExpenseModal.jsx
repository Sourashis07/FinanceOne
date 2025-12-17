import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { collection, addDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import './AddExpenseModal.css';

const AddExpenseModal = ({ isOpen, onClose, onExpenseAdded }) => {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [baseCategory, setBaseCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState({});
  const [showReasonDropdown, setShowReasonDropdown] = useState(false);
  const [filteredBaseCategories, setFilteredBaseCategories] = useState([]);
  const { currentUser } = useAuth();

  // Clear form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setAmount('');
      setReason('');
      setCategory('');
      setSubcategory('');
      setBaseCategory('');
      setDate(new Date().toISOString().split('T')[0]);
      setTime(new Date().toTimeString().slice(0, 5));
      setShowReasonDropdown(false);
      setFilteredBaseCategories([]);
    }
  }, [isOpen]);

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

  // Get all base categories with their hierarchy for search
  const getAllBaseCategoriesWithHierarchy = () => {
    const baseCategories = [];
    
    Object.entries(categories).forEach(([catName, catData]) => {
      if (catData.subcategories) {
        Object.entries(catData.subcategories).forEach(([subName, baseList]) => {
          if (Array.isArray(baseList)) {
            baseList.forEach(baseName => {
              baseCategories.push({
                baseCategory: baseName,
                subcategory: subName,
                category: catName
              });
            });
          }
        });
      }
    });
    
    return baseCategories;
  };

  // Filter base categories based on reason input
  const filterBaseCategories = (searchTerm) => {
    if (!searchTerm.trim()) return [];
    
    const allBaseCategories = getAllBaseCategoriesWithHierarchy();
    return allBaseCategories
      .filter(item => 
        item.baseCategory.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .slice(0, 10); // Limit to 10 results
  };

  // Get all main categories from Firestore
  const getAllCategories = () => {
    if (!categories || Object.keys(categories).length === 0) return [];
    return Object.keys(categories).sort();
  };

  // Get subcategories for selected category
  const getSubcategoriesForCategory = (selectedCategory) => {
    if (!categories || !selectedCategory || !categories[selectedCategory] || !categories[selectedCategory].subcategories) return [];
    return Object.keys(categories[selectedCategory].subcategories).sort();
  };

  // Get base categories for selected category and subcategory
  const getBaseCategoriesForSubcategory = (selectedCategory, selectedSubcategory) => {
    if (!categories || !selectedCategory || !selectedSubcategory || 
        !categories[selectedCategory] || 
        !categories[selectedCategory].subcategories || 
        !categories[selectedCategory].subcategories[selectedSubcategory]) return [];
    return categories[selectedCategory].subcategories[selectedSubcategory].sort();
  };



  const handleReasonChange = (value) => {
    setReason(value);
    
    if (value.trim()) {
      const filtered = filterBaseCategories(value);
      setFilteredBaseCategories(filtered);
      setShowReasonDropdown(filtered.length > 0);
    } else {
      setFilteredBaseCategories([]);
      setShowReasonDropdown(false);
    }
  };

  const handleReasonSelect = (item) => {
    setReason(item.baseCategory);
    setCategory(item.category);
    setSubcategory(item.subcategory);
    setBaseCategory(item.baseCategory);
    setShowReasonDropdown(false);
    setFilteredBaseCategories([]);
  };

  const handleCategoryChange = (value) => {
    setCategory(value);
    setSubcategory('');
    setBaseCategory('');
  };

  const handleSubcategoryChange = (value) => {
    setSubcategory(value);
    setBaseCategory('');
  };

  const handleBaseCategoryChange = (value) => {
    setBaseCategory(value);
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !reason || !category || !subcategory || !baseCategory) return;

    setLoading(true);
    try {
      const expenseData = {
        amount: parseFloat(amount),
        reason,
        category,
        subcategory,
        baseCategory,
        date,
        time,
        userId: currentUser.uid,
        createdAt: new Date()
      };

      const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
      await addDoc(expensesRef, expenseData);
      
      setAmount('');
      setReason('');
      setCategory('');
      setSubcategory('');
      setBaseCategory('');
      setDate(new Date().toISOString().split('T')[0]);
      setTime(new Date().toTimeString().slice(0, 5));
      
      onExpenseAdded();
      onClose();
    } catch (error) {
      console.error('Error adding expense:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="modal-content"
      >
        <div className="modal-header">
          <h2>Add Expense</h2>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="expense-form">
          <div className="form-group">
            <label>Amount (₹)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </div>
          
          <div className="form-group" style={{ position: 'relative' }}>
            <label>Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => handleReasonChange(e.target.value)}
              placeholder="Type reason (e.g., KFC, Netflix, Uber)"
              required
              onFocus={() => reason.trim() && setShowReasonDropdown(filteredBaseCategories.length > 0)}
              onBlur={() => setTimeout(() => setShowReasonDropdown(false), 200)}
            />
            {showReasonDropdown && filteredBaseCategories.length > 0 && (
              <div className="reason-dropdown">
                {filteredBaseCategories.map((item, index) => (
                  <div
                    key={index}
                    className="reason-dropdown-item"
                    onClick={() => handleReasonSelect(item)}
                  >
                    <div className="reason-item-name">{item.baseCategory}</div>
                    <div className="reason-item-path">{item.category} → {item.subcategory}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              required
            >
              <option value="">Select Category</option>
              {getAllCategories().map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          
          {category && (
            <div className="form-group">
              <label>Sub Category</label>
              <select
                value={subcategory}
                onChange={(e) => handleSubcategoryChange(e.target.value)}
                required
              >
                <option value="">Select Sub Category</option>
                {getSubcategoriesForCategory(category).map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          )}
          
          {subcategory && (
            <div className="form-group">
              <label>Base Category</label>
              <select
                value={baseCategory}
                onChange={(e) => handleBaseCategoryChange(e.target.value)}
                required
              >
                <option value="">Select Base Category</option>
                {getBaseCategoriesForSubcategory(category, subcategory).map(base => (
                  <option key={base} value={base}>{base}</option>
                ))}
              </select>
            </div>
          )}
          
          <div className="form-row">
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              />
            </div>
          </div>
          
          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </motion.div>
      

    </div>
  );
};

export default AddExpenseModal;