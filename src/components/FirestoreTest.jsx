import { useEffect, useState } from 'react';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';

const FirestoreTest = () => {
  const [status, setStatus] = useState('Testing...');
  const [testData, setTestData] = useState([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    const testFirestore = async () => {
      try {
        // Test write
        const testDoc = await addDoc(collection(db, 'test'), {
          message: 'Firestore connection test',
          timestamp: new Date(),
          userId: currentUser?.uid || 'anonymous'
        });
        
        // Test read
        const querySnapshot = await getDocs(collection(db, 'test'));
        const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setTestData(data);
        setStatus('✅ Firestore Connected Successfully!');
      } catch (error) {
        setStatus(`❌ Firestore Error: ${error.message}`);
        console.error('Firestore test error:', error);
      }
    };

    if (currentUser) {
      testFirestore();
    }
  }, [currentUser]);

  return (
    <div style={{ padding: '20px', background: '#f0f0f0', margin: '20px', borderRadius: '8px' }}>
      <h3>Firestore Connection Test</h3>
      <p><strong>Status:</strong> {status}</p>
      <p><strong>User:</strong> {currentUser?.email || 'Not logged in'}</p>
      <p><strong>Test Documents:</strong> {testData.length}</p>
      {testData.length > 0 && (
        <div>
          <h4>Recent Test Data:</h4>
          {testData.slice(-3).map(item => (
            <div key={item.id} style={{ fontSize: '12px', margin: '5px 0' }}>
              {item.message} - {new Date(item.timestamp?.toDate()).toLocaleString()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FirestoreTest;