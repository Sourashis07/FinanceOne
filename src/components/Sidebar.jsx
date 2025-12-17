import { motion } from 'framer-motion';
import { Home, BarChart3, Users, Bell, Settings, LogOut, Menu, Tags, Target } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { icon: <Home size={20} />, label: 'Dashboard', path: '/dashboard' },
    { icon: <BarChart3 size={20} />, label: 'Expenses & Investment', path: '/expenses' },
    { icon: <Target size={20} />, label: 'Saving Goals', path: '/saving-goals' },
    { icon: <Tags size={20} />, label: 'Category Management', path: '/category-management' },
    { icon: <Users size={20} />, label: 'Split Bills', path: '/split-bills' },
    { icon: <Bell size={20} />, label: 'Reminders', path: '/reminders' },
    { icon: <Settings size={20} />, label: 'Settings', path: '/settings' },
  ];

  return (
    <motion.div
      initial={false}
      animate={{ width: isOpen ? 256 : 80 }}
      className="sidebar"
    >
      <div className="sidebar-header">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(!isOpen)}
          className="menu-toggle"
        >
          <Menu size={20} />
        </motion.button>
        <h2 className={`sidebar-title ${!isOpen ? 'collapsed' : ''}`}>
          {isOpen ? 'FinanceOne' : 'FO'}
        </h2>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item, index) => (
          <motion.div
            key={index}
            whileHover={{ scale: 1.02 }}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            {item.icon}
            {isOpen && <span className="nav-label">{item.label}</span>}
          </motion.div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <motion.button
          whileHover={{ scale: 1.02 }}
          onClick={logout}
          className="logout-btn"
        >
          <LogOut size={20} />
          {isOpen && <span>Logout</span>}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default Sidebar;