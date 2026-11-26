import React from 'react';

type MagicCardProps = React.HTMLAttributes<HTMLElement> & {
  as?: 'article' | 'div';
};

export const MagicCard: React.FC<MagicCardProps> = ({
  as: Element = 'div',
  className = '',
  onPointerMove,
  style,
  ...props
}) => (
  <Element
    {...props}
    className={`magic-card ${className}`}
    style={{ ...style }}
    onPointerMove={event => {
      if (event.pointerType !== 'touch') {
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--magic-card-x', `${event.clientX - bounds.left}px`);
        event.currentTarget.style.setProperty('--magic-card-y', `${event.clientY - bounds.top}px`);
      }
      onPointerMove?.(event);
    }}
  />
);
