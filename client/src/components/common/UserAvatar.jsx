import React from 'react';
import * as Avatar from '@radix-ui/react-avatar';

export const UserAvatar = ({ name, src, className }) => {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <Avatar.Root className={`grid place-items-center overflow-hidden bg-app-hover text-purple-primary font-semibold ${className}`}>
      <Avatar.Image className="w-full h-full object-cover" src={src || undefined} alt="" />
      <Avatar.Fallback aria-hidden="true">{initials}</Avatar.Fallback>
    </Avatar.Root>
  );
};
