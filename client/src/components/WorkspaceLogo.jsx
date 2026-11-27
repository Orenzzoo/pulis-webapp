import logo from '../assets/pulis-logo.png'
import darkLogo from '../assets/pulis-logo-light.png'

export default function WorkspaceLogo({ appearance, width = 144, alt = '' }) {
  return (
    <picture>
      {appearance === 'system' && <source media="(prefers-color-scheme: dark)" srcSet={darkLogo} />}
      <img src={appearance === 'dark' ? darkLogo : logo} width={width} alt={alt} />
    </picture>
  )
}
