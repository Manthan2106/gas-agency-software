import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AnalyticsProvider } from './analytics';
import { CartProvider } from './cart';
import { OperationsProvider } from './operations';
import App from './App';
import { CatalogProvider } from './catalog';
import { CapabilitiesProvider } from './platform/capabilities';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter><CapabilitiesProvider><AnalyticsProvider><CatalogProvider><OperationsProvider><CartProvider><App /></CartProvider></OperationsProvider></CatalogProvider></AnalyticsProvider></CapabilitiesProvider></BrowserRouter>
);