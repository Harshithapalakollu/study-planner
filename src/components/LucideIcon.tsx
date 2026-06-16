import * as Icons from 'lucide-react';

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number;
  id?: string;
}

export const LucideIcon = ({ name, className, size = 18, id }: LucideIconProps) => {
  const IconComponent = (Icons as any)[name];
  if (!IconComponent) {
    return <Icons.HelpCircle className={className} size={size} id={id} />;
  }
  return <IconComponent className={className} size={size} id={id} />;
};
