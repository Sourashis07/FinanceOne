import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Bell } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import './Reminders.css';

const Reminders = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [reminders, setReminders] = useState([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) {
      setThemeLoaded(true);
      return;
    }

    const userPrefsRef = doc(db, 'userPreferences', currentUser.uid);
    const unsubscribe = onSnapshot(userPrefsRef, (doc) => {
      if (doc.exists()) {
        const prefs = doc.data();
        setDarkMode(prefs.darkMode ?? true);
      } else {
        setDarkMode(true);
      }
      setThemeLoaded(true);
    }, (error) => {
      console.error('Theme loading error:', error);
      setDarkMode(true);
      setThemeLoaded(true);
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const remindersRef = doc(db, 'reminders', currentUser.uid);
    const unsubscribe = onSnapshot(remindersRef, (doc) => {
      if (doc.exists()) {
        setReminders(doc.data().reminders || []);
      } else {
        setReminders([]);
      }
    }, (error) => {
      console.error('Reminders loading error:', error);
      setReminders([]);
    });

    return () => unsubscribe();
  }, [currentUser]);

  if (!themeLoaded) return <div>Loading...</div>;

  return (
    <div className={`reminders ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className={`reminders-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{ marginLeft: sidebarOpen ? '256px' : '80px' }}>
        <header className="reminders-header">
          <div className="header-left">
            <h1 className="reminders-title">Reminders</h1>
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

        <main className="reminders-main">
          {reminders.length === 0 ? (
            <div className="no-reminders">
              <Bell size={48} />
              <h3>No reminders yet</h3>
              <p>Your reminders will appear here</p>
            </div>
          ) : (
            <div className="reminders-list">
              {reminders.map((reminder) => (
                <motion.div
                  key={reminder.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="reminder-item"
                >
                  <div className="reminder-icon">
                    <Bell size={20} />
                  </div>
                  <div className="reminder-content">
                    <h4>{reminder.title}</h4>
                    <p>{reminder.description}</p>
                    <div className="reminder-meta">
                      <span>{new Date(reminder.date).toLocaleDateString()}</span>
                      <span>{reminder.time}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Reminders;