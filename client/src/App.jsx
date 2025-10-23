// client/src/App.jsx

import React from 'react';
import Analyzer from './components/Analyzer'; // Adjust path if needed
import 'bootstrap/dist/css/bootstrap.min.css'; // Import Bootstrap CSS

function App() {
  // Mock User ID for development, passed as a prop
  const DEV_USER_ID = "dev-user-mock-123";
  
  return (
    <div className="App">
      <Analyzer userId={DEV_USER_ID} />
    </div>
  );
}

export default App;