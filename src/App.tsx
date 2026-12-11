import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { SearchContext } from './context/SearchContext';
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // Let the browser handle anchor scrolling naturally
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}
import Nav from "./components/Nav";
import SiteFooter from "./components/SiteFooter";
import SearchOverlay from "./components/SearchOverlay";
import TweaksPanel from "./components/TweaksPanel";
import Index from "./pages/Index";
// The home page ships in the main bundle; every other page loads on first
// visit, so a visitor downloads only the pages they open.
const RaceProfile   = lazy(() => import("./pages/RaceProfile"));
const Races         = lazy(() => import("./pages/Races"));
const Results       = lazy(() => import("./pages/Results"));
const Records       = lazy(() => import("./pages/Records"));
const Athletes      = lazy(() => import("./pages/Athletes"));
const AthleteIndex  = lazy(() => import("./pages/AthleteIndex"));
const AthleteProfile = lazy(() => import("./pages/AthleteProfile"));
const AthleteReport = lazy(() => import("./pages/AthleteReport"));
const Methodology   = lazy(() => import("./pages/Methodology"));
const Calculator    = lazy(() => import("./pages/Calculator"));
const Compare       = lazy(() => import("./pages/Compare"));
const NotFound      = lazy(() => import("./pages/NotFound"));

function Layout() {
  const [searchOpen,  setSearchOpen]  = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const openSearch = useCallback((q = '') => {
    setSearchQuery(q);
    setSearchOpen(true);
  }, []);

  return (
    <SearchContext.Provider value={openSearch}>
      <ScrollToTop />
      <Nav onOpenSearch={() => openSearch()} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} initialQuery={searchQuery} />
      <Suspense fallback={<div className="page-loading" aria-busy="true" style={{ minHeight: '100vh' }} />}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/races" element={<Races />} />
        <Route path="/races/:raceSlug" element={<RaceProfile />} />
        <Route path="/results" element={<Results />} />
        <Route path="/records" element={<Records />} />
        <Route path="/athletes" element={<Athletes />} />
        <Route path="/athletes/letter/:letter" element={<AthleteIndex />} />
        <Route path="/athletes/:slug/report" element={<AthleteReport />} />
        <Route path="/athletes/:slug" element={<AthleteProfile />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      <SiteFooter />
      <TweaksPanel />
    </SearchContext.Provider>
  );
}

const App = () => (
  <BrowserRouter>
    <Layout />
  </BrowserRouter>
);

export default App;
