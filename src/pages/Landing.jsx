import { motion, useAnimation } from 'framer-motion';
import { ArrowRight, BarChart3, PieChart, Users, Bell, Sun, Moon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import './Landing.css';

const Landing = () => {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const controls = useAnimation();

  const features = [
    {
      id: 'expenses',
      icon: <BarChart3 size={32} />,
      title: "Expenses",
      description: "Automatically categorize and monitor your spending patterns with AI-powered insights"
    },
    {
      id: 'bills',
      icon: <Users size={32} />,
      title: "Bills",
      description: "Effortlessly divide expenses with friends, family, and roommates"
    },
    {
      id: 'reminders',
      icon: <Bell size={32} />,
      title: "Reminders",
      description: "Smart reminders for rent, EMIs, subscriptions, and recurring payments"
    },
    {
      id: 'investments',
      icon: <PieChart size={32} />,
      title: "Investments",
      description: "Get personalized investment recommendations based on your financial goals"
    }
  ];

  const scrollToFeature = (id) => {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={`landing ${darkMode ? 'dark' : 'light'}`}>
      <nav className="navbar">
        <div className="nav-left">
          <h1 className="nav-title">
            Finance<span className="accent">One</span>
          </h1>
        </div>
        <div className="nav-center">
          <a href="#about">About Us</a>
          <a href="#company" onClick={() => window.open('https://jetbytes.com', '_blank')}>JetBytes</a>
        </div>
        <div className="nav-right">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="theme-toggle"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button onClick={() => navigate('/auth')} className="btn btn-primary">
            Get Started
          </button>
        </div>
      </nav>

      <div className="hero-section">
        <div className="hero-left">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h2 className="hero-title">
              Your AI-Powered Financial Companion
            </h2>
            <p className="hero-subtitle">
              Take control of your finances with intelligent expense tracking, automated bill splitting, 
              smart payment reminders, and personalized investment advice. FinanceOne transforms the way 
              you manage money with cutting-edge AI technology and intuitive design.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/auth')}
              className="btn btn-primary hero-btn"
            >
              Start Your Financial Journey <ArrowRight size={20} />
            </motion.button>
          </motion.div>
        </div>
        
        <div className="hero-right">
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            className="features-circle"
          >
            <h3>Explore Features</h3>
            <div className="circle-container">
              {features.map((feature, index) => {
                const angle = (index * 90) * (Math.PI / 180);
                const radius = 120;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                
                return (
                  <div
                    key={index}
                    className="circle-icon"
                    style={{
                      position: 'absolute',
                      left: `calc(50% + ${x}px)`,
                      top: `calc(50% + ${y}px)`,
                      transform: 'translate(-50%, -50%)'
                    }}
                    onClick={() => scrollToFeature(feature.id)}
                  >
                    <div className="icon-content">
                      {feature.icon}
                    </div>
                    <div className="icon-label">{feature.title}</div>
                    <div className="tooltip">
                      <p>{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="section-divider"></div>
      
      <div className="features-sections">
        {features.map((feature, index) => (
          <>
            <section key={index} id={feature.id} className="feature-section">
              <div className="container">
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className={`feature-content ${index % 2 === 1 ? 'reverse' : ''}`}
                >
                  <div className="feature-text">
                    <h2>{feature.title}</h2>
                    <div className="feature-details">
                      {feature.id === 'expenses' && (
                        <>
                          <p>Transform your spending habits with our intelligent expense tracking system. FinanceOne automatically categorizes your transactions, identifies spending patterns, and provides actionable insights to help you save money.</p>
                          <p>Our AI analyzes your spending behavior across different categories like food, entertainment, utilities, and transportation. Get detailed reports, set budget limits, and receive alerts when you're approaching your spending thresholds.</p>
                          <p>With visual charts and graphs, understand where your money goes and make informed decisions about your financial future.</p>
                        </>
                      )}
                      {feature.id === 'bills' && (
                        <>
                          <p>Say goodbye to awkward money conversations and complicated calculations. Our bill splitting feature makes it easy to share expenses with friends, family, or roommates fairly and transparently.</p>
                          <p>Simply add the expense, select who participated, and let FinanceOne calculate each person's share. Track who has paid and who still owes money with automatic reminders and notifications.</p>
                          <p>Perfect for group trips, shared meals, household expenses, or any situation where costs need to be divided among multiple people.</p>
                        </>
                      )}
                      {feature.id === 'reminders' && (
                        <>
                          <p>Never miss another payment with our intelligent reminder system. FinanceOne keeps track of all your recurring expenses including rent, EMIs, insurance premiums, and subscription services.</p>
                          <p>Set up custom reminders with flexible scheduling options. Get notifications via email, SMS, or push notifications based on your preferences. Our system learns your payment patterns and suggests optimal reminder timings.</p>
                          <p>Avoid late fees, maintain good credit scores, and stay on top of your financial obligations effortlessly.</p>
                        </>
                      )}
                      {feature.id === 'investments' && (
                        <>
                          <p>Make smarter investment decisions with our AI-powered advisory system. Based on your financial goals, risk tolerance, and spending patterns, receive personalized investment recommendations.</p>
                          <p>Our algorithm analyzes market trends, your financial health, and investment opportunities to suggest the best options for your portfolio. Whether you're a beginner or experienced investor, get insights tailored to your situation.</p>
                          <p>Track your investment performance, rebalance your portfolio, and achieve your long-term financial goals with confidence.</p>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="feature-visual">
                    <div className="feature-icon-large">
                      {feature.icon}
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>
            {index < features.length - 1 && <div className="section-divider"></div>}
          </>
        ))}
      </div>

      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h3>FinanceOne</h3>
              <p>Your AI-powered financial companion for smarter money management.</p>
            </div>
            <div className="footer-section">
              <h4>Company</h4>
              <a href="#about">About Us</a>
              <a href="#contact">Contact</a>
              <a href="#careers">Careers</a>
            </div>
            <div className="footer-section">
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#security">Security</a>
            </div>
            <div className="footer-section">
              <h4>Developed by</h4>
              <a href="https://jetbytes.com" target="_blank" rel="noopener noreferrer">JetBytes</a>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2024 FinanceOne by JetBytes. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;