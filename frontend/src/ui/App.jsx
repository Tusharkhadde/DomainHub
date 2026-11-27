import React,{useEffect,useState} from 'react';
import {Route,Routes,useLocation,useNavigate} from 'react-router-dom';
import {api} from '../api.js';
import {Login} from './Auth.jsx';
import {Layout} from './components.jsx';
import {Landing} from './Landing.jsx';
import {Admin,Auctions,Dashboard,DNS,Domains,Listings,Orders,Search,Transfers} from './pages.jsx';

export function BootLoader() {
  return (
    <div className="boot-loader-screen" role="status" aria-live="polite">
      <div className="boot-loader-card">
        <div className="boot-brand-wrap">
          <div className="boot-spinner-ring" />
          <div className="boot-brand-icon">
            D<span className="boot-brand-dot" />
          </div>
        </div>
        <div className="boot-loader-info">
          <div className="boot-loader-title">Domain Hub</div>
          <div className="boot-loader-status">
            <span className="boot-status-dot" />
            <span>Initializing workspace...</span>
          </div>
        </div>
        <div className="boot-progress-track">
          <div className="boot-progress-bar" />
        </div>
      </div>
    </div>
  );
}

export default function App(){
  const [user,setUser]=useState(null),[boot,setBoot]=useState(true);
  const navigate=useNavigate();
  const location=useLocation();
  useEffect(()=>{api.get('/auth/me').then(setUser).catch(()=>{}).finally(()=>setBoot(false));},[]);
  useEffect(()=>{const expireSession=()=>{setUser(null);navigate('/login',{replace:true,state:{from:location.pathname}})};window.addEventListener('domainhub:unauthorized',expireSession);return()=>window.removeEventListener('domainhub:unauthorized',expireSession)},[location.pathname,navigate]);
  async function logout(){try{await api.post('/auth/logout')}finally{setUser(null);navigate('/')}}
  if(boot)return <BootLoader/>;
  if(!user)return <Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<Login onLogin={setUser} mode="login"/>}/>
    <Route path="/register" element={<Login onLogin={setUser} mode="register"/>}/>
    <Route path="*" element={<Landing/>}/>
  </Routes>;
  return <Layout user={user} onLogout={logout}><Routes>
    <Route path="/" element={<Dashboard/>}/>
    <Route path="/search" element={<Search/>}/>
    <Route path="/domains" element={<Domains/>}/>
    <Route path="/dns" element={<DNS/>}/>
    <Route path="/transfers" element={<Transfers userId={user.id}/>}/>
    <Route path="/auctions" element={<Auctions kind="live"/>}/>
    <Route path="/bids" element={<Auctions kind="bids"/>}/>
    <Route path="/won" element={<Auctions kind="won"/>}/>
    <Route path="/listings" element={<Listings/>}/>
    <Route path="/orders" element={<Orders all={user.role==='ADMIN'}/>}/>
    <Route path="/admin" element={user.role==='ADMIN'?<Admin/>:<Dashboard/>}/>
    <Route path="/admin/tlds" element={user.role==='ADMIN'?<Admin/>:<Dashboard/>}/>
    <Route path="*" element={<Dashboard/>}/>
  </Routes></Layout>;
}
