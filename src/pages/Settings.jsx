import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { doc, setDoc, onSnapshot, deleteDoc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import './Settings.css';

const Settings = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [categoryRestoreToggle, setCategoryRestoreToggle] = useState(false);
  const [graphLineColor, setGraphLineColor] = useState('#3b82f6');
  const [numberColor, setNumberColor] = useState('#10b981');
  const [syncSettings, setSyncSettings] = useState(true);
  const [showWarning, setShowWarning] = useState(false);
  const [storageUsed, setStorageUsed] = useState(0);
  const [storageUnit, setStorageUnit] = useState('KB');
  const [exportLoading, setExportLoading] = useState(false);
  const { currentUser } = useAuth();

  const STORAGE_LIMIT = 50 * 1024 * 1024; // 50MB in bytes

  const calculateStorageUsage = async () => {
    if (!currentUser) return;
    
    try {
      let totalSize = 0;
      
      // Calculate single document collections
      const singleDocCollections = ['categories', 'settings', 'spendingLimits', 'userPreferences'];
      for (const collectionName of singleDocCollections) {
        const docRef = doc(db, collectionName, currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          totalSize += new Blob([JSON.stringify(docSnap.data())]).size;
        }
      }
      
      // Calculate expenses collection (subcollection)
      const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
      const expensesSnap = await getDocs(expensesRef);
      expensesSnap.forEach((doc) => {
        totalSize += new Blob([JSON.stringify(doc.data())]).size;
      });
      
      setStorageUsed(totalSize);
    } catch (error) {
      console.error('Error calculating storage:', error);
      setStorageUsed(0);
    }
  };

  const formatStorage = (bytes) => {
    switch (storageUnit) {
      case 'GB': return (bytes / (1024 * 1024 * 1024)).toFixed(3);
      case 'MB': return (bytes / (1024 * 1024)).toFixed(2);
      case 'KB': return (bytes / 1024).toFixed(1);
      default: return bytes.toString();
    }
  };

  const formatLimit = (bytes) => {
    switch (storageUnit) {
      case 'GB': return (bytes / (1024 * 1024 * 1024)).toFixed(0);
      case 'MB': return (bytes / (1024 * 1024)).toFixed(0);
      case 'KB': return (bytes / 1024).toFixed(0);
      default: return bytes.toString();
    }
  };

  const exportExpensesToCSV = async () => {
    if (!currentUser) return;
    
    setExportLoading(true);
    try {
      const expensesRef = collection(db, 'expenses', currentUser.uid, 'userExpenses');
      const q = query(expensesRef, orderBy('date', 'desc'));
      const snapshot = await getDocs(q);
      
      const expenses = snapshot.docs.map(doc => doc.data());
      
      if (expenses.length === 0) {
        alert('No expenses found to export');
        return;
      }
      
      const headers = ['Date', 'Time', 'Amount', 'Base Category', 'Subcategory', 'Category'];
      const csvContent = [
        headers.join(','),
        ...expenses.map(expense => [
          expense.date || '',
          expense.time || '',
          expense.amount || 0,
          expense.baseCategory || '',
          expense.subcategory || '',
          expense.category || ''
        ].join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting expenses:', error);
      alert('Failed to export expenses');
    } finally {
      setExportLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    const settingsRef = doc(db, 'settings', currentUser.uid);
    const unsubscribe = onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        const settings = doc.data();
        setSyncSettings(settings.syncSettings !== false);
        if (settings.syncSettings !== false) {
          setCategoryRestoreToggle(settings.categoryRestoreToggle || false);
          setGraphLineColor(settings.graphLineColor || '#3b82f6');
          setNumberColor(settings.numberColor || '#10b981');
        }
      }
    });

    calculateStorageUsage();
    return () => unsubscribe();
  }, [currentUser]);

  const updateSetting = async (key, value) => {
    if (!currentUser || !syncSettings) return;
    
    try {
      const settingsRef = doc(db, 'settings', currentUser.uid);
      await setDoc(settingsRef, { [key]: value, syncSettings: true }, { merge: true });
    } catch (error) {
      console.error('Error updating setting:', error);
    }
  };

  const handleSyncToggle = async (enabled) => {
    if (!currentUser) return;
    
    if (!enabled) {
      setShowWarning(true);
      return;
    }
    
    setSyncSettings(true);
    const settingsRef = doc(db, 'settings', currentUser.uid);
    await setDoc(settingsRef, { 
      syncSettings: true,
      categoryRestoreToggle,
      graphLineColor,
      numberColor
    }, { merge: true });
  };

  const confirmDisableSync = async () => {
    if (!currentUser) return;
    
    try {
      const settingsRef = doc(db, 'settings', currentUser.uid);
      await setDoc(settingsRef, { syncSettings: false }, { merge: true });
      
      setSyncSettings(false);
      setCategoryRestoreToggle(false);
      setGraphLineColor('#3b82f6');
      setNumberColor('#10b981');
      setShowWarning(false);
    } catch (error) {
      console.error('Error disabling sync:', error);
    }
  };

  return (
    <div className={`settings ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`settings-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="settings-header">
          <div className="header-left">
            <h1 className="settings-title">Settings</h1>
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

        <main className="settings-main">
          <div className="settings-section">
            <h2>Sync Settings</h2>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Sync Settings</h3>
                <p>Enable to save settings to database. Disable to use default settings only.</p>
              </div>
              
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  id="syncSettings"
                  checked={syncSettings}
                  onChange={(e) => handleSyncToggle(e.target.checked)}
                />
                <label htmlFor="syncSettings" className="toggle-label">
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>
            

          </div>
          
          <div className="settings-section">
            <h2>Category Management</h2>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Toggle Category Restore</h3>
                <p>Enable this to show the "Restore Default Categories" button in Category Management</p>
              </div>
              
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  id="categoryRestore"
                  checked={categoryRestoreToggle}
                  disabled={!syncSettings}
                  onChange={(e) => {
                    const newValue = e.target.checked;
                    setCategoryRestoreToggle(newValue);
                    updateSetting('categoryRestoreToggle', newValue);
                  }}
                />
                <label htmlFor="categoryRestore" className="toggle-label">
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
          
          <div className="settings-section">
            <h2>Chart Appearance</h2>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Graph Line Color</h3>
                <p>Choose the color for expense charts in the Expenses tab and Dashboard</p>
              </div>
              
              <div className="color-picker-container">
                <input
                  type="color"
                  id="graphColor"
                  value={graphLineColor}
                  disabled={!syncSettings}
                  onChange={(e) => {
                    const newColor = e.target.value;
                    setGraphLineColor(newColor);
                    updateSetting('graphLineColor', newColor);
                  }}
                  className="color-picker"
                />
                <label htmlFor="graphColor" className="color-preview" style={{ backgroundColor: graphLineColor }}></label>
              </div>
            </div>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Number Color</h3>
                <p>Choose the color for all expense amounts and numbers in Dashboard and Expenses tabs</p>
              </div>
              
              <div className="color-picker-container">
                <input
                  type="color"
                  id="numberColor"
                  value={numberColor}
                  disabled={!syncSettings}
                  onChange={(e) => {
                    const newColor = e.target.value;
                    setNumberColor(newColor);
                    updateSetting('numberColor', newColor);
                  }}
                  className="color-picker"
                />
                <label htmlFor="numberColor" className="color-preview" style={{ backgroundColor: numberColor }}></label>
              </div>
            </div>
          </div>
          
          <div className="settings-section">
            <h2>Storage Usage</h2>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Database Storage</h3>
                <p>Monitor your database storage usage in the free plan</p>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <select 
                  value={storageUnit} 
                  onChange={(e) => setStorageUnit(e.target.value)}
                  style={{ padding: '0.25rem', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.8rem' }}
                >
                  <option value="KB">KB</option>
                  <option value="MB">MB</option>
                  <option value="GB">GB</option>
                </select>
              </div>
            </div>
            
            <div style={{ marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                <span>Used: {formatStorage(storageUsed)} {storageUnit}</span>
                <span>Limit: {formatLimit(STORAGE_LIMIT)} {storageUnit}</span>
              </div>
              
              <div style={{ 
                width: '100%', 
                height: '20px', 
                backgroundColor: '#e5e7eb', 
                borderRadius: '10px', 
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${Math.min((storageUsed / STORAGE_LIMIT) * 100, 100)}%`,
                  height: '100%',
                  backgroundColor: storageUsed > STORAGE_LIMIT * 0.8 ? '#dc2626' : storageUsed > STORAGE_LIMIT * 0.6 ? '#f59e0b' : '#10b981',
                  transition: 'all 0.3s ease'
                }}></div>
              </div>
              
              <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.5rem' }}>
                {((storageUsed / STORAGE_LIMIT) * 100).toFixed(1)}% of free plan limit used
              </div>
            </div>
          </div>
          
          <div className="settings-section">
            <h2>Data Export</h2>
            
            <div className="setting-item">
              <div className="setting-info">
                <h3>Export Expenses</h3>
                <p>Download all your expense data as a CSV file for backup or analysis</p>
              </div>
              
              <button 
                onClick={exportExpensesToCSV}
                disabled={exportLoading}
                style={{
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '6px',
                  cursor: exportLoading ? 'not-allowed' : 'pointer',
                  opacity: exportLoading ? 0.6 : 1,
                  transition: 'all 0.2s'
                }}
              >
                {exportLoading ? 'Exporting...' : 'Download CSV'}
              </button>
            </div>
          </div>
        </main>
      </div>
      
      {showWarning && (
        <div className="move-modal-overlay">
          <div className="move-modal-content" style={{ width: '400px', height: 'auto', maxWidth: '90%' }}>
            <div className="move-header">
              <h3>Warning</h3>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <p>Disabling sync will reset all settings to defaults and prevent saving to database. This action cannot be undone.</p>
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  style={{ background: '#6b7280', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '6px', cursor: 'pointer' }}
                  onClick={() => setShowWarning(false)}
                >
                  Cancel
                </button>
                <button className="danger-btn" onClick={confirmDisableSync}>
                  Confirm Disable
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;