import logo from '../assets/pulis-logo.png'
import darkLogo from '../assets/pulis-logo-light.png'
import { useTheme } from '../theme/useTheme.js'

// Follows the resolved theme (including "Match device"), not a media query of its own.
export default function WorkspaceLogo({ width = 144, alt = '' }) {
  const { dark } = useTheme()
  return <img src={dark ? darkLogo : logo} width={width} alt={alt} />
}
