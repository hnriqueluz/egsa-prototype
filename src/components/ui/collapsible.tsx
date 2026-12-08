import React from 'react';
import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';

export const Collapsible = CollapsiblePrimitive.Root;

export const CollapsibleTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Trigger>
>(({ className = '', ...props }, ref) => (
  <CollapsiblePrimitive.Trigger
    ref={ref}
    className={`cursor-pointer select-none ${className}`}
    {...props}
  />
));
CollapsibleTrigger.displayName = 'CollapsibleTrigger';

export const CollapsiblePanel = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Panel>
>(({ className = '', ...props }, ref) => (
  <CollapsiblePrimitive.Panel
    ref={ref}
    className={`h-[var(--collapsible-panel-height)] overflow-hidden transition-all duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 ${className}`}
    {...props}
  />
));
CollapsiblePanel.displayName = 'CollapsiblePanel';

export const CollapsibleContent = CollapsiblePanel;
