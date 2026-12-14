import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, ButtonLink, buttonClasses } from './button';

describe('Button', () => {
  it('renders a button with the primary Rose Gold styling', () => {
    render(<Button>Book Now</Button>);
    const el = screen.getByRole('button', { name: 'Book Now' });
    expect(el).toHaveClass('bg-rose');
    expect(el).toHaveClass('text-sapphire');
    expect(el).toHaveAttribute('type', 'button');
  });

  it('fires onClick and respects disabled', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Continue</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<Button onClick={onClick} disabled>Continue</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  });

  it('supports dark and secondary variants', () => {
    expect(buttonClasses('dark')).toContain('bg-sapphire');
    expect(buttonClasses('secondary')).toContain('border-hairline');
    expect(buttonClasses('primary', 'lg')).toContain('h-12');
  });

  it('renders ButtonLink as a link with the button styling', () => {
    render(<ButtonLink href="/booking">Book Now</ButtonLink>);
    const el = screen.getByRole('link', { name: 'Book Now' });
    expect(el).toHaveAttribute('href', '/booking');
    expect(el).toHaveClass('bg-rose');
  });
});
