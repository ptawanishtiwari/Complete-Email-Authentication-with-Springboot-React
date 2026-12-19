
import React from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './App.css'

import Header from './component/pages/Header'
import { Route, Routes } from 'react-router-dom'
import Register from './component/pages/Register'
import Login from './component/pages/Login'
import ForgetPassword from './component/pages/ForgetPassword'
import Home from './component/pages/Home'
import Profile from './component/pages/Profile'
import ProtectedRoute from './routes/ProtectedRoute'

function App() {
  return (
    <>
      <Header />

      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/register' element={<Register />} />
        <Route path='/login' element={<Login />} />
        <Route path='/forget' element={<ForgetPassword />} />
      </Routes>
      
      <Routes>
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<Profile />} />
       
      </Route>
      </Routes>
    </>
  )
}

export default App
