import React from 'react';
import { Heart } from 'lucide';
import { MorphIcon, type IconNode } from 'morphicons/react';

const FilledHeart: IconNode = [
  [
    'path',
    {
      d: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z',
      fill: 'currentColor',
      stroke: 'none',
    },
  ],
];

interface MorphLikeIconProps {
  liked: boolean;
  className?: string;
}

export const MorphLikeIcon: React.FC<MorphLikeIconProps> = ({ liked, className }) => (
  <MorphIcon
    icon={liked ? FilledHeart : Heart}
    className={className}
    size={16}
    reducedMotion="user"
    spring="snappy"
  />
);
