import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../assets/pulis-logo.jpg'
import './Login.css'

export default function Login() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  // No backend yet — any login goes to the admin side.
  function handleSubmit(e) {
    e.preventDefault()
    navigate('/admin')
  }

  return (
    <main className="login">
      <div className="login__overlay" />

      <form className="login__card" onSubmit={handleSubmit}>
        <img className="login__logo" src={logo} alt="PULIS – Police Unified Local Information System" />

        <div className="login__fields">
          <input
            className="login__input"
            placeholder="Username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            className="login__input"
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="login__btn" type="submit">
            LOGIN
          </button>
        </div>
      </form>

      <p className="login__footer">PNP San Jose del Monte City Police Station</p>
    </main>
  )
}
