import { useEffect } from "react";

function App() {
  useEffect(() => {
    // Redirect to the pure HTML page
    window.location.href = "/marketplace.html";
  }, []);

  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      height: '100vh', 
      background: '#0a0a0f', 
      color: '#fff' 
    }}>
      <p>Redirecting to marketplace...</p>
    </div>
  );
}

export default App;
