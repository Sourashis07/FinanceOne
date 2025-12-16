import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import './AddExpenseModal.css';

const AddExpenseModal = ({ isOpen, onClose, onExpenseAdded }) => {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();

  const categorizeExpense = (reason) => {
    const reasonLower = reason.toLowerCase();
    
    // Food & Drinks
    if (reasonLower.includes('kfc') || reasonLower.includes('mcdonald') || reasonLower.includes('burger king')) {
      return { main: 'Food & Drinks', sub: 'Fast Food Chain', brand: reason };
    }
    if (reasonLower.includes('starbucks') || reasonLower.includes('coffee') || reasonLower.includes('cafe')) {
      return { main: 'Food & Drinks', sub: 'Coffee & Beverages', brand: reason };
    }
    if (reasonLower.includes('restaurant') || reasonLower.includes('dining') || reasonLower.includes('food')) {
      return { main: 'Food & Drinks', sub: 'Restaurant', brand: reason };
    }
    
    // Transportation
    if (reasonLower.includes('uber') || reasonLower.includes('ola') || reasonLower.includes('taxi')) {
      return { main: 'Transportation', sub: 'Ride Sharing', brand: reason };
    }
    if (reasonLower.includes('petrol') || reasonLower.includes('fuel') || reasonLower.includes('gas')) {
      return { main: 'Transportation', sub: 'Fuel', brand: reason };
    }
    
    // Entertainment
    if (reasonLower.includes('netflix') || reasonLower.includes('amazon prime') || reasonLower.includes('disney')) {
      return { main: 'Entertainment', sub: 'Streaming Services', brand: reason };
    }
    if (reasonLower.includes('movie') || reasonLower.includes('cinema')) {
      return { main: 'Entertainment', sub: 'Movies', brand: reason };
    }
    
    // Shopping
    if (reasonLower.includes('amazon') || reasonLower.includes('flipkart') || reasonLower.includes('shopping')) {
      return { main: 'Shopping', sub: 'Online Shopping', brand: reason };
    }
    
    // Default
    return { main: 'Others', sub: 'Miscellaneous', brand: reason };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !reason) return;

    setLoading(true);
    try {
      const category = categorizeExpense(reason);
      const expenseData = {
        amount: parseFloat(amount),
        reason,
        date,
        time,
        category,
        userId: currentUser.uid,
        createdAt: new Date()
      };

      await addDoc(collection(db, 'expenses'), expenseData);
      
      // Reset form
      setAmount('');
      setReason('');
      setDate(new Date().toISOString().split('T')[0]);
      setTime(new Date().toTimeString().slice(0, 5));
      
      // Close modal and notify parent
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
          
          <div className="form-group">
            <label>Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., KFC, Petrol, Netflix"
              required
            />
          </div>
          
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