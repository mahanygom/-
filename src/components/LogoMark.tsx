import logoHorizon from '../assets/images/logo_sky_horizon_1796665986085.jpg';

interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'w-8 h-8' }: LogoMarkProps) {
  return (
    <img
      src={logoHorizon}
      alt="شعار دعاء السفر الذكي"
      referrerPolicy="no-referrer"
      className={`${className} rounded-lg object-cover border border-slate-700/80`}
    />
  );
}
