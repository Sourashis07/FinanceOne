import { motion } from 'framer-motion';
import { Home, BarChart3, Users, Bell, Settings, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Sidebar.css';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { logout } = useAuth();

  const menuItems = [
    { icon: <Home size={20} />, label: 'Dashboard', active: true },
    { icon: <BarChart3 size={20} />, label: 'Expenses' },
    { icon: <Users size={20} />, label: 'Split Bills' },
    { icon: <Bell size={20} />, label: 'Reminders' },
    { icon: <Settings size={20} />, label: 'Settings' },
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
            className={`nav-item ${item.active ? 'active' : ''}`}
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