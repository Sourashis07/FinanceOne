import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { collection, addDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import './AddExpenseModal.css';

const AddRecurringModal = ({ isOpen, onClose, onRecurringAdded }) => {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [baseCategory, setBaseCategory] = useState('');
  const [recurringType, setRecurringType] = useState('monthly');
  const [recurringDate, setRecurringDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState({});
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!isOpen) {
      setAmount('');
      setReason('');
      setCategory('');
      setSubcategory('');
      setBaseCategory('');
      setRecurringType('monthly');
      setRecurringDate('');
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

  const getAllCategories = () => {
    if (!categories || Object.keys(categories).length === 0) return [];
    return Object.keys(categories).sort();
  };

  const getSubcategoriesForCategory = (selectedCategory) => {
    if (!categories || !selectedCategory || !categories[selectedCategory] || !categories[selectedCategory].subcategories) return [];
    return Object.keys(categories[selectedCategory].subcategories).sort();
  };

  const getBaseCategoriesForSubcategory = (selectedCategory, selectedSubcategory) => {
    if (!categories || !selectedCategory || !selectedSubcategory || 
        !categories[selectedCategory] || 
        !categories[selectedCategory].subcategories || 
        !categories[selectedCategory].subcategories[selectedSubcategory]) return [];
    return categories[selectedCategory].subcategories[selectedSubcategory].sort();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !reason || !category || !subcategory || !baseCategory || !recurringDate) return;

    setLoading(true);
    try {
      const recurringData = {
        amount: parseFloat(amount),
        reason,
        category,
        subcategory,
        baseCategory,
        recurringType,
        recurringDate,
        isActive: true,
        userId: currentUser.uid,
        createdAt: new Date()
      };

      const recurringRef = collection(db, 'recurringPayments', currentUser.uid, 'userRecurring');
      await addDoc(recurringRef, recurringData);
      
      onRecurringAdded();
      onClose();
    } catch (error) {
      console.error('Error adding recurring payment:', error);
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
          <h2>Add Recurring Payment</h2>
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
          
          <div className="form-group">
            <label>Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Netflix Subscription, Rent"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubcategory('');
                setBaseCategory('');
              }}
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
                onChange={(e) => {
                  setSubcategory(e.target.value);
                  setBaseCategory('');
                }}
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
                onChange={(e) => setBaseCategory(e.target.value)}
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
              <label>Recurring Type</label>
              <select
                value={recurringType}
                onChange={(e) => setRecurringType(e.target.value)}
                required
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>
                {recurringType === 'monthly' ? 'Date of Month (1-31)' :
                 recurringType === 'weekly' ? 'Day of Week (1-7)' :
                 'Date (MM-DD)'}
              </label>
              <input
                type={recurringType === 'yearly' ? 'text' : 'number'}
                value={recurringDate}
                onChange={(e) => setRecurringDate(e.target.value)}
                placeholder={
                  recurringType === 'monthly' ? 'e.g., 15' :
                  recurringType === 'weekly' ? '1=Mon, 7=Sun' :
                  'e.g., 03-15'
                }
                min={recurringType !== 'yearly' ? '1' : undefined}
                max={recurringType === 'monthly' ? '31' : recurringType === 'weekly' ? '7' : undefined}
                required
              />
            </div>
          </div>
          
          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? 'Adding...' : 'Add Recurring Payment'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default AddRecurringModal;