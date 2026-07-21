import { useTheme } from '../context/ThemeContext';

// variant: 'icon' (square logo mark) or 'wordmark' (full "StockFlow" label with tagline)
export default function Logo({ variant = 'wordmark', className = '' }) {
  const { dark } = useTheme();

  const src =
    variant === 'icon'
      ? dark ? '/branding/SF_Logo_Dark.png' : '/branding/SF_Logo_Light.png'
      : dark ? '/branding/Label_Dark.png' : '/branding/Label_Light.png';

  return <img src={src} alt="StockFlow" className={className} />;
}
