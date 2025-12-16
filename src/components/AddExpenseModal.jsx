import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { collection, addDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import './AddExpenseModal.css';

const AddExpenseModal = ({ isOpen, onClose, onExpenseAdded }) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [baseCategory, setBaseCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState({});
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [showNewSubcategoryModal, setShowNewSubcategoryModal] = useState(false);
  const [showNewBaseCategoryModal, setShowNewBaseCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubcategoryName, setNewSubcategoryName] = useState('');
  const [newBaseCategoryName, setNewBaseCategoryName] = useState('');
  const [selectedCategoryForNewSub, setSelectedCategoryForNewSub] = useState('');
  const [selectedSubForNewBase, setSelectedSubForNewBase] = useState('');
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) return;

    const categoriesRef = doc(db, 'categories', currentUser.uid);
    const unsubscribe = onSnapshot(categoriesRef, (doc) => {
      if (doc.exists()) {
        setCategories(doc.data());
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Get all main categories from Firestore (Food & Drinks, Transport, etc.)
  const getAllCategories = () => {
    if (!categories || Object.keys(categories).length === 0) return [];
    return Object.keys(categories).sort();
  };

  // Get subcategories for selected category (Fast Food, Food Delivery, etc.)
  const getSubcategoriesForCategory = (selectedCategory) => {
    if (!categories || !selectedCategory || !categories[selectedCategory]) return [];
    return Object.keys(categories[selectedCategory]).sort();
  };

  // Get base categories for selected category and subcategory (KFC, McDonald's, etc.)
  const getBaseCategoriesForSubcategory = (selectedCategory, selectedSubcategory) => {
    if (!categories || !selectedCategory || !selectedSubcategory || 
        !categories[selectedCategory] || !categories[selectedCategory][selectedSubcategory]) return [];
    return categories[selectedCategory][selectedSubcategory].sort();
  };



  const handleCategoryChange = (value) => {
    if (value === 'NEW') {
      setShowNewCategoryModal(true);
      return;
    }
    setCategory(value);
    setSubcategory(''); // Reset subcategory when category changes
    setBaseCategory(''); // Reset base category when category changes
  };

  const handleSubcategoryChange = (value) => {
    if (value === 'NEW') {
      setSelectedCategoryForNewSub(category);
      setShowNewSubcategoryModal(true);
      return;
    }
    setSubcategory(value);
    setBaseCategory(''); // Reset base category when subcategory changes
  };

  const handleBaseCategoryChange = (value) => {
    if (value === 'NEW') {
      setShowNewBaseCategoryModal(true);
      return;
    }
    setBaseCategory(value);
  };

  const createNewCategory = async () => {
    if (!newCategoryName.trim()) return;
    
    try {
      const updatedCategories = { ...categories };
      updatedCategories[newCategoryName.trim()] = {};
      
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, updatedCategories);
      
      setCategory(newCategoryName.trim());
      setNewCategoryName('');
      setShowNewCategoryModal(false);
    } catch (error) {
      console.error('Error creating category:', error);
    }
  };

  const createNewSubcategory = async () => {
    if (!newSubcategoryName.trim() || !selectedCategoryForNewSub) return;
    
    try {
      const updatedCategories = { ...categories };
      if (!updatedCategories[selectedCategoryForNewSub]) {
        updatedCategories[selectedCategoryForNewSub] = {};
      }
      updatedCategories[selectedCategoryForNewSub][newSubcategoryName.trim()] = [];
      
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, updatedCategories);
      
      setSubcategory(newSubcategoryName.trim());
      setBaseCategory(''); // Reset base category
      setNewSubcategoryName('');
      setSelectedCategoryForNewSub('');
      setShowNewSubcategoryModal(false);
    } catch (error) {
      console.error('Error creating subcategory:', error);
    }
  };

  const createNewBaseCategory = async () => {
    if (!newBaseCategoryName.trim() || !category || !subcategory) return;
    
    try {
      const updatedCategories = { ...categories };
      if (!updatedCategories[category]) {
        updatedCategories[category] = {};
      }
      if (!updatedCategories[category][subcategory]) {
        updatedCategories[category][subcategory] = [];
      }
      updatedCategories[category][subcategory].push(newBaseCategoryName.trim());
      
      const categoriesRef = doc(db, 'categories', currentUser.uid);
      await setDoc(categoriesRef, updatedCategories);
      
      setBaseCategory(newBaseCategoryName.trim());
      setNewBaseCategoryName('');
      setShowNewBaseCategoryModal(false);
    } catch (error) {
      console.error('Error creating base category:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !category || !subcategory || !baseCategory) return;

    setLoading(true);
    try {
      const expenseData = {
        amount: parseFloat(amount),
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
          <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1rem' }}>
            Select Category → Subcategory → Base Category (e.g., Food & Drinks → Fast Food → KFC)
          </p>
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
              <option value="NEW">+ New Category</option>
            </select>
          </div>
          
          {category && category !== 'NEW' && (
            <div className="form-group">
              <label>Subcategory</label>
              <select
                value={subcategory}
                onChange={(e) => handleSubcategoryChange(e.target.value)}
                required
              >
                <option value="">Select Subcategory</option>
                {getSubcategoriesForCategory(category).map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
                <option value="NEW">+ New Subcategory</option>
              </select>
            </div>
          )}
          
          {subcategory && subcategory !== 'NEW' && (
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
                <option value="NEW">+ New Base Category</option>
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
      
      {showNewCategoryModal && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Create New Category</h3>
              <button onClick={() => setShowNewCategoryModal(false)} className="close-btn">
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <div className="form-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter category name"
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button 
                  onClick={() => setShowNewCategoryModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button onClick={createNewCategory} className="btn-submit">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showNewSubcategoryModal && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Create New Subcategory</h3>
              <button onClick={() => setShowNewSubcategoryModal(false)} className="close-btn">
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1rem' }}>
                Adding to: {selectedCategoryForNewSub}
              </p>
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
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button 
                  onClick={() => setShowNewSubcategoryModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button onClick={createNewSubcategory} className="btn-submit">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showNewBaseCategoryModal && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Create New Base Category</h3>
              <button onClick={() => setShowNewBaseCategoryModal(false)} className="close-btn">
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1rem' }}>
                Adding to: {category} → {subcategory}
              </p>
              <div className="form-group">
                <label>Base Category Name</label>
                <input
                  type="text"
                  value={newBaseCategoryName}
                  onChange={(e) => setNewBaseCategoryName(e.target.value)}
                  placeholder="Enter base category name"
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button 
                  onClick={() => setShowNewBaseCategoryModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button onClick={createNewBaseCategory} className="btn-submit">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddExpenseModal;