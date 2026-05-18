import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/ContextoAuth';
import { AlertaProvider } from './context/ContextoAlerta';
import RutasApp from './routes/RutasApp';
import './styles/global.css';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AlertaProvider>
          <RutasApp />
        </AlertaProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
